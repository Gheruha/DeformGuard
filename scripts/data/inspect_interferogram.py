"""Inspect a local trial GeoTIFF around Umka. Does not convert phase into displacement."""
import argparse
import hashlib
import json
from pathlib import Path

from sentinel_catalog import write_json

AOI = (20.27, 44.64, 20.33, 44.70)


def inspect(path):
    import numpy as np
    import rasterio
    from rasterio.windows import from_bounds
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(chunk)
    report = {"file": path.name, "bytes": path.stat().st_size, "sha256": digest.hexdigest(),
              "accepted_for_publication": False, "aoi_wgs84": list(AOI),
              "scope": "Raster support and value inspection only; phase is not validated displacement",
              "bands": [], "limitations": []}
    with rasterio.open(path) as src:
        report.update(crs=str(src.crs), width=src.width, height=src.height,
                      bounds=list(src.bounds), pixel_size=list(src.res), descriptions=list(src.descriptions))
        if src.crs != rasterio.crs.CRS.from_epsg(4326):
            raise ValueError("Expected the documented WGS84 output grid")
        if not 1 <= src.count <= 16:
            raise ValueError("Unexpected band count for a trial interferogram")
        if src.transform.b != 0 or src.transform.d != 0 or src.transform.a <= 0 or src.transform.e >= 0:
            raise ValueError("Expected north-up output grid")
        west, south, east, north = AOI
        if not (src.bounds.left <= west < east <= src.bounds.right and src.bounds.bottom <= south < north <= src.bounds.top):
            raise ValueError("Output does not contain the Umka inspection area")
        window = from_bounds(*AOI, transform=src.transform).round_offsets().round_lengths()
        if window.width * window.height > 5_000_000 or min(window.width, window.height) < 1:
            raise ValueError("Inspection window outside size limits")
        coherence_found = False
        for band in range(1, src.count + 1):
            description = src.descriptions[band - 1] or ""
            values = src.read(band, window=window, masked=True)
            available = values.compressed()
            finite = available[np.isfinite(available)]
            item = {"band": band, "description": description, "pixels": values.size,
                    "finite_pixels": int(finite.size), "masked_pixels": int(np.ma.count_masked(values)),
                    "nonfinite_unmasked_pixels": int(available.size - finite.size),
                    "zero_pixels": int(np.count_nonzero(finite == 0)),
                    "nodata": str(src.nodatavals[band - 1]), "unit": src.units[band - 1]}
            if finite.size:
                item["quantiles"] = dict(zip(["min", "p10", "median", "p90", "max"],
                                             map(float, np.quantile(finite, [0, .1, .5, .9, 1]))))
            if description.lower().startswith("coh_"):
                coherence_found = True
                item["outside_coherence_range"] = int(np.count_nonzero((finite < 0) | (finite > 1)))
                item["fraction_finite_above_0_3"] = float(np.mean(finite >= .3)) if finite.size else None
                report["limitations"].append("Coherence 0.3 is descriptive only, not a calibrated acceptance threshold")
            report["bands"].append(item)
        if not coherence_found:
            report["limitations"].append("No explicit coherence band description; inspect provider metadata before interpreting bands")
        if any(unit is None for unit in src.units):
            report["limitations"].append("One or more band units are absent from raster metadata; verify source conventions before interpreting phase")
        if all(value is None for value in src.nodatavals):
            report["limitations"].append("No explicit nodata value is declared; finite pixels alone do not establish valid phase support")
    report["status"] = "inspected_not_validated"
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", type=Path)
    parser.add_argument("--output", type=Path, default=Path("data/updates/sentinel1-raster-inspection.json"))
    args = parser.parse_args()
    try:
        result = inspect(args.file)
    except Exception as error:
        write_json(args.output, {"status": "blocked", "accepted_for_publication": False,
                                 "error_type": type(error).__name__, "error": str(error)})
        raise
    write_json(args.output, result)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
