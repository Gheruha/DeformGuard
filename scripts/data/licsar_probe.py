"""Audit official LiCSAR coverage/freshness before attempting a LiCSBAS update.

Reads public metadata only. Never imports observations or marks a release approved.
Uses system curl for verified TLS; all downloads have size and time limits.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
import hashlib
from html.parser import HTMLParser
import json
import math
from pathlib import Path
import re
import subprocess
import tempfile
from urllib.parse import urlparse

PORTAL = "https://comet.nerc.ac.uk/licsar/LiCSAR_portal.html"
ROOT = "https://gws-access.jasmin.ac.uk/public/nceo_geohazards/"
PAIR = re.compile(r"(\d{8})_(\d{8})")
PUBLISHED_CUTOFF = date(2024, 2, 27)
PUBLISHED_FRAME = "175A_04592_131313"


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links, self.widgets = [], []
        self.collecting = False
        self.parts = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "a" and "href" in attrs:
            self.links.append(attrs["href"])
        if tag == "script" and attrs.get("type") == "application/json":
            self.collecting, self.parts = True, []

    def handle_data(self, data):
        if self.collecting:
            self.parts.append(data)

    def handle_endtag(self, tag):
        if tag == "script" and self.collecting:
            self.widgets.append(json.loads("".join(self.parts)))
            self.collecting = False


def point_in_ring(ring, longitude, latitude):
    xs, ys = ring["lng"], ring["lat"]
    if len(xs) != len(ys) or len(xs) < 4 or (xs[0], ys[0]) != (xs[-1], ys[-1]):
        raise ValueError("Invalid portal footprint ring")
    if not all(isinstance(v, (int, float)) and math.isfinite(v) for v in xs + ys):
        raise ValueError("Invalid footprint coordinate")
    inside = False
    previous = len(xs) - 1
    for i in range(len(xs)):
        if ((ys[i] > latitude) != (ys[previous] > latitude)) and longitude < (
            (xs[previous] - xs[i]) * (latitude - ys[i]) / (ys[previous] - ys[i]) + xs[i]
        ):
            inside = not inside
        previous = i
    return inside


def containing_frames(text, longitude=20.30, latitude=44.67):
    page = Page()
    page.feed(text)
    frames, polygon_calls = {}, 0
    for widget in page.widgets:
        for call in widget.get("x", {}).get("calls", []):
            if call.get("method") != "addPolygons":
                continue
            args = call["args"]
            if len(args) < 5 or not isinstance(args[4], list):
                continue
            polygon_calls += 1
            if len(args[0]) != len(args[4]):
                raise ValueError("Portal polygons and frame descriptions do not align")
            for polygons, popup in zip(args[0], args[4]):
                match = re.search(r"Frame ID:(\d{3}[AD]_\d{5}_\d{6})", popup)
                if not match:
                    continue
                contains = any(point_in_ring(polygon[0], longitude, latitude) and not
                               any(point_in_ring(hole, longitude, latitude) for hole in polygon[1:])
                               for polygon in polygons)
                if contains:
                    frames[match[1]] = {"frame": match[1], "footprint": polygons}
    if not polygon_calls or not frames:
        raise ValueError("No covering frame could be established from the portal geometry")
    if len(frames) > 8:
        raise ValueError("Unexpected frame count; inspect the portal before further downloads")
    return sorted(frames.values(), key=lambda item: item["frame"])


def parse_date(value):
    return datetime.strptime(value, "%Y%m%d").date()


def listed_dates(text, kind):
    page = Page()
    page.feed(text)
    values = set()
    for link in page.links:
        name = urlparse(link).path.rstrip("/").split("/")[-1]
        if kind == "pairs":
            match = PAIR.fullmatch(name)
            if match:
                start, end = map(parse_date, match.groups())
                if start >= end:
                    raise ValueError("Interferogram dates must increase")
                values.add(name)
        elif re.fullmatch(r"\d{8}", name):
            parse_date(name)
            values.add(name)
    if not values:
        raise ValueError(f"No dated {kind} links found; listing is empty or incompatible")
    return sorted(values)


def network_summary(pairs):
    neighbours = {}
    for pair in pairs:
        a, b = pair.split("_")
        neighbours.setdefault(a, set()).add(b)
        neighbours.setdefault(b, set()).add(a)
    remaining, components = set(neighbours), []
    while remaining:
        queue, seen = [min(remaining)], set()
        while queue:
            node = queue.pop()
            if node in seen:
                continue
            seen.add(node)
            queue.extend(neighbours[node] - seen)
        remaining -= seen
        components.append(sorted(seen))
    triangles = sum(1 for a in neighbours for b in neighbours[a] if b > a
                    for c in neighbours[a] & neighbours[b] if c > b)
    return {"pairs": len(pairs), "epochs": len(neighbours), "components": len(components),
            "triangles": triangles}


def assess(frame, current, migrated, epochs, as_of, window_days=180, max_age_days=30):
    pairs = sorted(set(current) | set(migrated))
    all_dates = sorted({d for pair in pairs for d in pair.split("_")})
    latest = parse_date(all_dates[-1])
    if latest > as_of or any(parse_date(epoch) > as_of for epoch in epochs):
        raise ValueError("Provider listing contains future acquisitions")
    start = as_of - timedelta(days=window_days)
    selected = [pair for pair in pairs if parse_date(pair[:8]) >= start]
    network = network_summary(selected)
    blockers = []
    age = (as_of - latest).days
    if age > max_age_days:
        blockers.append(f"Latest interferogram acquisition is {age} days old (freshness limit {max_age_days} days).")
    if latest <= PUBLISHED_CUTOFF:
        blockers.append("No acquisition newer than the existing published archive.")
    if network["epochs"] < 3 or network["components"] != 1 or network["triangles"] < 1:
        blockers.append("Requested window lacks a connected network with at least three epochs and a closure triangle.")
    if not set(all_dates).issubset(set(epochs)):
        blockers.append("Interferogram dates and epoch catalog disagree.")
    return {"frame": frame, "direction": "ascending" if frame[3] == "A" else "descending",
            "pair_count": len(pairs), "first_acquisition": parse_date(all_dates[0]).isoformat(),
            "latest_interferogram_acquisition": latest.isoformat(),
            "latest_epoch": parse_date(epochs[-1]).isoformat(), "age_days": age,
            "same_frame_as_published": frame == PUBLISHED_FRAME,
            "window_start": start.isoformat(), "window_end": as_of.isoformat(),
            "network": network, "selected_pairs": selected,
            "eligible_for_processing_trial": not blockers, "blockers": blockers,
            "accepted_for_publication": False}


def fetch_listing(url, destination, maximum):
    destination.parent.mkdir(parents=True, exist_ok=True)
    timeout = 300 if maximum > 3_000_000 else 120
    with tempfile.NamedTemporaryFile(dir=destination.parent, delete=False) as handle:
        temporary = Path(handle.name)
    try:
        result = subprocess.run(["curl", "--fail", "--silent", "--show-error", "--location",
                                 "--proto", "=https", "--proto-redir", "=https", "--max-redirs", "3",
                                 "--connect-timeout", "15", "--max-time", str(timeout), "--max-filesize", str(maximum),
                                 url, "--output", str(temporary)], capture_output=True, timeout=timeout + 5)
        if result.returncode:
            raise OSError(f"Metadata download failed (curl {result.returncode}): {url}")
        body = temporary.read_bytes()
        if not body or len(body) > maximum:
            raise OSError("Metadata size outside allowed bounds")
        temporary.replace(destination)
        return {"url": url, "bytes": len(body), "sha256": hashlib.sha256(body).hexdigest(),
                "retrieved_at_utc": datetime.now(timezone.utc).isoformat()}
    finally:
        temporary.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--as-of", type=date.fromisoformat, default=datetime.now(timezone.utc).date())
    parser.add_argument("--output", type=Path, default=Path("data/updates/licsar-availability.json"))
    parser.add_argument("--cache", type=Path, default=Path("data/raw/licsar-probe"))
    args = parser.parse_args()
    report = {"checked_at_utc": datetime.now(timezone.utc).isoformat(), "as_of": args.as_of.isoformat(),
              "target": {"longitude": 20.30, "latitude": 44.67, "meaning": "Approximate Umka search point, not a surveyed asset or landslide boundary"},
              "published_frame": PUBLISHED_FRAME, "published_cutoff": PUBLISHED_CUTOFF.isoformat(),
              "freshness_limit_days": 30, "window_days": 180,
              "scope": "Availability audit; listing dates are not validated displacement observations",
              "accepted_for_publication": False, "receipts": [], "frames": [], "errors": []}
    try:
        portal = args.cache / "portal.html"
        report["receipts"].append(fetch_listing(PORTAL, portal, 15_000_000))
        text = portal.read_text()
        compiled = re.search(r"Last compiled on (\d{4}-\d{2}-\d{2})", text)
        report["portal_compiled_on"] = compiled[1] if compiled else None
        frames = containing_frames(text)
        jobs = []
        for item in frames:
            frame = item["frame"]
            track = str(int(frame[:3]))
            for variant, directory in [("current", "LiCSAR_products"), ("migrated", "LiCSAR_products.future")]:
                jobs.append((frame, variant, f"{ROOT}{directory}/{track}/{frame}/interferograms/"))
            jobs.append((frame, "epochs", f"{ROOT}LiCSAR_products/{track}/{frame}/epochs/"))

        def retrieve(job):
            frame, variant, url = job
            path = args.cache / f"{frame}-{variant}.html"
            receipt = fetch_listing(url, path, 3_000_000)
            return frame, variant, receipt, listed_dates(path.read_text(), "epochs" if variant == "epochs" else "pairs")

        catalogs = {}
        with ThreadPoolExecutor(max_workers=3) as pool:
            for frame, variant, receipt, values in pool.map(retrieve, jobs):
                report["receipts"].append(receipt)
                catalogs.setdefault(frame, {})[variant] = values
        for item in frames:
            frame = item["frame"]
            result = assess(frame, **catalogs[frame], as_of=args.as_of)
            result["footprint"] = item["footprint"]
            report["frames"].append(result)
    except (OSError, ValueError, KeyError, TypeError, IndexError, AttributeError, subprocess.TimeoutExpired) as error:
        report["errors"].append(str(error))
    ready = not report["errors"] and any(frame["eligible_for_processing_trial"] for frame in report["frames"])
    report["status"] = "processing_trial_available" if ready else "blocked"
    args.output.parent.mkdir(parents=True, exist_ok=True)
    temporary = args.output.with_suffix(".tmp")
    temporary.write_text(json.dumps(report, indent=2) + "\n")
    temporary.replace(args.output)
    for frame in report["frames"]:
        print(f"{frame['frame']}: latest {frame['latest_interferogram_acquisition']}; {frame['network']['pairs']} pairs in requested window")
        for blocker in frame["blockers"]:
            print(f"  BLOCKED: {blocker}")
    for error in report["errors"]:
        print(f"ERROR: {error}")
    print(f"Report: {args.output}. No measurements published.")
    return 0 if ready else 2


if __name__ == "__main__":
    raise SystemExit(main())
