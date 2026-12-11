"""Discover Umka SLC acquisitions and prepare a separate, unpublished one-pair trial."""
import argparse
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta, timezone
import json
from pathlib import Path
import subprocess
from urllib.parse import urlencode, urlparse

from licsar_probe import fetch_listing, point_in_ring

ASF = "https://api.daac.asf.alaska.edu/services/search/param"
CDSE = "https://catalogue.dataspace.copernicus.eu/odata/v1/Bursts"
CWL_COMMIT = "fda359de4d5349e58266b15b2e1eba483bc114e6"
CWL = f"https://raw.githubusercontent.com/cloudinsar/s1-workflows/{CWL_COMMIT}/cwl/sar_interferogram.cwl"
POINT = (20.30, 44.67)
START = "2025-01-01"


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(".tmp")
    temporary.write_text(json.dumps(value, indent=2) + "\n")
    temporary.replace(path)


def contains_point(geometry):
    if geometry.get("type") != "Polygon":
        raise ValueError("Unsupported catalog footprint")
    rings = geometry["coordinates"]

    def contains(ring):
        return point_in_ring({"lng": [p[0] for p in ring], "lat": [p[1] for p in ring]}, *POINT)

    return bool(rings) and contains(rings[0]) and not any(contains(r) for r in rings[1:])


def acquisition_date(value, as_of):
    parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        raise ValueError("Acquisition timestamp lacks timezone")
    day = parsed.astimezone(timezone.utc).date()
    if not date.fromisoformat(START) <= day <= as_of:
        raise ValueError("Acquisition outside requested dates")
    return day.isoformat()


def read_scenes(payload, as_of):
    if payload.get("type") != "FeatureCollection":
        raise ValueError("Expected ASF GeoJSON FeatureCollection")
    features = payload["features"]
    if len(features) >= 2000:
        raise ValueError("ASF result limit reached; split the query before using it")
    scenes = {}
    for feature in features:
        p = feature["properties"]
        if p["processingLevel"] != "SLC" or p["beamModeType"] != "IW" or "VV" not in p["polarization"]:
            raise ValueError("Unexpected product type or polarization")
        if not contains_point(feature["geometry"]):
            raise ValueError("Scene footprint does not contain Umka")
        day = acquisition_date(p["startTime"], as_of)
        name = p["sceneName"]
        satellite = p["platform"].removeprefix("Sentinel-1")
        if satellite not in ("A", "B", "C", "D") or not name.startswith(f"S1{satellite}_IW_SLC_"):
            raise ValueError("Scene identity disagrees with platform")
        if day.replace("-", "") not in name or p["flightDirection"] not in ("ASCENDING", "DESCENDING"):
            raise ValueError("Unexpected acquisition identity")
        if not 1 <= int(p["pathNumber"]) <= 175 or not isinstance(p["bytes"], int) or p["bytes"] <= 0:
            raise ValueError("Invalid orbit or file size")
        url = urlparse(p["url"])
        if url.scheme != "https" or url.hostname != "datapool.asf.alaska.edu" or url.username or url.password:
            raise ValueError("Unexpected download host")
        row = {"scene": name, "date": day, "start": p["startTime"], "satellite": satellite,
               "relative_orbit": int(p["pathNumber"]), "direction": p["flightDirection"],
               "bytes": p["bytes"], "url": p["url"], "md5": p["md5sum"]}
        if name in scenes and scenes[name] != row:
            raise ValueError("Conflicting duplicate scene")
        scenes[name] = row
    if not scenes:
        raise ValueError("No SLC acquisitions found")
    return scenes


