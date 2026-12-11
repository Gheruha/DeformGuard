"""Manage one separately reviewed Umka processing trial; never publish observations."""
import argparse
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import re

from sentinel_catalog import CWL, contains_point, make_trial, write_json

BACKEND = "https://openeo.dataspace.copernicus.eu/openeo/1.2"
STATE = Path("data/raw/sentinel1/job.json")
AUTH = Path("data/raw/sentinel1/auth")
TRIAL = Path("data/updates/sentinel1-trial.json")


def load_trial(path=TRIAL):
    from datetime import date
    trial = json.loads(path.read_text())
    if trial.get("accepted_for_publication") is not False or trial.get("status") != "prepared_not_submitted":
        raise ValueError("An unapproved, prepared trial is required")
    sources = trial["sources"]
    if len(sources) != 2:
        raise ValueError("This runner supports exactly one pair")
    pair = [s["burst"] for s in sources]
    for source in sources:
        burst, slc = source["burst"], source["slc"]
        if any(burst[k] != slc[k] for k in ("scene", "date", "satellite")) or slc["direction"] != "ASCENDING":
            raise ValueError("Burst and parent scene disagree")
        if not contains_point(burst["footprint"]):
            raise ValueError("Trial burst does not cover Umka")
    dates = [date.fromisoformat(p["date"]) for p in pair]
    if (dates[1] - dates[0]).days != 12:
        raise ValueError("Trial must use a 12-day interval")
    if any(pair[0][key] != pair[1][key] for key in ["satellite", "burst_id", "sub_swath"]):
        raise ValueError("Mixed satellite or burst identity")
    if len({s["slc"]["relative_orbit"] for s in sources}) != 1 or sources[0]["slc"]["relative_orbit"] != 175:
        raise ValueError("Unexpected orbit")
    expected = make_trial(pair, {s["slc"]["scene"]: s["slc"] for s in sources}, date.fromisoformat(trial["as_of"]))
    if trial["process_graph"] != expected["process_graph"] or trial["runtime"]["cwl_url"] != CWL:
        raise ValueError("Processing graph differs from the bounded pinned trial")
    digest = hashlib.sha256(json.dumps(trial["process_graph"], sort_keys=True).encode()).hexdigest()
    return trial, digest


def connection(login=False):
    # Optional scientific client; the catalog and its tests use only the standard library.
    from openeo.rest.connection import Connection
    from openeo.rest.auth.config import AuthConfig, RefreshTokenStore
    AUTH.mkdir(parents=True, exist_ok=True, mode=0o700)
    AUTH.chmod(0o700)
    c = Connection(BACKEND, auth_config=AuthConfig(AUTH / "auth.json"),
                   refresh_token_store=RefreshTokenStore(AUTH / "refresh-tokens.json"),
                   default_timeout=45, retry=False)
    if login:
        return c.authenticate_oidc_device(store_refresh_token=True, max_poll_time=600)
    return c.authenticate_oidc_refresh_token()


def check_state(state, digest):
    if state.get("graph_sha256") != digest or state.get("backend") != BACKEND:
        raise ValueError("Saved job belongs to another request; do not overwrite or resubmit it")
    if not state.get("job_id"):
        raise ValueError("Previous submission outcome is uncertain; inspect remote jobs before retrying")


def safe_message(value):
    # Provider error messages can contain signed URLs. Persist full logs only under ignored raw data.
    value = re.sub(r"https?://\S+", "[provider URL]", str(value))
    value = re.sub(r"(?i)([?&](?:X-Amz-[\w-]+|signature|access_token|refresh_token|client_secret)=)[^&\s'\"]+",
                   r"\1[redacted]", value)
    value = re.sub(r"(?i)(bearer\s+|token[=:]\s*)\S+", r"\1[redacted]", value)
    return value[:700]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["login", "validate", "create", "start", "status", "logs", "cancel", "results"])
    args = parser.parse_args()
    c = connection(login=args.action == "login")
    if args.action == "login":
        print("Signed in. No job submitted.")
        return
    trial, digest = load_trial()
    if args.action == "validate":
        errors = list(c.validate_process_graph(trial["process_graph"]))
        write_json(Path("data/raw/sentinel1/validation.json"), {"graph_sha256": digest, "errors": errors})
        if errors:
            raise ValueError("Backend rejected the graph; inspect the local validation report")
        print("Backend graph validation passed. Raster processing remains unverified.")
        return
    if args.action == "create":
        if STATE.exists():
            state = json.loads(STATE.read_text())
            check_state(state, digest)
            print("Existing job reused:", state["job_id"])
            return
        errors = list(c.validate_process_graph(trial["process_graph"]))
        if errors:
            raise ValueError("Graph validation failed; no job created")
        # Record intent before the request. An ambiguous timeout must not create a second job.
        state = {"backend": BACKEND, "graph_sha256": digest, "status": "creation_pending",
                 "accepted_for_publication": False, "requested_budget": 100,
                 "budget_note": "API budget request; backend enforcement must not be assumed"}
        write_json(STATE, state)
        context = trial["process_graph"]["interferogram"]["arguments"]["context"]
        description = f"Burst {context['burst_id']} {context['sub_swath']} VV; {context['InSAR_pairs'][0]}; unpublished trial"
        job = c.create_job(trial["process_graph"], title="DeformGuard Umka one-pair trial",
                           description=description,
                           budget=100, validate=False)
        state.update(job_id=job.job_id, status="created")
        write_json(STATE, state)
        print("Created, not started:", job.job_id)
        return
    state = json.loads(STATE.read_text())
    check_state(state, digest)
    job = c.job(state["job_id"])
    current = job.describe()
    if args.action == "start":
        if current["status"] == "created":
            job.start_job()
        elif current["status"] not in ("queued", "running", "finished"):
            raise ValueError("Job failed or was cancelled; inspect it before any new execution")
        current = job.describe()
    elif args.action == "cancel":
        job.stop_job()
        current = job.describe()
    elif args.action == "logs":
        logs = list(job.logs())
        write_json(Path("data/raw/sentinel1/job-logs.json"), logs)
        for entry in logs:
            if entry.get("level") in ("error", "warning"):
                print(entry.get("level"), safe_message(entry.get("message")))
    elif args.action == "results":
        if current["status"] != "finished":
            raise ValueError("Results cannot be accepted from an unfinished job")
        # URLs may be signed. Keep the metadata private/ignored, never put it in a release.
        metadata = job.get_results().get_metadata()
        write_json(Path("data/raw/sentinel1/result-metadata.json"), metadata)
        print("Saved result metadata for inspection. No measurements published.")
    state.update({k: current[k] for k in ("status", "created", "updated", "costs", "usage") if k in current})
    write_json(STATE, state)
    receipt = {k: state[k] for k in ("backend", "job_id", "graph_sha256", "status", "created", "updated", "costs", "usage", "requested_budget", "budget_note") if k in state}
    receipt.update(checked_at_utc=datetime.now(timezone.utc).isoformat(),
                   accepted_for_publication=False, published_observations=0,
                   scope="Execution receipt only; finished status does not establish scientific validity")
    write_json(Path("data/updates/sentinel1-run.json"), receipt)
    print(json.dumps({k: state[k] for k in ("job_id", "status", "costs", "usage") if k in state}, indent=2))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        # Avoid dumping OAuth exception bodies or signed download URLs into logs.
        print(f"{type(error).__name__}: {safe_message(error)}")
        raise SystemExit(2)
