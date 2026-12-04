"""Synchronize the paginated public Autobell Auction Pro catalogue; no bidding endpoints."""
import json, urllib.request, urllib.parse, urllib.error, hashlib, time, re, concurrent.futures
from pathlib import Path
from datetime import datetime, timezone
from prune_catalog import active, prune
ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://www.autobellglobal.com/api/glovis/'
PAGE_SIZE = 100
MAX_PAGES = 500  # Safety guard, not a listing target.
WORKERS = 4
DETAIL_REFRESH_SECONDS = 6*3600
def get(endpoint, **params):
    for attempt in range(2):
        try:
            with urllib.request.urlopen(BASE + endpoint + '?' + urllib.parse.urlencode(params), timeout=30) as r:
                data = json.load(r)
            if not isinstance(data, dict) or data.get('success') is False or 'data' not in data:
                raise ValueError('Unsuccessful Autobell response')
            return data['data']
        except (urllib.error.URLError, TimeoutError) as exc:
            status=getattr(exc,'code',None)
            if attempt or (status is not None and status not in (408,500,502,503,504)):
                raise
            time.sleep(3)

def korean_timestamp(value):
    if not isinstance(value, str) or not value:
        return ''
    dt=datetime.fromisoformat(value.replace('Z','+00:00'))
    return value+'+09:00' if dt.tzinfo is None else value

def photo_url(value, explicit=False):
    """Normalize actual returned image URLs, never manufacture a vehicle filename."""
    if not isinstance(value,str):
        return None
    value=value.strip()
    if value.startswith('//'):
        value='https:'+value
    if re.match(r'^/?\d+/carimg/',value,re.I):
        value=urllib.parse.urljoin('https://www.autobellglobal.com/',value)
    p=urllib.parse.urlsplit(value)
    if p.scheme!='https' or not p.hostname or not re.search(r'\.(?:jpe?g|png|webp)(?:$)',p.path,re.I):
        return None
    # Outside a declared gallery, require the provider's previously verified car-image path.
    if not explicit and not (p.hostname in ('www.autobellglobal.com','autobellglobal.com') and '/carimg/' in p.path.lower()):
        return None
    return value

def collect_urls(obj, explicit=False, depth=0):
    if depth>5:
        return []
    if isinstance(obj,str):
        url=photo_url(obj,explicit)
        return [url] if url else []
    if isinstance(obj,list):
        return list(dict.fromkeys(u for x in obj for u in collect_urls(x,explicit,depth+1)))
    if isinstance(obj,dict):
        urls=[]
        for key,value in obj.items():
            name=str(key).lower()
            if any(k in name for k in ('report','inspection','performance','condition','damage','logo','maker','banner','recommend','related','othercar','similar')):
                continue
            urls.extend(collect_urls(value,explicit,depth+1))
        return list(dict.fromkeys(urls))
    return []

def gallery(item, raw):
    # Prefer the old full gallery and aligned thumbnail arrays when present.
    for obj in (raw, item, raw.get('info') or {}):
        photos=obj.get('thumbnailResource') if isinstance(obj,dict) else None
        if isinstance(photos,dict):
            large=collect_urls(photos.get('LARGE') or [],True)
            medium=collect_urls(photos.get('MEDIUM') or [],True)
            thumbs=collect_urls(photos.get('THUMB') or [],True)
            full=large or medium or thumbs
            if full:
                medium=medium if len(medium)==len(full) else full
                thumbs=thumbs if len(thumbs)==len(full) else medium
                return {'MEDIUM':medium,'LARGE':full,'THUMB':thumbs}
    # Some responses contain a single cover image or a nested gallery instead.
    # Search only this vehicle's returned data for the verified carimg URL pattern.
    urls=list(dict.fromkeys(u for obj in (raw, raw.get('info') or {}, item) for u in collect_urls(obj)))
    # Collapse size variants of the same photograph, preferring the largest actual returned URL.
    unique={}
    for u in urls:
        p=urllib.parse.urlsplit(u)
        key=(p.netloc,re.sub(r'_(?:M|S)(?=\.[^.]+$)','',p.path,flags=re.I))
        suffix=Path(p.path).stem.upper()
        rank=0 if suffix.endswith('_S') else 1 if suffix.endswith('_M') else 2
        if key not in unique or rank>unique[key][0]:
            unique[key]=(rank,u)
    urls=[x[1] for x in unique.values()]
    if urls:
        return {'MEDIUM':urls,'LARGE':urls,'THUMB':urls}
    raise ValueError('No genuine vehicle photo URLs in returned gallery fields')

