import copy
from datetime import date
import json
from pathlib import Path
import tempfile
import unittest

from sentinel_catalog import choose_pair, contains_point, read_bursts, read_scenes
from sentinel_job import check_state, load_trial, safe_message, BACKEND

ROOT = Path(__file__).resolve().parents[2]


class SentinelTrialTests(unittest.TestCase):
    def test_errors_do_not_echo_signed_urls_or_relative_signature_parameters(self):
        for value in ["https://example.org/result?X-Amz-Signature=secretvalue",
                      "url: /result?X-Amz-Credential=secretvalue&X-Amz-Signature=secretvalue",
                      "Bearer secretvalue", "access_token=secretvalue"]:
            self.assertNotIn("secretvalue", safe_message(value))

    def setUp(self):
        self.trial = json.loads((ROOT / "data/updates/sentinel1-trial.json").read_text())
        self.pair = [s["burst"] for s in self.trial["sources"]]
        self.as_of = date(2026, 12, 11)
        self.catalog = json.loads((ROOT / "scripts/data/fixtures/sentinel-catalog-sample.json").read_text())

    def test_real_catalog_records_use_platform_field_instead_of_misleading_burst_name(self):
        scenes = read_scenes(self.catalog["asf"], self.as_of)
        bursts, excluded = read_bursts(self.catalog["cdse"], scenes, self.as_of)
        self.assertEqual(len(bursts), 2)
        self.assertEqual(excluded, [])
        self.assertTrue(all(b["satellite"] == "C" for b in bursts))
        self.assertTrue(all(b["Name"].startswith("S1A-") for b in self.catalog["cdse"]["value"]))

    def test_unmatched_old_scene_is_reported_and_cannot_enter_trial(self):
        scenes = read_scenes(self.catalog["asf"], self.as_of)
        cdse = copy.deepcopy(self.catalog["cdse"])
        cdse["value"].append({"Id": "unmatched", "ParentProductName": "missing.SAFE"})
        cdse["@odata.count"] = 3
        bursts, excluded = read_bursts(cdse, scenes, self.as_of)
        self.assertEqual(len(bursts), 2)
        self.assertEqual(excluded[0]["burst_id"], "unmatched")

    def test_invalid_product_future_date_and_mismatched_metadata_fail(self):
        for field, value in [("processingLevel", "GRD"), ("url", "https://example.org/data.zip"),
                             ("startTime", "2027-01-01T00:00:00Z"), ("platform", "Sentinel-1D")]:
            catalog = copy.deepcopy(self.catalog["asf"])
            catalog["features"][0]["properties"][field] = value
            with self.assertRaises(ValueError):
                read_scenes(catalog, self.as_of)
        scenes = read_scenes(self.catalog["asf"], self.as_of)
        self.catalog["cdse"]["value"][0]["PlatformSerialIdentifier"] = "D"
        with self.assertRaises(ValueError):
            read_bursts(self.catalog["cdse"], scenes, self.as_of)

    def test_recorded_trial_is_one_same_satellite_pair_and_unapproved(self):
        trial, digest = load_trial(ROOT / "data/updates/sentinel1-trial.json")
        self.assertEqual(len(digest), 64)
        self.assertFalse(trial["accepted_for_publication"])
        self.assertEqual(trial["process_graph"]["interferogram"]["arguments"]["context"]["InSAR_pairs"],
                         [["2026-11-08", "2026-11-20"]])
        self.assertEqual(choose_pair(self.pair, self.as_of), self.pair)

    def test_rejects_mixed_satellites_ambiguous_dates_and_short_orbit_lead(self):
        mixed = copy.deepcopy(self.pair)
        mixed[0]["satellite"] = "D"
        for rows, as_of in [(mixed, self.as_of), (self.pair + [self.pair[0]], self.as_of),
                            (self.pair, date(2026, 11, 25))]:
            with self.assertRaises(ValueError):
                choose_pair(rows, as_of)

    def test_graph_changes_and_false_approval_cannot_submit(self):
        mutations = [lambda t: t.update(accepted_for_publication=True),
                     lambda t: t["process_graph"]["interferogram"]["arguments"].update(cwl="https://example.org/other"),
                     lambda t: t["sources"][0]["slc"].update(direction="DESCENDING"),
                     lambda t: t["sources"][0]["burst"].update(satellite="D")]
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "trial.json"
            for mutate in mutations:
                changed = copy.deepcopy(self.trial)
                mutate(changed)
                path.write_text(json.dumps(changed))
                with self.assertRaises(ValueError):
                    load_trial(path)

    def test_job_identity_and_uncertain_submission_prevent_duplicate_jobs(self):
        state = {"backend": BACKEND, "graph_sha256": "known", "job_id": "j-example"}
        check_state(state, "known")
        with self.assertRaises(ValueError):
            check_state(state, "different")
        del state["job_id"]
        with self.assertRaises(ValueError):
            check_state(state, "known")

    def test_footprint_with_hole_does_not_cover_point(self):
        geometry = copy.deepcopy(self.pair[0]["footprint"])
        self.assertTrue(contains_point(geometry))
        geometry["coordinates"].append([[20.29,44.66],[20.31,44.66],[20.31,44.68],[20.29,44.68],[20.29,44.66]])
        self.assertFalse(contains_point(geometry))

    def test_catalog_limits_empty_data_and_unmatched_parent_are_explicit(self):
        with self.assertRaises(ValueError):
            read_scenes({"type":"FeatureCollection", "features": []}, self.as_of)
        with self.assertRaises(ValueError):
            read_scenes({"type":"FeatureCollection", "features": [{}] * 2000}, self.as_of)
        with self.assertRaises(ValueError):
            read_bursts({"value": [], "@odata.count": 1}, {}, self.as_of)
        with self.assertRaises(ValueError):
            read_bursts({"value": [], "@odata.count": 0, "@odata.nextLink": "next"}, {}, self.as_of)
        with self.assertRaises(ValueError):
            read_bursts({"value": [{"Id":"missing", "ParentProductName":"absent.SAFE"}], "@odata.count": 1}, {}, self.as_of)


if __name__ == "__main__":
    unittest.main()
