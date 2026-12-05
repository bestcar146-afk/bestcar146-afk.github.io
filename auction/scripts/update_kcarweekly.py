"""Refresh public K Car weekly auction listings only; never submit K Car bids."""
import concurrent.futures
import hashlib
import json
import re
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://www.kcarauction.com'
PAGE_SIZE = 10
MAX_PAGES = 300
WORKERS = 8
KST = timezone(timedelta(hours=9))
DESKTOP_USER_AGENT = (
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) '
    'AppleWebKit/537.36 (KHTML, like Gecko) '
    'Chrome/132.0.0.0 Safari/537.36'
)
LIST_PATH = '/kcar/auction/weekly_auction/colAuction.do?PAGE_TYPE=wCfm&LANE_TYPE={lane}'
LIST_ENDPOINT = '/kcar/auction/getAuctionCarList_ajax.do'
DETAIL_PATH = '/kcar/auction/weekly_detail/auction_detail_view.do'
BRANDS = {
    '현대': 'Hyundai', '기아': 'Kia', '제네시스': 'Genesis', '쉐보레': 'Chevrolet',
    '한국GM': 'Chevrolet', '르노코리아': 'Renault Korea', '르노삼성': 'Renault Samsung',
    '쌍용': 'SsangYong', 'KG모빌리티': 'KG Mobility', '벤츠': 'Mercedes-Benz',
    '메르세데스-벤츠': 'Mercedes-Benz', 'BMW': 'BMW', '아우디': 'Audi',
    '폭스바겐': 'Volkswagen', '볼보': 'Volvo', '테슬라': 'Tesla', '토요타': 'Toyota',
    '렉서스': 'Lexus', '혼다': 'Honda', '랜드로버': 'Land Rover', '포르쉐': 'Porsche',
    '미니': 'MINI', '재규어': 'Jaguar', '포드': 'Ford', '쉐보레(GM대우)': 'Chevrolet',
    'KGM': 'KG Mobility', '르노코리아(삼성)': 'Renault Korea', '링컨': 'Lincoln',
}
FUELS = {
    '가솔린': 'Gasoline', '휘발유': 'Gasoline', '디젤': 'Diesel', '경유': 'Diesel',
    'LPG': 'LPG', '가솔린+전기': 'Gasoline hybrid', '가솔린 + 전기': 'Gasoline hybrid',
    '전기': 'Electric', '수소': 'Hydrogen',
}
COLORS = {'흰색': 'White', '검정': 'Black', '검정색': 'Black', '회색': 'Gray', '은색': 'Silver',
          '청색': 'Blue', '파랑': 'Blue', '빨강': 'Red', '빨간색': 'Red', '기타': 'Other'}


def request_json(path, payload=None, referer=None):
    url = BASE + path
    headers = {
        'User-Agent': 'Mozilla/5.0 (compatible; BEST-CAR-STAR-weekly-catalog/1.0)',
        'Accept': 'application/json, text/plain, */*',
    }
    if payload is None:
        req = urllib.request.Request(url, headers=headers)
    else:
        headers.update({'Referer': referer or BASE + LIST_PATH.format(lane='A'),
                        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
                        'X-Requested-With': 'XMLHttpRequest'})
        req = urllib.request.Request(url, data=urllib.parse.urlencode(payload).encode(), headers=headers)
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=35) as response:
                result = json.loads(response.read().decode('utf-8'))
            if not isinstance(result, dict):
                raise ValueError('K Car returned an invalid response')
            return result
        except Exception:
            if attempt == 2:
                raise
            time.sleep(1.5 * (attempt + 1))