def response_shape(obj, depth=0):
    """Log structural keys/types only, not API values, credentials, VINs or URLs."""
    if depth>=3:
        return type(obj).__name__
    if isinstance(obj,dict):
        return {str(k)[:70]:response_shape(v,depth+1) for k,v in list(obj.items())[:100]
                if re.fullmatch(r'[A-Za-z_][A-Za-z_0-9.-]{0,69}',str(k))}
    if isinstance(obj,list):
        return {'count':len(obj),'first_type':response_shape(obj[0],depth+1) if obj else None}
    return type(obj).__name__

def gallery_self_test():
    u='https://www.autobellglobal.com/1100/carimg/2610/test/test.jpg'
    other='https://www.autobellglobal.com/report/test.jpg'
    assert gallery({}, {'thumbnailResource':{'LARGE':[u]}})['LARGE']==[u]
    assert gallery({'coverImage':'/1100/carimg/2610/test/test.jpg'}, {})['LARGE']==[u]
    assert gallery({}, {'info':{'photo':{'url':u}}})['LARGE']==[u]
    try:
        gallery({'performanceImage':other}, {})
    except ValueError:
        pass
    else:
        raise AssertionError('Non-vehicle photo accepted')
    print('Autobell photo parser self-test passed',flush=True)

def build_record(item,raw):
    now=datetime.now(timezone.utc).isoformat()
    info=raw['info']; photos=gallery(item,raw); key=item['carKey']
    assert raw['carKey']==key
    assert len(photos['MEDIUM'])>=1 and len(photos['LARGE'])==len(photos['MEDIUM'])
    assert item.get('auctionBidEndDate')
    bid=item.get('currentBidPrice')
    try:
        bid=float(bid) if bid is not None and not isinstance(bid,bool) else None
        bid=bid if bid is not None and 0<bid<float('inf') else None
    except (ValueError,TypeError):
        bid=None
    summary=dict(id='AUTOBELL-'+key, provider='autobell', source='Autobell Smart Auction', sample=True,
        make=info['makerName'],model=info.get('modelDetailName') or info.get('modelName'),trim=info.get('gradeName') or '',
        year=info['year'],mileage=info['mileage'],fuel=info['fuelTypeName'],transmission=info['gearBoxName'],
        drive={'FWD':'2WD','RWD':'2WD'}.get(info.get('moveFormName'),info.get('moveFormName') or 'N:A'),
        currentBidKRW=bid,start=None,priceBasis='currentBidPrice',currency='KRW',
        close=korean_timestamp(item['auctionBidEndDate']),opens=korean_timestamp(item.get('auctionBidStartDate')),
        auctionStart=korean_timestamp(item.get('auctionStartDate')),images=photos['MEDIUM'][:4],
        inspected=bool(raw.get('performanceResult') or raw.get('inspectionInfo') or raw.get('enInspectionInfo')),bidStatus='open' if item['auctStatus']=='PROCEEDING_AUCTION' else 'closed',
        sourceUrl=f"https://www.autobellglobal.com/auction/procarinfo/{key}/{item['roundId']}/{item['round']}",
        capturedAt=now, roundId=str(item['roundId']), galleryPhotoCount=len(photos['LARGE']))
    performance=raw.get('performanceResult')
    performance=performance if isinstance(performance,list) else []
    inspection=[{'part':' · '.join(str(v) for v in [r.get('chkCdRoodDescription'),r.get('chkCdSubDescription'),r.get('chkCdChildDescription')] if v),
                 'result':r.get('funcChkBtnDescription') or 'Not specified'} for r in performance if isinstance(r,dict)]
    translated=raw.get('enInspectionInfo')
    if not inspection and isinstance(translated,dict):
        inspection=[{'part':str(k),'result':str(v)} for k,v in translated.items() if isinstance(v,str) and v.strip()]
    overview={'Mileage':str(info['mileage'])+' km','Fuel':info['fuelTypeName'],'Transmission':info['gearBoxName'],
        'Drive':info.get('moveFormName'),'Engine':str(info.get('displacement'))+' cc','Seats':info.get('seatCount'),
        'Color':info.get('colorName'),'VIN':info.get('vin'),'Steering':info.get('steeringPositionName'),
        'Evaluation grade':(raw.get('paAppraisalInfo') or {}).get('evalPoin'),
        'Condition grade':(raw.get('paAppraisalInfo') or {}).get('evalPoin2')}
    options=[]
    for name in ['engineOptionData','exteriorOptionData','interiorOptionData','safetyOptionData','multimediaOptionData','etcOptionData']:
        for v in raw.get(name) or []:
            if not isinstance(v,dict): continue
            options.append(' · '.join(str(v[k]) for k in ['code2EngName','code3EngName'] if v.get(k)))
    detail=dict(id=summary['id'],overview=overview,images=photos['LARGE'],thumbnails=photos.get('THUMB') or photos['MEDIUM'],
        inspection=inspection,options=list(dict.fromkeys(options)),conditionReport=raw.get('performanceImage') if isinstance(raw.get('performanceImage'),str) else None,
        mechanicComment=raw.get('performanceResultMemo'))
    return summary,detail