def read_bursts(payload, scenes, as_of):
    rows = payload["value"]
    if any("nextlink" in k.lower() for k in payload) or payload.get("@odata.count") != len(rows):
        raise ValueError("Incomplete burst catalog; pagination must be resolved")
    bursts, excluded = {}, []
    for p in rows:
        scene = p["ParentProductName"].removesuffix(".SAFE")
        if scene not in scenes:
            excluded.append({"burst_id": p["Id"], "scene": scene,
                             "reason": "Parent scene absent from independent ASF search; excluded from trial"})
            continue
        parent = scenes[scene]
        day = acquisition_date(p["ContentDate"]["Start"], as_of)
        # CDSE's Name may start S1A even for C/D. Use explicit platform and parent fields.
        if (p["PlatformSerialIdentifier"] != parent["satellite"] or day != parent["date"] or
                p["RelativeOrbitNumber"] != 175 or parent["relative_orbit"] != 175 or
                p["OrbitDirection"] != "ASCENDING" or parent["direction"] != "ASCENDING" or
                p["PolarisationChannels"] != "VV" or p["OperationalMode"] != "IW" or
                p["ParentProductType"] != "IW_SLC__1S" or p["SwathIdentifier"] not in ("IW1", "IW2", "IW3")):
            raise ValueError("Burst and scene acquisition metadata disagree")
        if not contains_point(p["GeoFootprint"]):
            raise ValueError("Burst footprint does not contain Umka")
        row = {"id": p["Id"], "burst_id": p["BurstId"], "sub_swath": p["SwathIdentifier"],
               "scene": scene, "date": day, "satellite": parent["satellite"],
               "footprint": p["GeoFootprint"]}
        if row["id"] in bursts and bursts[row["id"]] != row:
            raise ValueError("Conflicting burst record")
        bursts[row["id"]] = row
    if not bursts:
        raise ValueError("No independently matched Umka bursts")
    return list(bursts.values()), excluded


def choose_pair(bursts, as_of):
    """Use one satellite, one burst and a 12-day interval, leaving 21 days for orbit products."""
    groups = defaultdict(list)
    identities = Counter((b["date"], b["burst_id"], b["sub_swath"]) for b in bursts)
    for burst in bursts:
        if (date.fromisoformat(burst["date"]) <= as_of - timedelta(days=21) and
                identities[(burst["date"], burst["burst_id"], burst["sub_swath"])] == 1):
            groups[(burst["satellite"], burst["burst_id"], burst["sub_swath"])].append(burst)
    candidates = []
    for rows in groups.values():
        by_date = defaultdict(list)
        for row in rows:
            by_date[row["date"]].append(row)
        for second in sorted(by_date):
            first = (date.fromisoformat(second) - timedelta(days=12)).isoformat()
            if first in by_date and len(by_date[first]) == len(by_date[second]) == 1:
                candidates.append([by_date[first][0], by_date[second][0]])
    if not candidates:
        raise ValueError("No unambiguous same-satellite 12-day pair with orbit lead time")
    return max(candidates, key=lambda pair: (pair[1]["date"], pair[0]["satellite"]))


def make_trial(pair, scenes, as_of):
    dates = [p["date"] for p in pair]
    context = {"InSAR_pairs": [dates], "burst_id": pair[0]["burst_id"],
               "sub_swath": pair[0]["sub_swath"], "polarization": "VV",
               "coherence_window_az": 2, "coherence_window_rg": 10,
               "n_az_looks": 1, "n_rg_looks": 4,
               "spatial_extent": None, "temporal_extent": None, "temporal_baseline": None}
    return {"as_of": as_of.isoformat(), "status": "prepared_not_submitted",
            "accepted_for_publication": False, "purpose": "Single-pair processing trial, not displacement time series",
            "baseline_policy": "Keep the reviewed 2016–2024 release unchanged; new results require separate review",
            "relative_orbit": 175, "direction": "ASCENDING", "satellite": pair[0]["satellite"],
            "sources": [{"burst": p, "slc": scenes[p["scene"]]} for p in pair],
            "orbit_policy": "21-day lead time is a selection heuristic; inspect actual orbit products in processing logs",
            "runtime": {"cwl_commit": CWL_COMMIT, "cwl_url": CWL,
                        "container_tag": "ghcr.io/cloudinsar/openeo_insar:20261204T2324",
                        "limitation": "Dated upstream container tag is not an immutable digest"},
            "process_graph": {"interferogram": {"process_id": "run_cwl_to_stac",
                              "arguments": {"cwl": CWL, "context": context}, "result": True}}}


