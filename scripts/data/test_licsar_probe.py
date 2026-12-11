import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from datetime import date
from unittest.mock import patch

from licsar_probe import assess, containing_frames, fetch_listing, listed_dates, main, network_summary


def listing(names):
    return "".join(f'<a href="{name}/">{name}</a>' for name in names)


class LiCSARAuditTests(unittest.TestCase):
    def test_failed_download_preserves_cached_file_and_removes_partial(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "listing.html"
            path.write_text("previous snapshot")
            with patch("licsar_probe.subprocess.run", return_value=subprocess.CompletedProcess([], 28)):
                with self.assertRaises(OSError):
                    fetch_listing("https://example.org/listing/", path, 100)
            self.assertEqual(path.read_text(), "previous snapshot")
            self.assertEqual(list(Path(directory).iterdir()), [path])

    def test_network_failure_replaces_previous_success_report_with_blocked(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "audit.json"
            output.write_text('{"status":"processing_trial_available"}')
            with patch("sys.argv", ["probe", "--output", str(output), "--as-of", "2026-12-11"]), \
                    patch("licsar_probe.fetch_listing", side_effect=OSError("Download failed")), \
                    patch("builtins.print"):
                self.assertEqual(main(), 2)
            result = json.loads(output.read_text())
            self.assertEqual(result["status"], "blocked")
            self.assertFalse(result["accepted_for_publication"])
            self.assertEqual(result["errors"], ["Download failed"])
            self.assertEqual(result["frames"], [])

    def test_acquisitions_not_modification_dates_determine_freshness(self):
        pairs = listed_dates(listing(["20240203_20240215", "20240203_20240227", "20240215_20240227"]) + "Modified 2026-12-11", "pairs")
        result = assess("175A_04592_131313", pairs, pairs, ["20240203", "20240215", "20240227"], date(2026, 12, 11))
        self.assertEqual(result["latest_interferogram_acquisition"], "2024-02-27")
        self.assertEqual(result["network"]["pairs"], 0)
        self.assertFalse(result["eligible_for_processing_trial"])

    def test_fresh_connected_triangle_is_only_a_processing_candidate(self):
        pairs = ["20261121_20261127", "20261121_20261203", "20261127_20261203"]
        result = assess("153D_04498_131313", pairs[:2], pairs[1:], ["20261121", "20261127", "20261203"], date(2026, 12, 11))
        self.assertTrue(result["eligible_for_processing_trial"])
        self.assertFalse(result["accepted_for_publication"])
        self.assertFalse(result["same_frame_as_published"])
        self.assertEqual(result["network"], {"pairs": 3, "epochs": 3, "components": 1, "triangles": 1})

    def test_disconnected_missing_and_future_epochs_are_not_accepted(self):
        pairs = ["20261121_20261127", "20261121_20261203", "20261127_20261203", "20261205_20261211"]
        epochs = ["20261121", "20261127", "20261203", "20261205", "20261211"]
        result = assess("175A_04592_131313", pairs, [], epochs, date(2026, 12, 11))
        self.assertFalse(result["eligible_for_processing_trial"])
        self.assertEqual(network_summary(pairs)["components"], 2)
        result = assess("175A_04592_131313", pairs[:3], [], epochs[:2], date(2026, 12, 11))
        self.assertTrue(any("disagree" in reason for reason in result["blockers"]))
        with self.assertRaises(ValueError):
            assess("175A_04592_131313", pairs, [], epochs, date(2026, 12, 1))

    def test_listing_rejects_empty_invalid_or_reversed_dates(self):
        for html in ["<html>Login</html>", listing(["20260230_20260301"]), listing(["20261211_20261121"])]:
            with self.assertRaises(ValueError):
                listed_dates(html, "pairs")
        self.assertEqual(listed_dates(listing(["20261121_20261127", "20261121_20261127"]) + '<a href="20261203_20261209.geo.unw.tif">file</a>', "pairs"), ["20261121_20261127"])

    def test_portal_uses_geometry_and_deduplicates_display_layers(self):
        ring = {"lng": [20, 21, 21, 20, 20], "lat": [44, 44, 45, 45, 44]}
        outside = {"lng": [10, 11, 11, 10, 10], "lat": [44, 44, 45, 45, 44]}
        call = {"method": "addPolygons", "args": [[[[ring]], [[outside]]], None, "Ascending", {},
                ["Frame ID:175A_04592_131313", "Frame ID:001A_00000_131313"]]}
        html = '<script type="application/json">' + json.dumps({"x": {"calls": [call, call]}}) + '</script>'
        self.assertEqual([x["frame"] for x in containing_frames(html)], ["175A_04592_131313"])
        with self.assertRaises(ValueError):
            containing_frames("<html>Unavailable</html>")


if __name__ == "__main__":
    unittest.main()