def price_value(value):
    try:
        n=float(value) if value is not None and not isinstance(value,bool) else None
        return n if n is not None and 0<n<float('inf') else None
    except (TypeError,ValueError):
        return None

def list_all():
    rows=[]; seen=set()
    for page in range(1,MAX_PAGES+1):
        batch=get('buyerAuctionCar/proAuctionCarFilterList',page=page,size=PAGE_SIZE,countryCode='US',isExcludeClosed='false')
        if not isinstance(batch,list):
            raise ValueError('Invalid Autobell catalogue page')
        if not batch:
            print('Autobell pagination finished:',len(rows),'unique records',flush=True)
            return rows
        new=0
        for item in batch:
            if not isinstance(item,dict) or not re.fullmatch(r'[A-Za-z0-9_-]+',str(item.get('carKey',''))):
                raise ValueError('Invalid vehicle identity in listing page')
            key=(item['carKey'],str(item.get('roundId','')))
            if key not in seen:
                seen.add(key); rows.append(item); new+=1
        if not new:
            raise ValueError('Autobell pagination repeated a page; refusing to publish a truncated catalogue')
        print('Autobell page',page,'received',len(batch),'new',new,flush=True)
    raise ValueError('Autobell pagination safety limit reached; previous snapshot retained')

def load_previous():
    old={}
    p=ROOT/'data/autobell-summary.json'
    if p.exists():
        for c in json.loads(p.read_text()):
            try:
                f=ROOT/'data/autobell'/Path(c['detailUrl']).name
                d=json.loads(f.read_text())
                if d['id']==c['id'] and d.get('images'):
                    old[c['id']]=(c,d)
            except (OSError,ValueError,KeyError,TypeError):
                continue
    return old

def same_round(item,previous):
    return previous and previous[0].get('sourceUrl')==f"https://www.autobellglobal.com/auction/procarinfo/{item['carKey']}/{item['roundId']}/{item['round']}"