def list_payload(lane, start):
    return {
        'AUC_TYPE': 'weekly', 'MNUFTR_CD': '', 'MODEL_GRP_CD': '', 'MODEL_CD': '',
        'PAGE_CNT': str(PAGE_SIZE), 'START_RNUM': str(start), 'ORDER': '', 'OPTION_CD': '',
        'FORM_YR_ST': '', 'FORM_YR_ED': '', 'AUC_START_PRC_ST': '', 'AUC_START_PRC_ED': '',
        'MILG_ST': '', 'MILG_ED': '', 'CNO': '', 'FUEL_CD': '', 'GBOX_DCD': '', 'COLOR_CD': '',
        'SRC_OPT': 'weekly', 'CAR_TYPE': '', 'CARMD_CD': '', 'PAGE_TYPE': 'wCfm',
        'LANE_TYPE': lane, 'TO_DATE': '', 'FROM_DATE': '', 'CAR_STAT_CD': '',
    }


def list_weekly():
    rows, seen = [], set()
    for lane in 'ABCD':
        referer = BASE + LIST_PATH.format(lane=lane)
        stop_lane = False
        for first_page in range(1, MAX_PAGES + 1, WORKERS):
            page_nums = range(first_page, min(first_page + WORKERS, MAX_PAGES + 1))
            with concurrent.futures.ThreadPoolExecutor(max_workers=WORKERS) as pool:
                results = list(pool.map(lambda page: request_json(
                    LIST_ENDPOINT, list_payload(lane, page), referer), page_nums))
            for result in results:
                batch = result.get('CAR_LIST')
                if not isinstance(batch, list):
                    raise ValueError('K Car weekly inventory response has no vehicle list')
                if not batch:
                    stop_lane = True
                    break
                for row in batch:
                    if not isinstance(row, dict) or not re.fullmatch(r'CA[A-Z0-9]+', str(row.get('CAR_ID', ''))):
                        raise ValueError('K Car weekly inventory has an invalid vehicle ID')
                    if not row.get('AUC_CD') or not row.get('AUC_STRT_END_DATETIME'):
                        raise ValueError('K Car weekly inventory is missing auction timing')
                    key = (row['AUC_CD'], row['CAR_ID'])
                    if key not in seen:
                        seen.add(key)
                        rows.append(row)
                if len(batch) < PAGE_SIZE:
                    stop_lane = True
                    break
            if stop_lane:
                break
        else:
            raise ValueError('K Car weekly inventory exceeded the pagination safety limit')
    return rows


def kst_timestamp(value):
    return value.isoformat(timespec='minutes')


def auction_times(row):
    match = re.search(r'(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})\s*~\s*(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})',
                      str(row.get('AUC_STRT_END_DATETIME', '')))
    if not match:
        raise ValueError('Unrecognized K Car weekly auction time range')
    start = datetime.strptime(match.group(1) + ' ' + match.group(2), '%Y-%m-%d %H:%M').replace(tzinfo=KST)
    end = datetime.strptime(match.group(3) + ' ' + match.group(4), '%Y-%m-%d %H:%M').replace(tzinfo=KST)
    if end <= start:
        raise ValueError('K Car weekly auction deadline is invalid')
    return kst_timestamp(start), kst_timestamp(end)


def image_urls(row):
    images = []
    def collect(value):
        if isinstance(value, str):
            candidate = value.strip()
            if candidate.startswith(('http://', 'https://', '//')):
                parsed = urllib.parse.urlsplit('https:' + candidate if candidate.startswith('//') else candidate)
                if parsed.scheme == 'https' and parsed.hostname == 'www.kcarauction.com' and re.search(r'\.(?:jpe?g|png|webp)(?:$)', parsed.path, re.I):
                    images.append(urllib.parse.urlunsplit(parsed))
            elif re.search(r'\.(?:jpe?g|png|webp)(?:$)', candidate, re.I):
                images.append(urllib.parse.urljoin(BASE + '/auction/IMAGE_UPLOAD/CAR/', candidate.lstrip('/')))
        elif isinstance(value, list):
            for item in value:
                collect(item)
        elif isinstance(value, dict):
            for item in value.values():
                collect(item)
    # K Car may include one or many image paths in a listing row. Preserve all
    # provider-supplied gallery URLs and leave inspection/report assets alone.
    for key, value in row.items():
        if re.search(r'(?:photo|image|thumbnail|thumb|picture|사진|이미지)', str(key), re.I):
            collect(value)
    return list(dict.fromkeys(images))


