import copy
import hashlib
import json
import unittest
from pathlib import Path

import numpy as np

from normalize_sample import normalize


class NormalizeTests(unittest.TestCase):
    def setUp(self):
        root=Path('data/samples/umka-feasibility')
        self.report=json.loads((root/'sample-report.json').read_text())
        self.csv=(root/'sample.csv').read_bytes()
        self.mask=np.ones((268,375))
        self.transform=dict(west=18.232278,north=45.431611,dx=.01,dy=.01)

    def run_sample(self, raw=None):
        return normalize(self.report,self.csv if raw is None else raw,self.mask,self.transform)

    def altered(self, lines):
        raw=('\n'.join(lines)+'\n').encode()
        self.report['sample_sha256']=hashlib.sha256(raw).hexdigest()
        return raw

    def test_real_snapshot_counts_missing_values_footprints_and_determinism(self):
        payload=self.run_sample()
        self.assertEqual(payload,self.run_sample())
        self.assertEqual(len(payload['observations']),3204)
        self.assertEqual(sum(o['displacement_mm'] is None for o in payload['observations']),90)
        center=next(c for c in payload['cells'] if c['cell_id']=='r76c206')
        self.assertAlmostEqual(center['west'],20.292278)
        self.assertAlmostEqual(center['north'],44.671611)
        self.assertAlmostEqual(center['south'],44.661611)
        self.mask[76,206]=np.nan
        changed=self.run_sample()
        self.assertFalse(next(c for c in changed['cells'] if c['cell_id']=='r76c206')['mask_passed'])
        self.assertNotEqual(payload['id'],changed['id'])

    def test_checksum_is_checked_before_parsing(self):
        with self.assertRaisesRegex(ValueError,'checksum'):
            self.run_sample(self.csv+b'changed')

    def test_duplicate_missing_unknown_and_nonfinite_records_fail(self):
        original=self.csv.decode().splitlines()
        for mode in ('duplicate','missing','unknown','infinite','flag'):
            lines=copy.copy(original)
            if mode=='duplicate': lines.append(lines[1])
            elif mode=='missing': lines.pop()
            else:
                row=lines[1].split(',')
                if mode=='unknown': row[1]='999'
                elif mode=='infinite': row[3]='Infinity'
                elif mode=='flag': row[4]='False'
                lines[1]=','.join(row)
            with self.subTest(mode=mode),self.assertRaises(ValueError):
                self.run_sample(self.altered(lines))


if __name__=='__main__':
    unittest.main()