def refreshed_cached(item,previous):
    c,d=previous
    c=dict(c,currentBidKRW=price_value(item.get('currentBidPrice')),close=korean_timestamp(item['auctionBidEndDate']),
           opens=korean_timestamp(item.get('auctionBidStartDate')),bidStatus='open',roundId=str(item['roundId']),
           galleryPhotoCount=len(d['images']))
    return c,d

def detail_request(item,mode):
    params={'carKey':item['carKey'],'roundId':item['roundId']}
    if mode is not None:
        params['historyPopup']=mode
    raw=get('buyerAuctionCar/proInfo',**params)
    if not isinstance(raw,dict) or raw.get('carKey')!=item['carKey']:
        raise ValueError('Vehicle detail mismatch')
    info=raw.get('info')
    if not isinstance(info,dict):
        raise ValueError('Missing vehicle specifications')
    # This is the separate gallery request observed in Autobell's public browser.
    public_id=info.get('publicAuctionId')
    round_id=item['roundId']
    if not re.fullmatch(r'[0-9]+',str(public_id)) or not re.fullmatch(r'[0-9]+',str(round_id)):
        raise ValueError('Missing public auction gallery identity')
    if item['carKey']=='GA247815' and str(round_id)=='23242070' and str(public_id)!='37483':
        raise ValueError('Example gallery identity differs from browser-observed ID')
    photos=get(f'file/proAuction/round/{round_id}/car/{public_id}')
    if not isinstance(photos,dict):
        raise ValueError('Invalid public gallery response')
    raw=dict(raw,thumbnailResource=photos)
    # EVAL is a separate evaluation image, not a vehicle photo.
    evaluation=collect_urls(photos.get('EVAL') or [],True)
    if evaluation and not raw.get('performanceImage'):
        raw['performanceImage']=evaluation[0]
    if len(gallery(item,raw)['LARGE'])<2:
        raise ValueError('Public full gallery returned fewer than two photos')
    return raw

def probe_detail(item):
    best_mode='false'; best_count=-1
    for mode in ('false',None,'true'):
        try:
            raw=detail_request(item,mode)
            try: count=len(gallery(item,raw)['LARGE'])
            except ValueError: count=0
            print('Autobell detail probe',item['carKey'],'historyPopup',mode,'photos',count,
                  'structure',json.dumps(response_shape(raw)),flush=True)
            if count>best_count:
                best_count=count; best_mode=mode
        except (urllib.error.URLError,TimeoutError,ValueError,KeyError,TypeError) as exc:
            print('Autobell detail probe',item['carKey'],mode,type(exc).__name__,flush=True)
    return best_mode,best_count

def publish(records):
    summaries=[]; outputs={}
    for summary,detail in records:
        payload=json.dumps(detail,ensure_ascii=False,separators=(',',':'),allow_nan=False)
        key=summary['id'].removeprefix('AUTOBELL-')
        filename=key+'-'+hashlib.sha256(payload.encode()).hexdigest()[:12]+'.json'
        summary=dict(summary,detailUrl='/auction/data/autobell/'+filename)
        outputs[ROOT/'data/autobell'/filename]=payload; summaries.append(summary)
    if len({c['id'] for c in summaries})!=len(summaries):
        raise ValueError('Duplicate Autobell IDs')
    for path,payload in outputs.items():
        path.parent.mkdir(parents=True,exist_ok=True)
        if not path.exists(): path.write_text(payload,encoding='utf-8')
    target=ROOT/'data/autobell-summary.json'
    tmp=target.with_suffix('.tmp')
    tmp.write_text(json.dumps(summaries,ensure_ascii=False,separators=(',',':'),allow_nan=False),encoding='utf-8')
    tmp.replace(target)
    print('Published',len(summaries),'Autobell vehicles;',sum(len(d['images']) for _,d in records),'photos;',
          sum(len(d['images'])>1 for _,d in records),'multi-photo galleries',flush=True)