def summarize(scenes, bursts):
    groups = defaultdict(list)
    for row in scenes.values():
        groups[(row["relative_orbit"], row["direction"], row["satellite"])].append(row)
    output = []
    for (orbit, direction, satellite), rows in sorted(groups.items()):
        days = sorted(set(r["date"] for r in rows))
        output.append({"relative_orbit": orbit, "direction": direction, "satellite": satellite,
                       "scenes": len(rows), "acquisition_days": len(days), "first": days[0], "latest": days[-1],
                       "scenes_by_year": dict(sorted(Counter(r["date"][:4] for r in rows).items())),
                       "total_full_scene_bytes": sum(r["bytes"] for r in rows)})
    return {"scene_count": len(scenes), "matched_ascending_bursts": len(bursts), "groups": output}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--as-of", type=date.fromisoformat, default=datetime.now(timezone.utc).date())
    parser.add_argument("--output", type=Path, default=Path("data/updates/sentinel1-availability.json"))
    parser.add_argument("--trial", type=Path, default=Path("data/updates/sentinel1-trial.json"))
    args = parser.parse_args()
    as_of = args.as_of
    end = (as_of + timedelta(days=1)).isoformat() + "T00:00:00Z"
    cache = Path("data/raw/sentinel1/catalog")
    report = {"checked_at_utc": datetime.now(timezone.utc).isoformat(), "as_of": as_of.isoformat(),
              "period_start": START, "point": list(POINT), "point_meaning": "Approximate Umka search point, not asset attribution",
              "accepted_for_publication": False, "receipts": [], "errors": []}
    try:
        url = ASF + "?" + urlencode({"dataset": "SENTINEL-1", "processingLevel": "SLC", "beamMode": "IW",
                   "polarization": "VV+VH", "intersectsWith": f"POINT({POINT[0]} {POINT[1]})",
                   "start": START + "T00:00:00Z", "end": end, "output": "geojson", "maxResults": 2000})
        path = cache / "asf.json"
        report["receipts"].append(fetch_listing(url, path, 20_000_000))
        scenes = read_scenes(json.loads(path.read_text()), as_of)
        where = (f"OData.CSC.Intersects(area=geography'SRID=4326;POINT({POINT[0]} {POINT[1]})') and "
                 f"ContentDate/Start ge {START}T00:00:00Z and ContentDate/Start lt {end} and "
                 "ParentProductType eq 'IW_SLC__1S' and PolarisationChannels eq 'VV' and RelativeOrbitNumber eq 175")
        url = CDSE + "?" + urlencode({"$filter": where, "$orderby": "ContentDate/Start desc", "$top": 1000, "$count": "true"})
        path = cache / "bursts.json"
        report["receipts"].append(fetch_listing(url, path, 10_000_000))
        bursts, excluded = read_bursts(json.loads(path.read_text()), scenes, as_of)
        report["excluded_bursts"] = excluded
        report.update(summarize(scenes, bursts))
        trial = make_trial(choose_pair(bursts, as_of), scenes, as_of)
        trial["catalog_receipts"] = report["receipts"]
        report["status"] = "raw_inputs_available_processing_unverified"
        write_json(args.trial, trial)
        print(f"Found {len(scenes)} SLC scenes and {len(bursts)} matching ascending VV bursts.")
        print("Trial dates:", trial["process_graph"]["interferogram"]["arguments"]["context"]["InSAR_pairs"])
    except (OSError, ValueError, KeyError, TypeError, IndexError, AttributeError, subprocess.TimeoutExpired) as error:
        report["errors"].append(str(error))
        report["status"] = "blocked"
        write_json(args.trial, {"status": "blocked", "accepted_for_publication": False, "errors": report["errors"]})
        print("Catalog check blocked:", error)
    write_json(args.output, report)
    print(f"Report: {args.output}. No processing job submitted or measurements published.")
    return 2 if report["errors"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
