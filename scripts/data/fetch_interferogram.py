"""Download the single trial GeoTIFF with byte limits; keep signed URLs private."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import tempfile
from urllib.parse import urlparse

from sentinel_catalog import write_json

HOST = "s3.waw3-1.openeo.v1.dataspace.copernicus.eu"
LIMIT = 512 * 1024 * 1024


def download(metadata, destination, get=None, maximum=LIMIT):
    assets = metadata.get("assets", {})
    if metadata.get("openeo:status") != "finished" or len(assets) != 1:
        raise ValueError("Expected one asset from a finished trial")
    name, asset = next(iter(assets.items()))
    if not re.fullmatch(r"phase_coh_\d{8}T\d{6}_\d{8}T\d{6}\.tif", name):
        raise ValueError("Unexpected raster name")
    url = urlparse(asset["href"])
    if url.scheme != "https" or url.hostname != HOST or url.username or url.password or url.port not in (None, 443):
        raise ValueError("Unrecognized result host; inspect the provider inventory")
    if get is None:
        import requests
        get = requests.get
    destination.mkdir(parents=True, exist_ok=True)
    if shutil.disk_usage(destination).free < maximum + 1024 * 1024 * 1024:
        raise ValueError("Insufficient space for bounded download and inspection")
    with tempfile.NamedTemporaryFile(dir=destination, delete=False) as handle:
        temporary = Path(handle.name)
    digest, size, magic = hashlib.sha256(), 0, b""
    try:
        with get(asset["href"], stream=True, timeout=(15, 120), allow_redirects=False) as response:
            if response.status_code != 200:
                raise ValueError(f"Result download returned HTTP {response.status_code}; refresh result metadata if expired")
            length = response.headers.get("Content-Length")
            if length and int(length) > maximum:
                raise ValueError("Result exceeds download byte limit")
            with temporary.open("wb") as target:
                for chunk in response.iter_content(chunk_size=1024 * 1024):
                    if not chunk:
                        continue
                    size += len(chunk)
                    if size > maximum:
                        raise ValueError("Result stream exceeds download byte limit")
                    magic = (magic + chunk[:4])[:4] if len(magic) < 4 else magic
                    digest.update(chunk)
                    target.write(chunk)
            if length and size != int(length):
                raise ValueError("Incomplete result download")
        if magic not in (b"II*\x00", b"MM\x00*", b"II+\x00", b"MM\x00+"):
            raise ValueError("Returned bytes are not a TIFF")
        temporary.replace(destination / name)
        return {"file": name, "bytes": size, "sha256": digest.hexdigest(), "source_host": HOST,
                "accepted_for_publication": False, "scope": "Downloaded processing artifact, not validated observations"}
    finally:
        temporary.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--metadata", type=Path, default=Path("data/raw/sentinel1/result-metadata.json"))
    parser.add_argument("--directory", type=Path, default=Path("data/raw/sentinel1/results"))
    args = parser.parse_args()
    metadata = json.loads(args.metadata.read_text())
    state = json.loads(Path("data/raw/sentinel1/job.json").read_text())
    if metadata.get("id") != state["job_id"]:
        raise ValueError("Result metadata belongs to another job")
    receipt = download(metadata, args.directory)
    receipt["job_id"] = state["job_id"]
    receipt["graph_sha256"] = state["graph_sha256"]
    write_json(Path("data/updates/sentinel1-download.json"), receipt)
    print(json.dumps(receipt, indent=2))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        from sentinel_job import safe_message
        print(f"{type(error).__name__}: {safe_message(error)}")
        raise SystemExit(2)
