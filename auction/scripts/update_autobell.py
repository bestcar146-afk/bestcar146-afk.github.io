"""Import five public Autobell Auction Pro samples; no bidding endpoints are used."""
import json, urllib.request, urllib.parse, urllib.error, hashlib, time, re
from pathlib import Path
from datetime import datetime, timezone
from prune_catalog import active, prune
ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://www.autobellglobal.com/api/glovis/'
TARGET = 5  # Preserve the previous public preview size.
PAGE_SIZE = 5
MAX_PAGES = 10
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
    for obj in (raw, raw.get('info') or {}, item):
        urls=collect_urls(obj)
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

def publish(entries, details):
    if len(entries)!=len(details):raise ValueError('Incomplete Autobell details')
    summaries=[]; outputs={}; now=datetime.now(timezone.utc).isoformat()
    for item, raw in zip(entries, details):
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
            inspected=bool(raw.get('performanceResult')),bidStatus='open' if item['auctStatus']=='PROCEEDING_AUCTION' else 'closed',
            sourceUrl=f"https://www.autobellglobal.com/auction/procarinfo/{key}/{item['roundId']}/{item['round']}",
            capturedAt=now)
        inspection=[{'part':' · '.join(str(v) for v in [r.get('chkCdRoodDescription'),r.get('chkCdSubDescription'),r.get('chkCdChildDescription')] if v),
                     'result':r.get('funcChkBtnDescription') or 'Not specified'} for r in raw.get('performanceResult') or [] if isinstance(r,dict)]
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
            inspection=inspection,options=list(dict.fromkeys(options)),conditionReport=raw.get('performanceImage'),
            mechanicComment=raw.get('performanceResultMemo'))
        payload=json.dumps(detail,ensure_ascii=False,separators=(',',':'))
        filename=key+'-'+hashlib.sha256(payload.encode()).hexdigest()[:12]+'.json'
        summary['detailUrl']='/auction/data/autobell/'+filename
        outputs[ROOT/'data/autobell'/filename]=payload;summaries.append(summary)
    assert len(summaries)<=TARGET and len({c['id'] for c in summaries})==len(summaries)
    for path,payload in outputs.items():path.parent.mkdir(parents=True,exist_ok=True);path.write_text(payload)
    (ROOT/'data/autobell-summary.json').write_text(json.dumps(summaries,ensure_ascii=False,separators=(',',':')))
    prune()
    print('Published',len(summaries),'Autobell samples;',sum(len(gallery(item,raw)['LARGE']) for item,raw in zip(entries,details)),'photos')
def main():
    gallery_self_test()
    now=datetime.now(timezone.utc)
    entries=[]; details=[]; seen=set(); failures=0; active_candidates=0; shape_logs=0
    for page in range(1,MAX_PAGES+1):
        if len(entries)>=TARGET:
            break
        try:
            rows=get('buyerAuctionCar/proAuctionCarFilterList',page=page,size=PAGE_SIZE,countryCode='en',isExcludeClosed='true')
        except (urllib.error.URLError,TimeoutError,ValueError):
            if not entries:
                raise
            print('Autobell catalogue request interrupted at page',page,flush=True)
            break
        if not isinstance(rows,list):
            raise ValueError('Invalid Autobell catalogue response')
        if not rows:
            break
        new_ids=0
        for item in rows:
            if not isinstance(item,dict) or not item.get('carKey'):
                continue
            key=item['carKey']
            if key in seen:
                continue
            seen.add(key); new_ids+=1
            try:
                close=korean_timestamp(item.get('auctionBidEndDate'))
                if not active({'close':close,'bidStatus':'open' if item.get('auctStatus')=='PROCEEDING_AUCTION' else 'closed'},now):
                    continue
                active_candidates+=1
                raw=get('buyerAuctionCar/info',carKey=key,roundId=item['roundId'],historyPopup='true')
                if not isinstance(raw,dict) or raw.get('carKey')!=key:
                    raise ValueError('Vehicle detail mismatch')
                info=raw.get('info')
                if not isinstance(info,dict) or any(info.get(k) is None for k in ('makerName','year','mileage','fuelTypeName','gearBoxName')) or not (info.get('modelDetailName') or info.get('modelName')):
                    raise ValueError('Incomplete vehicle specifications')
                try:
                    photos=gallery(item,raw)
                except ValueError:
                    if shape_logs<2:
                        print('Autobell list response structure:',json.dumps(response_shape(item)),flush=True)
                        print('Autobell detail response structure:',json.dumps(response_shape(raw)),flush=True)
                        shape_logs+=1
                    raise
                if not item.get('round') or not item.get('roundId'):
                    raise ValueError('Missing auction round')
                entries.append(item); details.append(raw)
                print('Autobell accepted:',key,'gallery images:',len(photos['LARGE']),flush=True)
                if len(entries)>=TARGET:
                    break
            except (urllib.error.URLError,TimeoutError,ValueError,KeyError,TypeError) as exc:
                failures+=1
                print('Autobell skipped:',key,type(exc).__name__,str(exc) if isinstance(exc,ValueError) else '',flush=True)
        if len(rows)<PAGE_SIZE or new_ids==0:
            break
    print('Autobell active candidates:',active_candidates,'accepted:',len(entries),'failed details:',failures,flush=True)
    if not entries and failures:
        raise ValueError('No usable Autobell details; previous snapshot retained')
    publish(entries,details)

if __name__=='__main__':main()
