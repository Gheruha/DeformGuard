"""Extract a fixed nine-cell research sample; never approve it for publication."""
import csv
import hashlib
import json
import os
from datetime import datetime, timezone
from pathlib import Path

import h5py
import numpy as np

from range_reader import RangeReader

FRAME = "175A_04592_131313"
URL = f"https://dap.ceda.ac.uk/neodc/comet/publications_data/AHB_LiCSBAS/v1.0/AHB_LiCSBAS_outputs.202512_unzipped/{FRAME}/{FRAME}.cum.h5"
SIZE = 371251611
TARGET = (44.67, 20.30)  # Approximate search point, not a surveyed asset.


def dated_values(raw_dates, values):
    dates = [datetime.strptime(str(int(x)), "%Y%m%d").date() for x in raw_dates]
    if len(dates) < 2 or any(a >= b for a, b in zip(dates, dates[1:])):
        raise ValueError("Acquisition dates must be distinct and increasing")
    if values.ndim != 3 or values.shape[0] != len(dates):
        raise ValueError("Date and displacement dimensions disagree")
    return dates


def cell_index(lat, lon, grid, shape):
    if not all(np.isfinite(v) for v in grid.values()) or not grid['post_lat'] or not grid['post_lon']:
        raise ValueError("Invalid geographic grid")
    row = round((lat - grid['corner_lat']) / grid['post_lat'])
    col = round((lon - grid['corner_lon']) / grid['post_lon'])
    if not (1 <= row < shape[0] - 1 and 1 <= col < shape[1] - 1):
        raise ValueError("Search point and neighbors must lie inside the grid")
    return row, col


def main():
    out = Path('data/feasibility')
    out.mkdir(parents=True, exist_ok=True)
    report = {
        'checked_at': datetime.now(timezone.utc).isoformat(),
        'frame': FRAME, 'source_url': URL, 'source_size_bytes': SIZE,
        'source_full_sha256': None,
        'accepted_for_publication': False,
        'scope': 'Fixed nine-cell feasibility sample, not road measurements',
        'target_lat_lon': TARGET,
        'catalogue': 'https://catalogue.ceda.ac.uk/uuid/5c8a8297aed24118b23440f6742b860e/',
        'licence': 'OGL-3.0; retain catalogue and accompanying paper attribution',
        'units': 'mm', 'positive_direction': 'toward satellite (LOS decrease)',
        'convention_evidence': 'https://github.com/comet-licsar/LiCSBAS/blob/master/bin/LiCSBAS13_sb_inv.py',
        'convention_status': 'LiCSBAS convention; no units/sign attributes in this source cube',
        'publication_blockers': [
            'Apply and interpret the provider final mask before selecting publishable cells',
            'Confirm correction/reference conventions for this archived cum variable',
            'Verify pixel footprint convention against the companion GeoTIFF',
            'Regional 1 km product cannot support short road-section ranking',
        ],
    }
    reader = RangeReader(URL, SIZE)
    try:
        with h5py.File(reader, 'r') as source:
            shape = source['cum'].shape
            if len(shape) != 3 or shape != (356, 268, 375):
                raise ValueError('Source dimensions changed; review candidate again')
            grid = {k: float(source[k][()]) for k in ('corner_lat', 'corner_lon', 'post_lat', 'post_lon')}
            row, col = cell_index(*TARGET, grid, shape[1:])
            report.update(grid=grid, cube_shape=shape, center_row_col=[row, col],
                          reference_area=source['refarea'][()].decode('ascii'))
            print('Reading nine native cells and their dated history…', flush=True)
            values = source['cum'][:, row-1:row+2, col-1:col+2]
            dates = dated_values(source['imdates'][:], values)
            quality = {k: source[k][row-1:row+2, col-1:col+2] for k in
                       ('coh_avg', 'n_gap', 'n_unw', 'n_loop_err', 'maxTlen', 'resid_rms')}
        cells = []
        for y in range(3):
            for x in range(3):
                iy, ix = row + y - 1, col + x - 1
                cells.append({'row': iy, 'col': ix,
                    'grid_lat': grid['corner_lat'] + iy * grid['post_lat'],
                    'grid_lon': grid['corner_lon'] + ix * grid['post_lon'],
                    'finite_epochs': int(np.isfinite(values[:,y,x]).sum()),
                    'quality_raw': {k: float(v[y,x]) if np.isfinite(v[y,x]) else None for k,v in quality.items()}})
        report.update(status='sample_extracted', first_date=str(dates[0]), last_date=str(dates[-1]),
                      epoch_count=len(dates), cells=cells,
                      longest_acquisition_gap_days=max((b-a).days for a,b in zip(dates,dates[1:])))
        csv_path = out / 'sample.csv'
        temporary = out / 'sample.csv.part'
        with temporary.open('w', newline='') as stream:
            writer = csv.writer(stream)
            writer.writerow(['date','row','col','source_cum_mm','finite','publication_status'])
            for t, date in enumerate(dates):
                for y in range(3):
                    for x in range(3):
                        value = values[t,y,x]
                        finite = bool(np.isfinite(value))
                        writer.writerow([date,row+y-1,col+x-1,float(value) if finite else '',finite,'unreviewed'])
        temporary.replace(csv_path)
        report['sample_sha256'] = hashlib.sha256(csv_path.read_bytes()).hexdigest()
        report['finite_cells'] = sum(c['finite_epochs'] > 0 for c in cells)
        # Only plot source values; no interpolation, ranking or fitted hazard model.
        os.environ.setdefault('MPLCONFIGDIR', str(out / 'matplotlib'))
        import matplotlib
        matplotlib.use('Agg')
        import matplotlib.pyplot as plt
        figure, axis = plt.subplots(figsize=(11, 5))
        for y in range(3):
            for x in range(3):
                axis.plot(dates, values[:,y,x], '.', markersize=2, label=f'{row+y-1}/{col+x-1}')
        axis.set(title='Umka-area regional sample — unreviewed archive values',
                 ylabel='Source cumulative LOS displacement (mm)*', xlabel='Acquisition date')
        axis.legend(title='Native row/column', ncol=3, fontsize=7)
        axis.grid(alpha=.2)
        figure.text(.02,.015,'*LiCSBAS convention. Mask/corrections pending review. Approx. 1 km product; not road-level monitoring.',fontsize=8)
        figure.tight_layout(rect=(0,.04,1,1))
        figure.savefig(out / 'sample.png', dpi=140)
        plt.close(figure)
    except Exception as error:
        report.update(status='sample_failed', error=str(error))
        raise
    finally:
        report.update(downloaded_bytes=reader.downloaded, source_etag=reader.etag,
                      range_sha256=reader.receipts)
        (out / 'sample-report.json').write_text(json.dumps(report,indent=2,allow_nan=False)+'\n')
        reader.close()
    print(f"Extracted {report['epoch_count']} dates; {report['finite_cells']}/9 cells contain finite values. Publication remains blocked.")


if __name__ == '__main__':
    main()