def main():
    gallery_self_test()
    now=datetime.now(timezone.utc)
    rows=list_all()
    selected={}
    for item in rows:
        close=korean_timestamp(item.get('auctionBidEndDate'))
        if not active({'close':close,'bidStatus':'open' if item.get('auctStatus')=='PROCEEDING_AUCTION' else 'closed'},now):
            continue
        if not item.get('roundId') or not item.get('round'):
            raise ValueError('Active listing missing auction round')
        key=item['carKey']
        if key in selected:
            if close<=korean_timestamp(selected[key].get('auctionBidEndDate')): continue
        selected[key]=item
    entries=list(selected.values())
    print('Autobell source rows:',len(rows),'active unique vehicles:',len(entries),flush=True)
    if not entries:
        raise ValueError('No active Autobell records from public list; previous snapshot retained')
    example=next((x for x in entries if x['carKey']=='GA247815' and str(x['roundId'])=='23242070'),None)
    probe=example or entries[0]
    # Match the public page's proInfo request, then load its separate file gallery.
    preferred='true'
    try:
        test_raw=detail_request(probe,preferred)
        probe_count=len(gallery(probe,test_raw)['LARGE'])
        print('Autobell verified separate gallery:',probe['carKey'],'photos:',probe_count,flush=True)
    except (urllib.error.URLError,TimeoutError,ValueError,KeyError,TypeError) as exc:
        print('Autobell gallery probe failed:',probe['carKey'],type(exc).__name__,str(exc) if isinstance(exc,ValueError) else '',flush=True)
        raise
    old=load_previous()
    def convert(item):
        previous=old.get('AUTOBELL-'+item['carKey'])
        matching=same_round(item,previous)
        if matching:
            try:
                age=(now-datetime.fromisoformat(previous[0]['capturedAt'])).total_seconds()
                if 0<=age<DETAIL_REFRESH_SECONDS and len(previous[1]['images'])>1:
                    return refreshed_cached(item,previous), 'cached'
            except (TypeError,ValueError,KeyError):
                pass
        try:
            raw=detail_request(item,preferred)
            photos=gallery(item,raw)
            if matching and len(previous[1]['images'])>len(photos['LARGE']):
                return refreshed_cached(item,previous),'cached'
            return build_record(item,raw),'fresh'
        except (urllib.error.URLError,TimeoutError,ValueError,KeyError,TypeError,AttributeError,AssertionError) as exc:
            print('Autobell detail unavailable:',item['carKey'],type(exc).__name__,str(exc) if isinstance(exc,ValueError) else '',flush=True)
            return (refreshed_cached(item,previous),'retained') if matching else (None,'missing')
    records=[]; counts={'fresh':0,'cached':0,'retained':0,'missing':0}
    with concurrent.futures.ThreadPoolExecutor(max_workers=WORKERS) as pool:
        for n,(record,status) in enumerate(pool.map(convert,entries),1):
            counts[status]+=1
            if record: records.append(record)
            if n%100==0: print('Autobell processed',n,'/',len(entries),counts,flush=True)
    print('Autobell detail results:',counts,flush=True)
    print('Autobell multi-photo records:',sum(len(d['images'])>1 for _,d in records),flush=True)
    if not records:
        raise ValueError('No usable Autobell details; previous snapshot retained')
    # A catastrophic detail outage must not overwrite a substantially larger valid snapshot.
    valid_old=sum(same_round(item,old.get('AUTOBELL-'+item['carKey'])) is True for item in entries)
    if counts['missing']>len(entries)*0.20:
        raise ValueError('Widespread detail failures; previous snapshot retained')
    publish(records)
    if counts['missing']:
        print('::warning::Autobell catalogue partial: '+str(counts['missing'])+' active vehicles without usable details',flush=True)

if __name__=='__main__':main()