def detail_image_urls(row):
    """Read the full-size public gallery paths embedded in K Car's detail page."""
    car_id = str(row.get('CAR_ID') or '')
    auction_id = str(row.get('AUC_CD') or '')
    if not re.fullmatch(r'CA[A-Z0-9]+', car_id) or not auction_id:
        raise ValueError('K Car weekly listing has invalid detail-page identifiers')

    query = urllib.parse.urlencode({
        'PAGE_TYPE': 'wCfm',
        'CAR_ID': car_id,
        'AUC_CD': auction_id,
        'CLIENT_TZ': 'Etc/GMT-9',
    })
    referer = BASE + LIST_PATH.format(lane='A')
    request = urllib.request.Request(
        BASE + DETAIL_PATH + '?' + query,
        headers={
            'User-Agent': DESKTOP_USER_AGENT,
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Referer': referer,
        },
    )
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=35) as response:
                page = response.read().decode('utf-8', errors='replace')
            break
        except Exception:
            if attempt == 2:
                raise
            time.sleep(1.5 * (attempt + 1))

    # K Car embeds every gallery image path in the desktop detail page, even
    # though its listing API returns only the cover image. Use the full-size
    # _1180 variants and preserve their source order for the website gallery.
    pattern = re.compile(
        rf"/auction/IMAGE_UPLOAD/CAR/[0-9]+/{re.escape(car_id)}/"
        rf"{re.escape(car_id)}[A-Za-z0-9]+_1180\.(?:jpe?g|png|webp)",
        re.I,
    )
    paths = list(dict.fromkeys(pattern.findall(page)))
    images = [urllib.parse.urljoin(BASE, path) for path in paths]
    if not images:
        raise ValueError(f'K Car detail page did not expose photos for {car_id}')
    if len(images) > 100:
        raise ValueError(f'K Car detail page returned an unexpected photo count for {car_id}')
    return images


def brand_name(value):
    value = str(value or '').strip()
    return BRANDS.get(value, value or 'N:A')


def number(value):
    try:
        result = int(str(value).replace(',', '').strip())
        return result if result > 0 else None
    except (TypeError, ValueError):
        return None


def build_record(row, images):
    start, close = auction_times(row)
    car_name = str(row.get('CAR_NM') or '').strip()
    brand = brand_name(row.get('MNUFTR_NM'))
    model = str(row.get('MODEL_NM') or '').strip()
    # CAR_NM sometimes contains the model as well as the grade; avoid duplicating it.
    trim = car_name
    for token in (str(row.get('MNUFTR_NM') or '').strip(), model):
        if token:
            trim = trim.replace(token, '', 1).strip()
    start_krw = number(row.get('AUC_STRT_PRC'))
    identity = f"KCAR-W-{row['AUC_CD']}-{row['CAR_ID']}"
    overview = {
        'Mileage': str(number(row.get('MILG')) or 'N:A') + ' km',
        'Fuel': FUELS.get(str(row.get('FUEL_TYPE_NM') or ''), str(row.get('FUEL_TYPE_NM') or 'N:A')),
        'Transmission': {'001': 'Automatic', '002': 'Manual'}.get(str(row.get('GBOX_DCD') or ''), 'N:A'),
        'Color': COLORS.get(str(row.get('EXTERIOR_COLOR_NM') or ''), str(row.get('EXTERIOR_COLOR_NM') or 'N:A')),
        'Registration Number': str(row.get('CNO') or 'N:A'),
        'Auction venue': str(row.get('AUC_PLC_NM') or 'K Car Auction'),
        'Auction lot': str(row.get('EXBIT_SEQ') or row.get('AUC_SEQ') or 'N:A'),
        'Auction event': str(row.get('AUC_CD') or ''),
    }
    detail = {
        'id': identity, 'overview': overview, 'images': images,
        'thumbnails': images,
        'inspection': [], 'options': [],
    }
    return {
        'id': identity, 'provider': 'kcarweekly', 'source': 'K Car Auction', 'sample': True,
        'make': brand, 'model': model or car_name or 'N:A', 'trim': trim,
        'year': number(row.get('FORM_YR')) or 'N:A', 'mileage': number(row.get('MILG')),
        'fuel': FUELS.get(str(row.get('FUEL_TYPE_NM') or ''), str(row.get('FUEL_TYPE_NM') or 'N:A')),
        'transmission': overview['Transmission'], 'registration_number': str(row.get('CNO') or ''),
        'currentBidKRW': start_krw, 'priceBasis': 'startingPrice', 'currency': 'KRW',
        'start': None, 'close': close, 'opens': start, 'auctionStart': start,
        'images': images, 'overview': overview, 'inspection': [], 'inspected': False,
        'bidStatus': 'open', 'roundId': str(row['AUC_CD']), 'detail': detail,
    }


