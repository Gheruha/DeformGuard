import importlib.util
from pathlib import Path
import tempfile
import unittest

from inspect_interferogram import inspect


@unittest.skipUnless(importlib.util.find_spec("rasterio"), "Install the isolated Sentinel processing requirements")
class RasterInspectionTests(unittest.TestCase):
    def test_declared_masks_nonfinite_values_and_valid_zero_are_distinct(self):
        import numpy as np
        import rasterio
        from rasterio.transform import from_bounds
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "fixture.tif"
            array = np.zeros((3, 8, 8), dtype="float32")
            array[2, :, :] = .5
            array[:, 2, 2] = -9999
            array[:, 3, 3] = np.nan
            array[2, 4, 4] = 1.2
            with rasterio.open(path, "w", driver="GTiff", width=8, height=8, count=3,
                               dtype="float32", crs="EPSG:4326", nodata=-9999,
                               transform=from_bounds(20.26,44.63,20.34,44.71,8,8)) as dst:
                dst.write(array)
                dst.descriptions = ("Phase_ifg_test", "Unw_Phase_ifg_test", "coh_test")
            result = inspect(path)
            self.assertFalse(result["accepted_for_publication"])
            phase = result["bands"][0]
            self.assertEqual(phase["masked_pixels"], 1)
            self.assertEqual(phase["nonfinite_unmasked_pixels"], 1)
            self.assertGreater(phase["zero_pixels"], 0)
            self.assertEqual(phase["zero_pixels"], phase["finite_pixels"])
            self.assertEqual(result["bands"][2]["outside_coherence_range"], 1)

    def test_raster_outside_umka_is_rejected(self):
        import rasterio
        from rasterio.transform import from_bounds
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "elsewhere.tif"
            with rasterio.open(path, "w", driver="GTiff", width=8, height=8, count=1,
                               dtype="float32", crs="EPSG:4326",
                               transform=from_bounds(10,40,11,41,8,8)):
                pass
            with self.assertRaises(ValueError):
                inspect(path)


if __name__ == "__main__":
    unittest.main()
