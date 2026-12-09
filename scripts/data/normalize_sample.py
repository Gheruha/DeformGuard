"""Validate the pinned source sample and normalize it for a regional archive view."""
import argparse
import csv
import hashlib
import json
import math
import urllib.request
from datetime import date
from pathlib import Path

import numpy as np
from PIL import Image

SAMPLE = Path('data/samples/umka-feasibility')
MASK_NAME = '175A_04592_131313.vel.mskd.geo.tif'
MASK_SHA = '73eb3281c6365277eb49f2c7b8861d88dc451ad7f071d980d972757cd0c9d245'
MASK_URL = 'https://dap.ceda.ac.uk/neodc/comet/publications_data/AHB_LiCSBAS/v1.0/AHB_LiCSBAS_outputs.202512_unzipped/175A_04592_131313/' + MASK_NAME
MASK_PATH = Path('data/raw/umka-review') / MASK_NAME
OUTPUT = Path('data/normalized/umka-regional-v1.json')


def canonical(value):
    return json.dumps(value,sort_keys=True,separators=(',',':'),allow_nan=False)


def read_mask(path, grid, shape):
    raw = path.read_bytes()
    if hashlib.sha256(raw).hexdigest() != MASK_SHA:
        raise ValueError('Mask checksum changed; source review required')
    with Image.open(path) as image:
        if image.size != (shape[2],shape[1]):
            raise ValueError('Mask dimensions disagree with source cube')
        tags = image.tag_v2
        keys = tags[34735]
        keymap = {keys[i]: tuple(keys[i+1:i+4]) for i in range(4,len(keys),4)}
        if keymap.get(2048) != (0,1,4326) or keymap.get(1025) != (0,1,1):
            raise ValueError('Expected EPSG:4326 PixelIsArea raster')
        if str(tags.get(42113,'')).strip('\x00').lower() != 'nan':
            raise ValueError('Unexpected mask nodata convention')
        scale, tie = tags[33550], tags[33922]
        if tuple(tie[:3]) != (0.,0.,0.) or not all(math.isclose(a,b,abs_tol=1e-9) for a,b in [
            (scale[0],grid['post_lon']),(scale[1],-grid['post_lat']),
            (tie[3]+scale[0]/2,grid['corner_lon']),
            (tie[4]-scale[1]/2,grid['corner_lat'])]):
            raise ValueError('Mask and source cell centers disagree')
        return np.array(image), {'west':tie[3],'north':tie[4],'dx':scale[0],'dy':scale[1]}