def old_records():
    old = {}
    p = ROOT / 'data/kcarweekly-summary.json'
    if not p.exists():
        return old
    try:
        for summary in json.loads(p.read_text()):
            path = ROOT.parent / str(summary.get('detailUrl', '')).lstrip('/')
            detail = json.loads(path.read_text())
            if detail.get('id') == summary.get('id') and isinstance(detail.get('images'), list):
                old[summary['id']] = (summary, detail)
    except (OSError, ValueError, TypeError):
        return old
    return old


def write_catalog(cars):
    folder = ROOT / 'data/kcarweekly'
    folder.mkdir(parents=True, exist_ok=True)
    summaries, referenced = [], set()
    for summary, detail in cars:
        payload = json.dumps(detail, ensure_ascii=False, separators=(',', ':'))
        filename = detail['id'] + '-' + hashlib.sha256(payload.encode()).hexdigest()[:12] + '.json'
        (folder / filename).write_text(payload)
        item = {k: v for k, v in summary.items() if k not in ('overview', 'inspection', 'images', 'detail')}
        item['images'] = summary.get('images', [])
        item['detailUrl'] = '/auction/data/kcarweekly/' + filename
        summaries.append(item)
        referenced.add(filename)
    (ROOT / 'data/kcarweekly-summary.json').write_text(json.dumps(summaries, ensure_ascii=False, separators=(',', ':')))
    for path in folder.glob('*.json'):
        if path.name not in referenced:
            path.unlink()


def main():
    rows = list_weekly()
    previous = old_records()
    if not rows and previous:
        # During a temporary empty response, do not erase a still-open weekly snapshot.
        now = datetime.now(timezone.utc)
        active = [pair for pair in previous.values() if datetime.fromisoformat(pair[0]['close']) > now]
        if active:
            raise ValueError('K Car returned an empty weekly inventory while the prior auction is still open')
    def convert(row):
        identity = f"KCAR-W-{row['AUC_CD']}-{row['CAR_ID']}"
        fingerprint = hashlib.sha256(json.dumps(row, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
        cached = previous.get(identity)
        if (cached
                and cached[1].get('gallerySource') == 'public-detail-page-v1'
                and (cached[1].get('sourceFingerprint') or cached[0].get('sourceFingerprint')) == fingerprint):
            images = cached[1]['images']
            summary = build_record(row, images)
            detail = summary.pop('detail')
            detail['sourceFingerprint'] = fingerprint
            detail['gallerySource'] = 'public-detail-page-v1'
            return summary, detail
        images = detail_image_urls(row)
        summary = build_record(row, images)
        detail = summary.pop('detail')
        detail['sourceFingerprint'] = fingerprint
        detail['gallerySource'] = 'public-detail-page-v1'
        return summary, detail
    with concurrent.futures.ThreadPoolExecutor(max_workers=WORKERS) as pool:
        records = list(pool.map(convert, rows))
    now = datetime.now(KST).isoformat(timespec='seconds')
    write_catalog(records)
    print('Updated K Car weekly inventory:', len(records), 'vehicles at', now)


if __name__ == '__main__':
    main()
