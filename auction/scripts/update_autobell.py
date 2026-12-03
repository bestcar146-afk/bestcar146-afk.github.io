"""Import five public Autobell Auction Pro samples; no bidding endpoints are used."""
import json, urllib.request, urllib.parse, urllib.error, hashlib, time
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

def gallery(item, raw):
    # Use only URLs explicitly returned by the provider, never guessed filenames.
    for obj in (raw, item):
        photos=obj.get('thumbnailResource')
        if not isinstance(photos,dict):
            continue
        medium=photos.get('MEDIUM') or []
        large=photos.get('LARGE') or []
        thumbs=photos.get('THUMB') or []
        def valid(seq):
            return isinstance(seq,list) and len(seq)>=4 and all(isinstance(u,str) and u.startswith('https://') for u in seq)
        if valid(large):
            medium=medium if valid(medium) and len(medium)==len(large) else large
            thumbs=thumbs if valid(thumbs) and len(thumbs)==len(large) else medium
            return {'MEDIUM':medium,'LARGE':large,'THUMB':thumbs}
        if valid(medium):
            return {'MEDIUM':medium,'LARGE':medium,'THUMB':medium}
    raise ValueError('Missing or incomplete thumbnailResource gallery')
def publish(entries, details):
    if len(entries)!=len(details):raise ValueError('Incomplete Autobell details')
    summaries=[]; outputs={}; now=datetime.now(timezone.utc).isoformat()
    for item, raw in zip(entries, details):
        info=raw['info']; photos=gallery(item,raw); key=item['carKey']
        assert raw['carKey']==key
        assert len(photos['MEDIUM'])>=4 and len(photos['LARGE'])==len(photos['MEDIUM'])
        assert item.get('auctionBidEndDate')
        bid=item.get('currentBidPrice'); bid=bid if isinstance(bid,(int,float)) and bid>0 else None
        summary=dict(id='AUTOBELL-'+key, provider='autobell', source='Autobell Smart Auction', sample=True,
            make=info['makerName'],model=info['modelDetailName'] or info['modelName'],trim=info.get('gradeName') or '',
            year=info['year'],mileage=info['mileage'],fuel=info['fuelTypeName'],transmission=info['gearBoxName'],
            drive={'FWD':'2WD','RWD':'2WD'}.get(info.get('moveFormName'),info.get('moveFormName') or 'N:A'),
            currentBidKRW=bid,start=None,priceBasis='currentBidPrice',currency='KRW',
            close=korean_timestamp(item['auctionBidEndDate']),opens=korean_timestamp(item.get('auctionBidStartDate')),
            auctionStart=korean_timestamp(item.get('auctionStartDate')),images=photos['MEDIUM'][:4],
            inspected=bool(raw.get('performanceResult')),bidStatus='open' if item['auctStatus']=='PROCEEDING_AUCTION' else 'closed',
            sourceUrl=f"https://www.autobellglobal.com/auction/procarinfo/{key}/{item['roundId']}/{item['round']}",
            capturedAt=now)
        inspection=[{'part':' · '.join(str(v) for v in [r.get('chkCdRoodDescription'),r.get('chkCdSubDescription'),r.get('chkCdChildDescription')] if v),
                     'result':r.get('funcChkBtnDescription') or 'Not specified'} for r in raw.get('performanceResult') or []]
        overview={'Mileage':str(info['mileage'])+' km','Fuel':info['fuelTypeName'],'Transmission':info['gearBoxName'],
            'Drive':info.get('moveFormName'),'Engine':str(info.get('displacement'))+' cc','Seats':info.get('seatCount'),
            'Color':info.get('colorName'),'VIN':info.get('vin'),'Steering':info.get('steeringPositionName'),
            'Evaluation grade':(raw.get('paAppraisalInfo') or {}).get('evalPoin'),
            'Condition grade':(raw.get('paAppraisalInfo') or {}).get('evalPoin2')}
        options=[]
        for name in ['engineOptionData','exteriorOptionData','interiorOptionData','safetyOptionData','multimediaOptionData','etcOptionData']:
            for v in raw.get(name) or []:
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
    now=datetime.now(timezone.utc)
    entries=[]; details=[]; seen=set(); failures=0; active_candidates=0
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
                gallery(item,raw)
                if not item.get('round') or not item.get('roundId'):
                    raise ValueError('Missing auction round')
                entries.append(item); details.append(raw)
                print('Autobell accepted:',key,flush=True)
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