def normalize(report, csv_bytes, mask, transform):
    if hashlib.sha256(csv_bytes).hexdigest() != report['sample_sha256']:
        raise ValueError('Sample checksum mismatch')
    if report['status'] != 'sample_extracted' or report['frame'] != '175A_04592_131313':
        raise ValueError('Unexpected source sample')
    source_cells = {(c['row'],c['col']):c for c in report['cells']}
    if len(source_cells) != 9 or len(report['cells']) != 9:
        raise ValueError('Expected nine distinct cells')
    cells = []
    dates_by_cell = {key:[] for key in source_cells}
    finite_counts = {key:0 for key in source_cells}
    observations = []
    for record in csv.DictReader(csv_bytes.decode().splitlines()):
        key = (int(record['row']),int(record['col']))
        if key not in source_cells:
            raise ValueError('Observation refers to an unknown cell')
        day = date.fromisoformat(record['date'])
        if str(day) != record['date'] or (dates_by_cell[key] and day <= dates_by_cell[key][-1]):
            raise ValueError('Dates must be ISO, distinct and increasing per cell')
        dates_by_cell[key].append(day)
        value = float(record['source_cum_mm']) if record['source_cum_mm'] else None
        if value is not None and not math.isfinite(value):
            raise ValueError('Non-finite displacement is not a missing value')
        if record['finite'] != str(value is not None) or record['publication_status'] != 'unreviewed':
            raise ValueError('Source flags disagree with the original sample')
        finite_counts[key] += value is not None
        observations.append({'cell_id':f'r{key[0]}c{key[1]}','observed_on':str(day),'displacement_mm':value})
    expected_dates = next(iter(dates_by_cell.values()))
    if len(expected_dates) != report['epoch_count'] or not expected_dates:
        raise ValueError('Unexpected epoch count')
    if str(expected_dates[0]) != report['first_date'] or str(expected_dates[-1]) != report['last_date']:
        raise ValueError('Acquisition range disagrees with report')
    for (row,col), cell in source_cells.items():
        if not (0 <= row < mask.shape[0] and 0 <= col < mask.shape[1]):
            raise ValueError('Cell is outside the source grid')
        if dates_by_cell[(row,col)] != expected_dates or finite_counts[(row,col)] != cell['finite_epochs']:
            raise ValueError('Incomplete series or finite count mismatch')
        west = transform['west'] + col * transform['dx']
        north = transform['north'] - row * transform['dy']
        cells.append({'cell_id':f'r{row}c{col}','source_row':row,'source_col':col,
                      'west':round(west,9),'south':round(north-transform['dy'],9),
                      'east':round(west+transform['dx'],9),'north':round(north,9),
                      'mask_passed':bool(np.isfinite(mask[row,col])),
                      'quality':cell['quality_raw']})
    manifest = {
        'schema_version':1,'region_id':'umka','title':'Umka regional archive · 2016–2024',
        'source_frame':report['frame'],'source_url':report['source_url'],
        'source_etag':report['source_etag'],'source_sample_sha256':report['sample_sha256'],
        'source_full_sha256':None,'range_receipts':report['range_sha256'],
        'mask_url':MASK_URL,'mask_sha256':MASK_SHA,'mask_usage':'Eligibility only; velocity values are not imported',
        'catalogue_url':report['catalogue'],'licence':'OGL-3.0',
        'attribution':'Elliott et al. (2026), AHB deformation dataset, NERC EDS CEDA; doi:10.1016/j.rse.2026.115320',
        'units':'mm','positive_direction':'toward_satellite','crs':'EPSG:4326',
        'native_resolution_description':'0.01-degree native grid; approximately 1 km regional product',
        'source_variable':'cum','reference_area':report['reference_area'],
        'reference_epoch':report['first_date'],'first_date':report['first_date'],'last_date':report['last_date'],
        'epoch_count':report['epoch_count'],'processing_version':'deformguard-normalizer-v1',
        'processing':'Source cum values retained unchanged; no interpolation, filtering, correction subtraction, plate adjustment or new reference',
        'intended_use':'regional_historical_archive',
        'limitations':['Regional historical archive, not live monitoring or a road safety assessment',
                       'Single-track line-of-sight motion; not vertical or three-dimensional displacement',
                       'Provider inversion may bridge disconnected networks using a constant-velocity assumption',
                       'Acquisition gaps and missing values remain; finite estimates are not independent ground observations',
                       'Archived cum and filtered/plate-adjusted velocity products must not be interchanged'],
    }
    payload = {'manifest':manifest,'cells':sorted(cells,key=lambda c:c['cell_id']),
               'observations':sorted(observations,key=lambda o:(o['cell_id'],o['observed_on']))}
    payload['id'] = 'umka-regional-' + hashlib.sha256(canonical(payload).encode()).hexdigest()[:20]
    return payload


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fetch-mask',action='store_true')
    args=parser.parse_args()
    if args.fetch_mask:
        with urllib.request.urlopen(MASK_URL,timeout=20) as response:
            raw=response.read(1_000_001)
        if len(raw)>1_000_000 or hashlib.sha256(raw).hexdigest()!=MASK_SHA:
            raise ValueError('Mask size/checksum mismatch')
        MASK_PATH.parent.mkdir(parents=True,exist_ok=True)
        temporary=MASK_PATH.with_suffix('.part')
        temporary.write_bytes(raw)
        temporary.replace(MASK_PATH)
    report=json.loads((SAMPLE/'sample-report.json').read_text())
    mask, transform=read_mask(MASK_PATH,report['grid'],report['cube_shape'])
    payload=normalize(report,(SAMPLE/'sample.csv').read_bytes(),mask,transform)
    OUTPUT.parent.mkdir(parents=True,exist_ok=True)
    temporary=OUTPUT.with_suffix('.part')
    temporary.write_text(canonical(payload)+'\n')
    temporary.replace(OUTPUT)
    print(f"Validated {len(payload['cells'])} cells and {len(payload['observations'])} records: {OUTPUT}")
    print('Publication is separate from import and requires a recorded review.')


if __name__=='__main__':
    main()
