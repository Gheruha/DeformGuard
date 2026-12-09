import io
import unittest
from unittest.mock import patch

import numpy as np

from inspect_sample import cell_index, dated_values
from range_reader import RangeReader


class Response(io.BytesIO):
    status = 206

    def __init__(self, content, start, end, size, etag='"stable"'):
        super().__init__(content)
        self.headers = {'Content-Range': f'bytes {start}-{end}/{size}', 'ETag': etag}

    def geturl(self):
        return 'https://example.test/data'


class RangeTests(unittest.TestCase):
    def test_seek_cache_eof_and_receipts(self):
        data = b'0123456789'

        def request(req, timeout):
            start, end = map(int, req.headers['Range'][6:].split('-'))
            return Response(data[start:end+1],start,end,len(data))

        with patch('urllib.request.urlopen', side_effect=request) as fetch:
            reader = RangeReader('https://example.test/data',10,block_size=4)
            self.assertEqual(reader.read(3),b'012')
            self.assertEqual(reader.seek(1),1)
            self.assertEqual(reader.read(6),b'123456')
            reader.seek(-2,2)
            buffer = bytearray(4)
            self.assertEqual(reader.readinto(buffer),2)
            self.assertEqual(buffer[:2],b'89')
            self.assertEqual(reader.read(),b'')
            self.assertEqual(reader.downloaded,10)
            self.assertEqual(fetch.call_count,3)
            self.assertEqual(len(reader.receipts),3)

    def test_budget_fails_before_network(self):
        with patch('urllib.request.urlopen') as fetch:
            for opts in ({'max_bytes':3},{'max_seconds':-1}):
                with self.assertRaises(OSError):
                    RangeReader('https://example.test/data',10,block_size=4,**opts).read(1)
            fetch.assert_not_called()

    def test_changed_source_range_status_and_truncation_are_rejected(self):
        responses = [Response(b'0123',0,3,11),Response(b'01',0,3,10),
                     Response(b'0123',0,3,10,etag='W/"weak"')]
        wrong_status = Response(b'0123',0,3,10)
        wrong_status.status = 200
        responses.append(wrong_status)
        for response in responses:
            with patch('urllib.request.urlopen',return_value=response):
                reader = RangeReader('https://example.test/data',10,block_size=4)
                with self.assertRaises(OSError):
                    reader.read(1)
                self.assertEqual(reader.downloaded,0)
        with patch('urllib.request.urlopen',side_effect=[Response(b'0123',0,3,10),Response(b'4567',4,7,10,etag='"changed"')]):
            reader = RangeReader('https://example.test/data',10,block_size=4)
            reader.read(4)
            with self.assertRaises(OSError):
                reader.read(1)


class SampleTests(unittest.TestCase):
    def test_dates_preserve_missing_values_and_real_intervals(self):
        values = np.array([[[0.]],[[np.nan]],[[2.]]])
        dates = dated_values([20200101,20200113,20200206],values)
        self.assertEqual((dates[2]-dates[1]).days,24)
        self.assertTrue(np.isnan(values[1,0,0]))
        for raw in ([20200101,20200101,20200206],[20200206,20200113,20200101],[20200230,20200301,20200302]):
            with self.assertRaises(ValueError):
                dated_values(raw,values)
        with self.assertRaises(ValueError):
            dated_values([20200101,20200113],values)

    def test_native_cell_selection_and_outside_grid(self):
        grid = dict(corner_lat=45.426611,corner_lon=18.237278,post_lat=-.01,post_lon=.01)
        self.assertEqual(cell_index(44.67,20.30,grid,(268,375)),(76,206))
        with self.assertRaises(ValueError):
            cell_index(0,0,grid,(268,375))
        with self.assertRaises(ValueError):
            cell_index(44.67,20.30,{**grid,'post_lat':0},(268,375))


if __name__ == '__main__':
    unittest.main()
