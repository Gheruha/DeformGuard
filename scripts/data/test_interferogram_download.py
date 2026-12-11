import copy
from pathlib import Path
import tempfile
import unittest

from fetch_interferogram import download, HOST

NAME = "phase_coh_20261108T163259_20261120T163259.tif"
METADATA = {"openeo:status": "finished", "assets": {NAME: {"href": f"https://{HOST}/result.tif?signature=private"}}}


class Response:
    status_code = 200
    def __init__(self, chunks, length=None):
        self.chunks = chunks
        self.headers = {} if length is None else {"Content-Length": str(length)}
    def __enter__(self):
        return self
    def __exit__(self, *args):
        pass
    def iter_content(self, **kwargs):
        yield from self.chunks


class DownloadTests(unittest.TestCase):
    def test_bounds_and_invalid_response_preserve_last_good_file(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory)
            (target / NAME).write_bytes(b"previous good raster")
            for response in [Response([b"II*\0" + b"x" * 20]), Response([b"not a tiff"]),
                             Response([b"II*\0"], length=8)]:
                with self.assertRaises(ValueError):
                    download(METADATA, target, get=lambda *a, **k: response, maximum=16)
                self.assertEqual((target / NAME).read_bytes(), b"previous good raster")
                self.assertEqual(len(list(target.iterdir())), 1)

    def test_complete_download_has_checksum_without_signed_url(self):
        with tempfile.TemporaryDirectory() as directory:
            response = Response([b"II", b"*\0", b"payload"], length=11)
            receipt = download(METADATA, Path(directory), get=lambda *a, **k: response, maximum=16)
            self.assertEqual(receipt["bytes"], 11)
            self.assertEqual(len(receipt["sha256"]), 64)
            self.assertNotIn("signature", str(receipt))
            self.assertFalse(receipt["accepted_for_publication"])

    def test_wrong_host_path_traversal_and_unfinished_job_are_rejected(self):
        cases = []
        changed = copy.deepcopy(METADATA);changed["openeo:status"] = "running";cases.append(changed)
        changed = copy.deepcopy(METADATA);changed["assets"][NAME]["href"] = "https://example.org/result";cases.append(changed)
        changed = copy.deepcopy(METADATA);changed["assets"]["../escape.tif"] = changed["assets"].pop(NAME);cases.append(changed)
        with tempfile.TemporaryDirectory() as directory:
            for case in cases:
                with self.assertRaises(ValueError):
                    download(case, Path(directory), get=lambda *a, **k: self.fail("No network expected"))


if __name__ == "__main__":
    unittest.main()
