"""Publish a bounded, public vehicle selection. Credentials stay in Actions."""
import json, os, re, sys, urllib.request, urllib.error
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode, urlparse
from concurrent.futures import ThreadPoolExecutor, as_completed

def photo_url(value, source):
    if isinstance(value, dict):
        value = value.get('location') or value.get('path') or value.get('url') or value.get('src') or ''
    if not isinstance(value, str): return ''
    value=value.strip().replace('\\/','/')
    if not value: return ''
    if value.startswith('//'): value='https:'+value
    if value.startswith('http://'): value='https://'+value[7:]
    if source == 'encar':
        if value.startswith('/carpicture'): value='https://ci.encar.com'+value
        elif value.startswith('carpicture/'): value='https://ci.encar.com/'+value
    if source == 'kbc':
        if value.startswith('/IMG/'): value='https://img.kbchachacha.com'+value
        elif value.startswith('IMG/'): value='https://img.kbchachacha.com/'+value
    if not value.startswith('https://'): return ''
    low=value.lower()
    if source == 'kbc':
        if 'img.kbchachacha.com/' in low: return value
        return value if re.search(r'\.(?:jpe?g|png|webp)(?:\?|$)',low) else ''
    if source == 'encar':
        # Encar gallery URLs must point to an actual image file. Some payloads also
        # contain incomplete filename templates such as ".../43066295_", which
        # render as broken thumbnails if accepted.
        return value if re.search(r'\.(?:jpe?g|png|webp)(?:\?|$)',low) else ''
    return value if re.search(r'\.(?:jpe?g|png|webp)(?:\?|$)',low) else ''

def extract_photos(obj, source):
    found=[]
    def walk(value, key=''):
        if isinstance(value, dict):
            for k,v in value.items():
                walk(v,str(k).lower())
        elif isinstance(value, (list,tuple)):
            for v in value: walk(v,key)
        elif isinstance(value, str):
            likely_key=any(x in key for x in ('photo','image','img','picture','thumb','path','url','src'))
            likely_url=('encar.com' in value.lower() or 'kbchachacha.com' in value.lower() or
                        re.search(r'\.(?:jpe?g|png|webp)(?:\?|$)',value.lower()))
            if likely_key or likely_url:
                u=photo_url(value,source)
                if u and u not in found: found.append(u)
    walk(obj)
    return found

def normalize(row):
    source = row.get('Source')
    ident = str(row.get('Id', ''))
    if source not in ('encar', 'kbc'): return None
    if not re.fullmatch(r'\d+' if source == 'encar' else r'kbc:\d+', ident): return None
    price = row.get('Price')
    if not isinstance(price, (float, int)) or isinstance(price,bool) or price <= 0 or price in (1111,9999): return None
    if row.get('IsDuplicate'): return None
    year = int(str(row.get('Year', '0'))[:4])
    if not 1950 <= year <= datetime.now().year+2: return None
    if not row.get('Manufacturer') or not row.get('Model'): return None
    badge=' '.join(str(row.get(k) or '') for k in ('Badge','BadgeDetail')).strip()
    fuel=str(row.get('FuelType') or '').strip()
    # Public export inventory is diesel-only.
    if 'diesel' not in fuel.lower() and 'diesel' not in badge.lower(): return None
    photos = list(dict.fromkeys(filter(None, (photo_url(p,source) for p in row.get('Photos', [])))))
    for u in extract_photos(row,source):
        if u not in photos: photos.append(u)
    url = row.get('Url', '') if source == 'kbc' else 'https://fem.encar.com/cars/detail/'+ident
    if not url.startswith('https://'): url = ''
    return {'id':ident, 'source':'Encar' if source=='encar' else 'KB ChaChaCha',
            'manufacturer':row['Manufacturer'], 'model':row['Model'],
            'badge':badge,
            'year':year,'mileage_km':row.get('Mileage'), 'price_krw':round(price*10000),
            'fuel_type':fuel or 'Diesel', 'transmission':row.get('Transmission') or '—',
            'color':row.get('Color') or '—','location':row.get('OfficeCityState') or '—',
            'photos':photos,'listing_url':url}


PUBLIC_TARGET=320

# Historical demand + price profile derived directly from BEST CAR STAR sold/shipped Excel data (2024-Sep 2026).
# The sold file is itself price-filtered, so these price levels represent accepted bargain/acquisition levels,
# not the Korean market average. Priority families keep larger allocations; every other Excel-proven model targets 5 cheapest qualifying live cars.
DEMAND_PROFILE = {
    'Kia New Sorento R': (16, 4702500, 6165000),
    'Kia All New Sorento': (16, 5965000, 7899040),
    'Kia Sorento R': (10, 2565000, 3588750),
    'Hyundai Santa Fe DM': (10, 4132500, 5715000),
    'Kia Sportage R': (9, 3215000, 4465000),
    'Hyundai Grand Starex': (7, 3461250, 4665000),
    'Kia All New Carnival': (7, 4315000, 6052500),
    'Audi Q5': (5, 6373750, 9199488),
    'Hyundai All New Tucson': (5, 6302500, 7699285),
    'Hyundai Maxcruz': (5, 6452500, 8275750),
    'Hyundai Mighty': (4, 6000000, 6900000),
    'Ssangyong Rexton W': (4, 1865000, 2677500),
    'VW Tiguan': (4, 4616250, 5565000),
    'Chevrolet Malibu': (4, 1777500, 2152500),
    'Kia Bongo': (3, 2765000, 4100000),
    'Renault Samsung QM3': (3, 1715000, 2015000),
    'Audi Q7': (3, 4427500, 5273750),
    'Hyundai i30': (3, 2736250, 3590000),
    'Chevrolet Captiva': (3, 1803750, 2602500),
    'Kia Morning': (3, 1325100, 2115000),
    'BMW X3': (3, 2640000, 3390000),
    'Mini Countryman All4': (3, 3390000, 5115000),
    'Jeep Wrangler Rubicon': (3, 13438630, 14340000),
    'BMW X6': (3, 7000000, 7591290),
    'Kia Sportage': (3, 5715000, 6915000),
    'Chevrolet Cruze': (2, 1500000, 2130000),
    'Chevrolet Orlando': (2, 1290000, 1540000),
    'Kia Mohave': (2, 3215000, 3690000),
    'Kia Soul': (2, 1502500, 3146250),
    'Kia Pride': (2, 1900000, 2185000),
    'Hyundai Tucson': (2, 3015000, 3200000),
    'Hyundai Starex': (2, 2552500, 4000000),
    'Chevrolet Spark': (2, 1015000, 1215000),
    'Hyundai Terracan': (2, 2925000, 4450000),
    'Mini Countryman': (2, 1990000, 2490000),
    'BMW X5': (2, 2740000, 4290000),
    'KGM Korando Turismo': (2, 1615000, 2252500),
    'Hyundai Accent': (2, 1627500, 1902500),
    'Hyundai Santa Fe': (2, 4940000, 5690000),
    'Jeep Wrangler': (1, 17500000, 17500000),
    'VW Touareg': (1, 9518750, 10156250),
    'VW Golf': (1, 3752500, 4315000),
    'Porsche Cayenne': (1, 11275000, 13650000),
    'Hyundai Galloper': (1, 4425000, 4700000),
    'Ssangyong Korando': (1, 1952500, 2277500),
}

RISING_PRICE_MODELS={'Audi Q5','Audi Q7','Chevrolet Cruze','Kia Sportage','Hyundai Starex'}
STABLE_PRICE_MODELS={'Hyundai Mighty','Kia Pride'}
LIMITED_HISTORY_MODELS={'Renault Samsung QM3','Chevrolet Orlando','Hyundai Accent','Hyundai All New Tucson',
                        'Jeep Wrangler Rubicon','Kia All New Carnival','Kia Mohave','Kia Soul'}

def price_stretch_multiplier(key):
    if key in RISING_PRICE_MODELS: return 1.30
    if key in STABLE_PRICE_MODELS or key in LIMITED_HISTORY_MODELS: return 1.25
    return 1.20

DEMAND_2026 = {
    'Kia New Sorento R': 49,
    'Kia All New Sorento': 48,
    'Kia Sorento R': 31,
    'Hyundai Santa Fe DM': 27,
    'Kia Sportage R': 23,
    'Hyundai Grand Starex': 18,
    'Kia All New Carnival': 17,
    'Audi Q5': 14,
    'Hyundai All New Tucson': 13,
    'Hyundai Maxcruz': 12,
    'Hyundai Mighty': 11,
    'Ssangyong Rexton W': 10,
    'VW Tiguan': 10,
    'Chevrolet Malibu': 10,
    'Kia Bongo': 9,
    'Renault Samsung QM3': 8,
    'Audi Q7': 8,
    'Hyundai i30': 8,
    'Chevrolet Captiva': 8,
    'Mini Countryman All4': 8,
    'Kia Morning': 7,
    'BMW X3': 7,
    'Kia Pride': 6,
    'KGM Korando Turismo': 6,
    'Jeep Wrangler Rubicon': 5,
    'Hyundai Tucson': 5,
    'Chevrolet Cruze': 5,
    'BMW X6': 5,
    'BMW X5': 4,
    'Hyundai Accent': 4,
    'Hyundai Starex': 4,
    'Kia Sportage': 4,
    'Chevrolet Spark': 4,
    'Hyundai Terracan': 4,
    'Chevrolet Orlando': 3,
    'Kia Mohave': 3,
    'Kia Soul': 3,
    'Mini Countryman': 3,
    'VW Golf': 3,
    'Porsche Cayenne': 3,
    'Ssangyong Korando': 2,
    'VW Touareg': 2,
    'Hyundai Santa Fe': 2,
    'Hyundai Galloper': 2,
    'Jeep Wrangler': 1,
}

YEAR_BANDS = {
    'Kia New Sorento R': (2013, 2014),
    'Kia All New Sorento': (2015, 2017),
    'Kia Sorento R': (2010, 2012),
    'Hyundai Santa Fe DM': (2013, 2015),
    'Kia Sportage R': (2011, 2014),
    'Hyundai Grand Starex': (2010, 2016),
    'Kia All New Carnival': (2015, 2018),
    'Audi Q5': (2011, 2016),
    'Hyundai All New Tucson': (2016, 2018),
    'Hyundai Maxcruz': (2014, 2016),
    'Hyundai Mighty': (2005, 2015),
    'Ssangyong Rexton W': (2013, 2017),
    'VW Tiguan': (2012, 2016),
    'Chevrolet Malibu': (2012, 2016),
    'Kia Bongo': (2007, 2017),
    'Renault Samsung QM3': (2014, 2016),
    'Audi Q7': (2008, 2016),
    'Hyundai i30': (2011, 2015),
    'Chevrolet Captiva': (2011, 2016),
    'Kia Morning': (2009, 2015),
    'BMW X3': (2010, 2015),
    'Mini Countryman All4': (2011, 2017),
    'Jeep Wrangler Rubicon': (2011, 2015),
    'BMW X6': (2009, 2015),
    'Kia Sportage': (2012, 2017),
    'Chevrolet Cruze': (2011, 2015),
    'Chevrolet Orlando': (2012, 2015),
    'Kia Mohave': (2009, 2016),
    'Kia Soul': (2010, 2015),
    'Kia Pride': (2006, 2013),
    'Hyundai Tucson': (2009, 2014),
    'Hyundai Starex': (2006, 2013),
    'Chevrolet Spark': (2011, 2016),
    'Hyundai Terracan': (2001, 2007),
    'Mini Countryman': (2011, 2016),
    'BMW X5': (2008, 2014),
    'KGM Korando Turismo': (2013, 2018),
    'Hyundai Accent': (2011, 2016),
    'Hyundai Santa Fe': (2010, 2017),
    'Jeep Wrangler': (2010, 2015),
    'VW Touareg': (2010, 2015),
    'VW Golf': (2010, 2016),
    'Porsche Cayenne': (2010, 2015),
    'Hyundai Galloper': (1992, 2003),
    'Ssangyong Korando': (2011, 2017),
}

TARGET_SEARCHES = [
    ('new sorento r',100,2),('all new sorento',100,2),('sorento r',100,2),
    ('santa fe dm',80,2),('sportage r',80,2),('grand starex',70,2),
    ('all new carnival',70,2),('q5',60,2),('all new tucson',70,2),('maxcruz',60,2),
    ('mighty',40,1),('rexton w',40,1),('tiguan',40,1),('malibu',40,1),
    ('bongo',40,1),('qm3',40,1),('q7',40,1),('i30',35,1),('captiva',35,1),
    ('morning',35,1),('x3',35,1),('countryman',40,1),('wrangler',40,1),
    ('x6',35,1),('sportage',40,1),('cruze',35,1),('orlando',30,1),
    ('mohave',30,1),('soul',30,1),('pride',30,1),('tucson',40,1),
    ('starex',40,1),('spark',30,1),('terracan',30,1),('x5',35,1),
    ('korando turismo',30,1),('accent',30,1),('golf',25,1),('touareg',25,1),
    ('cayenne',25,1),('galloper',20,1)
]

def demand_key(car):
    text=(' '.join(str(car.get(k) or '') for k in ('manufacturer','model','badge'))).lower()
    text=text.replace('_',' ').replace('-',' ')
    text=re.sub(r'\bsorentor\b','sorento r',text)
    text=re.sub(r'\bsportager\b','sportage r',text)
    text=re.sub(r'\brextonw\b','rexton w',text)
    text=re.sub(r'\bsantafe\b','santa fe',text)
    text=re.sub(r'\bnewmorning\b','new morning',text)
    text=re.sub(r'\s+',' ',text).strip()
    rules=[
        ('Kia All New Sorento', ('all new sorento',)),
        ('Kia New Sorento R', ('new sorento r',)),
        ('Kia Sorento R', ('sorento r',)),
        ('Hyundai Santa Fe DM', ('santa fe dm','santafe dm')),
        ('Kia Sportage R', ('sportage r',)),
        ('Hyundai Grand Starex', ('grand starex',)),
        ('Renault Samsung QM3', ('qm3',)),
        ('Audi Q5', ('audi','q5')),
        ('Hyundai Maxcruz', ('maxcruz',)),
        ('Hyundai Mighty', ('mighty',)),
        ('VW Tiguan', ('tiguan',)),
        ('Audi Q7', ('audi','q7')),
        ('Chevrolet Captiva', ('captiva',)),
        ('Chevrolet Malibu', ('malibu',)),
        ('Hyundai i30', ('i30',)),
        ('BMW X3', ('bmw','x3')),
        ('BMW X6', ('bmw','x6')),
        ('BMW X5', ('bmw','x5')),
        ('Chevrolet Cruze', ('cruze',)),
        ('Chevrolet Orlando', ('orlando',)),
        ('Hyundai Accent', ('accent',)),
        ('Hyundai Terracan', ('terracan',)),
        ('Hyundai All New Tucson', ('all new tucson',)),
        ('Jeep Wrangler Rubicon', ('wrangler','rubicon')),
        ('Kia All New Carnival', ('all new carnival',)),
        ('Kia Bongo', ('bongo',)),
        ('Kia Mohave', ('mohave',)),
        ('Kia Morning', ('morning',)),
        ('Chevrolet Spark', ('spark',)),
        ('Kia Morning', ('picanto',)),
        ('Kia Pride', ('pride',)),
        ('Kia Soul', ('kia','soul')),
        ('Mini Countryman All4', ('countryman','all4')),
        ('KGM Korando Turismo', ('korando','turismo')),
        ('KGM Korando Turismo', ('grand','turismo')),
        ('Porsche Cayenne', ('cayenne',)),
        ('VW Touareg', ('touareg',)),
        ('VW Golf', ('golf',)),
        ('Hyundai Galloper', ('galloper',)),
        ('Hyundai Galloper', ('galoper',)),
        ('Jeep Wrangler', ('wrangler',)),
        ('Ssangyong Rexton W', ('rexton w',)),
        ('Ssangyong Korando', ('korando',)),
        ('Mini Countryman', ('countryman',)),
        ('Hyundai Starex', ('starex',)),
        ('Hyundai Tucson', ('tucson',)),
        ('Kia Sportage', ('sportage',)),
        ('Hyundai Santa Fe', ('santa fe',)),
        ('Hyundai Santa Fe', ('santafe',)),
    ]
    for key,tokens in rules:
        if all(token in text for token in tokens):
            return key
    return None

PRIORITY_MODELS = {
    'Kia New Sorento R','Kia All New Sorento','Kia Sorento R','Hyundai Santa Fe DM',
    'Kia Sportage R','Hyundai Grand Starex','Kia All New Carnival','Audi Q5',
    'Hyundai All New Tucson','Hyundai Maxcruz'
}
NON_PRIORITY_TARGET=5

SUV_FAMILIES={
    'Kia New Sorento R','Kia All New Sorento','Kia Sorento R','Hyundai Santa Fe DM',
    'Kia Sportage R','Audi Q5','Hyundai All New Tucson','Hyundai Maxcruz',
    'Ssangyong Rexton W','VW Tiguan','Audi Q7','Chevrolet Captiva','BMW X3',
    'Mini Countryman All4','Jeep Wrangler Rubicon','BMW X6','Kia Sportage',
    'Kia Mohave','Hyundai Tucson','Hyundai Terracan','Mini Countryman','BMW X5',
    'Hyundai Santa Fe','Jeep Wrangler','VW Touareg','Porsche Cayenne','Ssangyong Korando'
}

def suv_drive_rank(car,key):
    if key not in SUV_FAMILIES:
        return 1
    text=(' '.join(str(car.get(k) or '') for k in ('model','badge'))).lower()
    text=text.replace('_',' ').replace('-',' ')
    # Only use drivetrain evidence that is explicitly present in the live listing text.
    if any(token in text for token in ('4wd','awd','all4','quattro','xdrive','4motion')):
        return 0
    if any(token in text for token in ('2wd','fwd','rwd')):
        return 2
    return 1

def select_public(cars):
    grouped={key:[] for key in DEMAND_PROFILE}
    rejected_expensive=0
    for car in cars:
        key=demand_key(car)
        car['_demand_key']=key
        if key not in DEMAND_PROFILE:
            continue
        year=int(car.get('year') or 0)
        band=YEAR_BANDS.get(key)
        profile=DEMAND_PROFILE[key]
        price=car.get('price_krw') or 0
        if not band or not (band[0] <= year <= band[1]):
            continue
        reference_upper=profile[2]
        hard_ceiling=reference_upper*price_stretch_multiplier(key)
        if price <= hard_ceiling:
            grouped[key].append(car)
        else:
            rejected_expensive += 1

    def rank_for(key,car):
        priority_price=DEMAND_PROFILE[key][1]
        reference_upper=DEMAND_PROFILE[key][2]
        price=car.get('price_krw') or 0
        mileage=car.get('mileage_km')
        mileage=mileage if isinstance(mileage,(int,float)) else 9999999

        # Non-priority historical models: the business rule is simply the
        # 5 cheapest qualifying diesel cars across Encar + KB ChaChaCha.
        if key not in PRIORITY_MODELS:
            return (price,-int(car.get('year') or 0),mileage)

        # Priority SUV rule:
        # good price + 4WD -> good price + unknown -> good price + 2WD
        # -> expensive 4WD -> expensive unknown -> expensive 2WD.
        good_price=0 if price <= reference_upper else 1
        bargain=0 if price <= priority_price else 1
        return (good_price,suv_drive_rank(car,key),bargain,price,-int(car.get('year') or 0),mileage)

    for key,group in grouped.items():
        group.sort(key=lambda car: rank_for(key,car))

    selected=[]; used=set(); selected_per_key={key:0 for key in DEMAND_PROFILE}

    # 1) Priority models retain their larger historical-demand allocations.
    priority_keys=sorted(PRIORITY_MODELS,key=lambda k:(-DEMAND_2026.get(k,0),list(DEMAND_PROFILE).index(k)))
    for key in priority_keys:
        target=DEMAND_PROFILE[key][0]
        for car in grouped.get(key,[])[:target]:
            if car['id'] in used: continue
            selected.append(car); used.add(car['id']); selected_per_key[key]+=1

    # 2) Every other model that appears in the Excel purchase history gets
    # up to five cheapest qualifying live cars.
    non_priority_keys=[k for k in DEMAND_PROFILE if k not in PRIORITY_MODELS]
    non_priority_keys.sort(key=lambda k:(-DEMAND_2026.get(k,0),list(DEMAND_PROFILE).index(k)))
    for key in non_priority_keys:
        for car in grouped.get(key,[])[:NON_PRIORITY_TARGET]:
            if car['id'] in used: continue
            selected.append(car); used.add(car['id']); selected_per_key[key]+=1

    # 3) If room remains, add more qualifying priority cars only.
    # Non-priority families stay capped at five so the page remains varied.
    extras=[]
    for key in priority_keys:
        for car in grouped.get(key,[]):
            if car['id'] not in used:
                extras.append((key,car))
    extras.sort(key=lambda kc:(-DEMAND_2026.get(kc[0],0),)+rank_for(kc[0],kc[1]))
    for key,car in extras:
        if len(selected)>=PUBLIC_TARGET: break
        if selected_per_key[key] >= DEMAND_PROFILE[key][0] + 6: continue
        selected.append(car); used.add(car['id']); selected_per_key[key]+=1

    print('Price stretch limits rejected',rejected_expensive,'Excel-family candidates',flush=True)
    print('Selected model families:',sum(1 for k,v in selected_per_key.items() if v),flush=True)
    print('Non-priority families with 5 cars:',sum(1 for k in non_priority_keys if selected_per_key[k]>=5),flush=True)
    for car in selected:
        key=car.get('_demand_key') or demand_key(car)
        car['preference_2026']=DEMAND_2026.get(key,0)
        car.pop('_demand_key',None)
    return selected[:PUBLIC_TARGET]

def scalar(v):
    return v if isinstance(v,(str,int,float,bool)) else None

def select_fields(obj, fields):
    if not isinstance(obj,dict): return None
    return {k:scalar(obj.get(k)) for k in fields}

def encar_page_photos(ident):
    """Extract every Encar CDN gallery image embedded in the public vehicle page."""
    url='https://fem.encar.com/cars/detail/'+str(ident)
    req=urllib.request.Request(
        url,
        headers={
            'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36',
            'Accept-Language':'ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7'
        }
    )
    try:
        with urllib.request.urlopen(req,timeout=45) as r:
            html=r.read().decode('utf-8','ignore')
    except (urllib.error.URLError,TimeoutError):
        return []

    # Normalize common JSON/HTML escaping before looking for Encar CDN images.
    html=html.replace('\\/','/').replace('\\u002F','/').replace('&amp;','&')
    found=[]
    patterns=[
        r'https?://ci\.encar\.com/[^"\'<>\\\s]+?\.(?:jpe?g|png|webp)(?:\?[^"\'<>\\\s]*)?',
        r'(?<!:)//ci\.encar\.com/[^"\'<>\\\s]+?\.(?:jpe?g|png|webp)(?:\?[^"\'<>\\\s]*)?',
        r'["\'](/carpicture[^"\']+?\.(?:jpe?g|png|webp)(?:\?[^"\']*)?)["\']'
    ]
    for pattern in patterns:
        for match in re.findall(pattern,html,re.I):
            raw=match if isinstance(match,str) else match[0]
            u=photo_url(raw,'encar')
            if u and u not in found:
                found.append(u)

    # Keep the dealer's gallery order when numbered filenames are present.
    def order_key(u):
        m=re.search(r'_(\d{3,4})\.(?:jpe?g|png|webp)',u,re.I)
        return (0,int(m.group(1))) if m else (1,u)
    found.sort(key=order_key)
    return found


def enrich(cars,key):
    now=datetime.now(timezone.utc)
    try:
        old={x['id']:x for x in json.loads(Path('inventory.json').read_text())['results']}
    except (OSError,ValueError,KeyError):
        old={}

    needed=[]
    for car in cars:
        prior=old.get(car['id'],{})
        try:
            prior_details=prior['details']
            fresh=(now-datetime.fromisoformat(prior_details['checked_at'])).total_seconds()<86400
            # Encar cars must have been refreshed with the full single-vehicle endpoint,
            # otherwise old cached records may contain only the small catalog preview set.
            if car['source']=='Encar' and prior_details.get('photo_complete') is not True:
                fresh=False
        except (KeyError,ValueError,TypeError):
            fresh=False
        if fresh:
            car['details']=prior_details
            # Keep all cached detail photos on the public car record too.
            merged=[]
            for u in (car.get('photos') or []) + (prior_details.get('photos') or []):
                if u and u not in merged:
                    merged.append(u)
            car['photos']=merged
        else:
            needed.append(car)

    def bulk(kind,ids):
        if not ids:
            return {}
        req=urllib.request.Request(
            'https://api.encarapi.com/api/'+kind+'/bulk?lang=en',
            data=json.dumps({'ids':ids}).encode(),
            headers={
                'x-api-key':key,
                'Content-Type':'application/json',
                'Accept':'application/json'
            }
        )
        try:
            with urllib.request.urlopen(req,timeout=180) as r:
                data=json.load(r)
            results=data.get('results')
            if not isinstance(results,dict):
                raise ValueError('Unexpected bulk response')
            print(kind,'details received',len(results),flush=True)
            return results
        except (urllib.error.URLError,TimeoutError,ValueError):
            print(kind,'details unavailable; fields remain explicitly unknown',flush=True)
            return {}

    def full_vehicle(ident):
        # EncarAPI documents HTTP 404 here as "listing not found (sold or removed)".
        url='https://api.encarapi.com/api/vehicle/'+str(ident)+'?lang=en'
        req=urllib.request.Request(
            url,
            headers={'x-api-key':key,'Accept':'application/json'}
        )
        try:
            with urllib.request.urlopen(req,timeout=90) as r:
                data=json.load(r)
            return data if isinstance(data,dict) else None
        except urllib.error.HTTPError as e:
            if e.code == 404:
                print('Encar listing sold/removed:',ident,flush=True)
                return {'_listing_not_found': True}
            print('Full vehicle detail unavailable:',ident,'HTTP',e.code,flush=True)
            return None
        except (urllib.error.URLError,TimeoutError,ValueError):
            print('Full vehicle detail temporarily unavailable:',ident,flush=True)
            return None

    # KB detail can continue through the bulk endpoint.
    kb_ids=[c['id'] for c in needed if c['source']!='Encar']
    vehicles=bulk('vehicle',kb_ids)

    # Encar gets the full documented per-vehicle payload so all gallery photos are retained.
    encar_needed=[c for c in needed if c['source']=='Encar']
    if encar_needed:
        with ThreadPoolExecutor(max_workers=8) as pool:
            futures={pool.submit(full_vehicle,car['id']):car['id'] for car in encar_needed}
            for future in as_completed(futures):
                ident=futures[future]
                try:
                    detail=future.result()
                except Exception:
                    detail=None
                if detail is not None:
                    vehicles[ident]=detail
    print('Full Encar vehicle details received',sum(1 for c in encar_needed if c['id'] in vehicles),
          'of',len(encar_needed),flush=True)

    eids=[c['id'] for c in needed if c['source']=='Encar']
    inspections=bulk('inspection',eids)
    records=bulk('record',eids)

    for car in needed:
        ident=car['id']
        v=vehicles.get(ident)
        if isinstance(v,dict) and v.get('_listing_not_found'):
            car['_unavailable']=True
            continue
        if not isinstance(v,dict):
            continue

        spec=v.get('spec') or {}
        cat=v.get('category') or {}
        hist=v.get('History') or {}
        raw_source='encar' if car['source']=='Encar' else 'kbc'

        d={
            'checked_at':now.isoformat(),
            'photo_complete':False,
            'spec':{},
            'photos':[]
        }
        mapping={
            'transmission':spec.get('transmissionName') or v.get('Transmission'),
            'engine_cc':spec.get('displacement') or hist.get('displacementCc'),
            'color':spec.get('colorName') or v.get('Color'),
            'seats':spec.get('seatCount') or v.get('SeatCount'),
            'power_ps':spec.get('powerPs'),
            'body':spec.get('bodyName'),
            'drive':spec.get('drivetrain') or spec.get('driveType'),
            'registration':cat.get('yearMonth')
        }
        d['spec']={k:scalar(val) for k,val in mapping.items()}

        if not d['spec']['drive']:
            match=re.search(r'\b(2WD|4WD|AWD|FWD|RWD)\b',car.get('badge',''),re.I)
            if match:
                d['spec']['drive']=match.group().upper()
                d['drive_basis']='listing badge'

        # Preserve every valid photo URL returned anywhere in the full vehicle payload.
        for p in v.get('photos',v.get('Photos',[])) or []:
            u=photo_url(p,raw_source)
            if u and u not in d['photos']:
                d['photos'].append(u)
        for u in extract_photos(v,raw_source):
            if u not in d['photos']:
                d['photos'].append(u)

        # If the API detail still exposes only the small catalog preview gallery,
        # read the public Encar detail page and merge every embedded Encar CDN image.
        if car['source']=='Encar' and len(d['photos']) <= 5:
            page_photos=encar_page_photos(ident)
            if page_photos:
                print('Encar page gallery',ident,'photos',len(page_photos),flush=True)
                for u in page_photos:
                    if u not in d['photos']:
                        d['photos'].append(u)

        # Merge catalog preview photos + full detail/page photos into the public record.
        # Run every URL through photo_url again so malformed template URLs are removed.
        merged=[]
        for raw in (car.get('photos') or []) + d['photos']:
            u=photo_url(raw,raw_source)
            if u and u not in merged:
                merged.append(u)
        car['photos']=merged
        d['photos']=merged
        if car['source']=='Encar':
            d['photo_complete']=len(merged) > 5

        d['inspection']=None
        ins=inspections.get(ident)
        if isinstance(ins,dict) and isinstance(ins.get('master'),dict):
            master=ins['master']
            d['inspection']=select_fields(master,['accdient','simpleRepair','registrationDate'])

        d['insurance']=select_fields(
            records.get(ident),
            ['accidentCnt','myAccidentCnt','otherAccidentCnt','myAccidentCost',
             'otherAccidentCost','ownerChangeCnt','totalLossCnt','floodTotalLossCnt',
             'floodPartLossCnt','robberCnt','regDate']
        )
        d['kb_history']=select_fields(
            hist,
            ['totalLoss','floodDamage','commercialUse','ownershipChanges']
        ) if hist else None
        car['details']=d

    print('Vehicles with cached detail:',sum('details' in c for c in cars),flush=True)
    if encar_needed:
        counts=[
            len((c.get('details') or {}).get('photos') or [])
            for c in cars if c['source']=='Encar' and c.get('details')
        ]
        if counts:
            print('Encar photo galleries: min',min(counts),'max',max(counts),
                  'average',round(sum(counts)/len(counts),1),flush=True)


# Direct-purchase additions from the latest-edited 2026 Global compte workbook
# (read 2026-12-05; only model names and inferred model years, no private transactions).
# Preserve the existing inventory selection. Add the cheapest two unique eligible
# listings for each exact purchased model/model-year across both marketplaces.
PURCHASED_2026 = [
    ("Audi A6", "a6", "audi", "(?:new )?a6", [2012,2014]),
    ("Audi Q3", "q3", "audi", "q3", [2015]),
    ("Audi Q5", "q5", "audi", "q5", [2011,2012,2014,2015,2020]),
    ("Audi Q7", "q7", "audi", "q7", [2010,2011,2012,2014,2015]),
    ("Audi SQ5", "sq5", "audi", "sq5", [2014]),
    ("Audi TTS", "tts", "audi", "(?:tt s|tts)", [2019]),
    ("BMW 1 Series", "1 series", "bmw", "1 series|1series", [2014,2015]),
    ("BMW 3 Series E90", "3 series", "bmw", "3 series.*e90|3 series|3series.*e90", [2010,2011]),
    ("BMW X1", "x1", "bmw", "x1", [2013]),
    ("BMW X3", "x3", "bmw", "x3", [2011,2012,2013,2014]),
    ("BMW X4", "x4", "bmw", "x4", [2015]),
    ("BMW X5", "x5", "bmw", "x5", [2010,2011,2012]),
    ("BMW X6", "x6", "bmw", "x6", [2011,2012,2013,2016]),
    ("Chevrolet Captiva", "captiva", "chevrolet", "(?:new )?captiva", [2012,2013,2014,2015]),
    ("Chevrolet Cruze", "cruze", "chevrolet", "(?:new |all new )?cruze", [2011,2012,2013,2014]),
    ("Chevrolet Malibu", "malibu", "chevrolet", "(?:the |all |new )*malibu", [2014,2015]),
    ("Chevrolet Orlando", "orlando", "chevrolet", "orlando", [2013,2014,2016]),
    ("Chevrolet Spark", "spark", "chevrolet", "(?:the |all |new )*spark", [2010,2011,2012,2015]),
    ("Citroen C4", "c4", "citroen", "c4", [2015,2018]),
    ("Citroen DS4", "ds4", "citroen|ds", "ds ?4", [2012]),
    ("Daewoo Tractor", "tractor", "daewoo", "(?:.* )?tractor", [2014]),
    ("Daewoo Truck", "daewoo", "daewoo", "(?:.* )?truck", [2010]),
    ("Ford Ranger", "ranger", "ford", "ranger", [2021]),
    ("Hyundai Accent", "accent", "hyundai", "(?:new )?accent", [2011,2012,2015]),
    ("Hyundai All New Tucson", "all new tucson", "hyundai", "all new tucson", [2016,2017,2018]),
    ("Hyundai Avante", "avante", "hyundai", "(?:the |all |new )*avante", [2014]),
    ("Hyundai Galloper", "galloper", "hyundai", "galloper", [1999,2000,2002]),
    ("Hyundai Grand Starex", "grand starex", "hyundai", "grand starex", [2009,2010,2011,2012,2013,2014,2015,2016]),
    ("Hyundai i30", "i30", "hyundai", "(?:the |all |new )*i30", [2012,2014]),
    ("Hyundai i40", "i40", "hyundai", "(?:the |new )*i40", [2012]),
    ("Hyundai Maxcruz", "maxcruz", "hyundai", "max ?cruz", [2014,2015,2016,2017]),
    ("Hyundai Mighty", "mighty", "hyundai", "(?:e )?mighty", [2005,2007,2008,2011,2012,2013,2014]),
    ("Hyundai Porter II", "porter", "hyundai", "(?:new )?porter", [2011,2012,2014]),
    ("Hyundai Santa Fe DM", "santa fe dm", "hyundai", "santa ?fe dm", [2013,2014,2015,2016]),
    ("Hyundai Starex", "starex", "hyundai", "starex(?:$| (?!grand))", [2005,2010]),
    ("Hyundai Terracan", "terracan", "hyundai", "terracan", [2001,2002,2003,2004,2005,2006,2007]),
    ("Hyundai Tucson ix", "tucson", "hyundai", "(?:new )?tucson(?: ix)?$", [2010,2011,2012,2013,2014]),
    ("Hyundai Veloster", "veloster", "hyundai", "(?:the |new )*veloster", [2012]),
    ("Jeep Wrangler", "wrangler", "jeep", "wrangler", [2011,2012,2014,2015]),
    ("Kia All New Carnival", "all new carnival", "kia", "all new carnival", [2015,2016,2017,2018,2019]),
    ("Kia All New Sorento", "all new sorento", "kia", "all new sorento", [2015,2016,2017]),
    ("Kia Bongo III", "bongo", "kia", "(?:new )?bongo", [2010,2011,2012,2014,2016]),
    ("Kia Carnival", "carnival", "kia", "(?:the |all |grand |new )*carnival", [2023]),
    ("Kia Mohave", "mohave", "kia", "(?:the |new )*mohave", [2012,2013,2015]),
    ("Kia Morning", "morning", "kia", "(?:the |all |new )*morning|picanto", [2009,2010,2012,2013]),
    ("Kia New Sorento R", "new sorento r", "kia", "new sorento ?r", [2011,2013,2014]),
    ("Kia Pride", "pride", "kia", "(?:the |all |new )*pride", [2006,2007,2008,2010,2011]),
    ("Kia Sorento R", "sorento r", "kia", "sorento ?r", [2010,2011,2012]),
    ("Kia Soul", "soul", "kia", "(?:the |all |new )*soul", [2010,2012,2013,2014]),
    ("Kia Sportage 4 Gen", "sportage", "kia", "(?:the suv |the |new )?sportage (?:4(?:th)?(?: gen(?:eration)?)?|ql)|(?:the suv |the |new )?sportage$", [2016,2017,2018]),
    ("Kia Sportage R", "sportage r", "kia", "(?:new )?sportage ?r", [2011,2012,2013,2014,2015,2016]),
    ("Kia The New Carnival", "new carnival", "kia", "(?:the|grand) new carnival", [2019]),
    ("Land Rover Range Rover Sport", "range rover sport", "landrover|rangerover", "(?:all new |new )?range rover sport", [2017]),
    ("Mercedes-Benz B-Class", "b class", "mercedesbenz", "b class|b200", [2012]),
    ("Mercedes-Benz GLA", "gla", "mercedesbenz", "gla", [2015,2016]),
    ("Mercedes-Benz GLC", "glc", "mercedesbenz", "glc", [2017]),
    ("Mercedes-Benz GLE", "gle", "mercedesbenz", "gle", [2016]),
    ("Mercedes-Benz GLK", "glk", "mercedesbenz", "glk", [2010]),
    ("Mini Countryman", "countryman", "mini", "(?:.* )?countryman", [2012,2013,2014,2015,2016]),
    ("Peugeot 3008", "3008", "peugeot", "(?:new )?3008", [2014]),
    ("Peugeot 308", "308", "peugeot", "(?:new )?308", [2012]),
    ("Porsche Cayenne", "cayenne", "porsche", "(?:new )?cayenne", [2012,2013,2014]),
    ("Renault Samsung QM3", "qm3", "renaultsamsung", "qm3", [2014,2015]),
    ("Renault Samsung QM5", "qm5", "renaultsamsung", "(?:new )?qm5", [2011,2013]),
    ("SsangYong Korando", "korando", "ssangyong", "(?:new )?korando(?: c)?$", [2012,2013]),
    ("SsangYong Korando Sports", "korando sports", "ssangyong", "korando sports?", [2013,2014,2016]),
    ("SsangYong Korando Turismo", "korando turismo", "ssangyong", "(?:korando|grand) turismo", [2014,2015,2016]),
    ("SsangYong Rexton", "rexton", "ssangyong", "(?:new )?rexton$", [2013]),
    ("SsangYong Rexton W", "rexton w", "ssangyong", "rexton ?w", [2013,2014,2015,2017]),
    ("Toyota RAV4", "rav4", "toyota", "rav ?4", [2019]),
    ("Volkswagen CC", "cc", "volkswagen", "(?:new |passat )?cc", [2011]),
    ("Volkswagen Golf", "golf", "volkswagen", "(?:new )?golf", [2011,2012,2013,2014]),
    ("Volkswagen Jetta", "jetta", "volkswagen", "(?:new )?jetta", [2012]),
    ("Volkswagen Scirocco", "scirocco", "volkswagen", "(?:new )?scirocco", [2012,2013]),
    ("Volkswagen Tiguan", "tiguan", "volkswagen", "(?:new |all new )?tiguan", [2012,2013,2014,2015,2016]),
    ("Volkswagen Touareg", "touareg", "volkswagen", "(?:new |all new )?touareg", [2014,2016]),
]

def purchase_make(value):
    import unicodedata
    value=unicodedata.normalize('NFKD',str(value or '')).encode('ascii','ignore').decode().lower()
    value=re.sub(r'[^a-z0-9]','',value)
    if value.startswith('chevrolet'): return 'chevrolet'
    if value in ('kgmobilityssangyong','kgmobility','kgm','ssangyong'): return 'ssangyong'
    if value in ('renaultkoreasamsung','renaultsamsung','renaultkorea','renault','samsung'): return 'renaultsamsung'
    if value in ('mercedesbenz','mercedes','benz'): return 'mercedesbenz'
    if value in ('tataDaewoo'.lower(),'daewoo'): return 'daewoo'
    return value

def purchase_model(value):
    import unicodedata
    value=unicodedata.normalize('NFKD',str(value or '')).encode('ascii','ignore').decode().lower()
    value=re.sub(r'[^a-z0-9]+',' ',value).strip()
    return value

def purchase_match(car, make_pattern, model_pattern, year):
    if car.get('year') != year: return False
    if not re.fullmatch(make_pattern,purchase_make(car.get('manufacturer'))): return False
    model=purchase_model(car.get('model'))
    # Strip generation chassis codes only when the original model pattern can
    # still match; don't turn different named generations into the same model.
    return bool(re.match(r'^(?:'+model_pattern+r')(?:\b|$)',model))

def purchase_price_rank(car):
    mileage=car.get('mileage_km')
    return (car['price_krw'],mileage if isinstance(mileage,(int,float)) else 999999999,str(car['id']))

def search_purchased_2026(key, existing_candidates):
    # Exact-year queries prevent the cheapest cars of another model year from
    # crowding out the requested year. Reuse only fresh candidates on error.
    from time import sleep
    jobs=[(name,term,make,model,year) for name,term,make,model,years in PURCHASED_2026 for year in years]
    def search(job):
        name,term,make,model,year=job
        matches={}
        for car in existing_candidates:
            if not car.get('catalog_stale') and purchase_match(car,make,model,year):
                matches[car['id']]=car
        failed=False
        for page in range(1,5):
            params={'source':'encar,kbc','lang':'en','sort':'price_asc','fuel':'diesel',
                    'has_photos':'true','exclude_duplicates':'true','exclude_prices':'1111,9999',
                    'model_search':term,'min_year':year,'max_year':year,'limit':40,'page':page}
            req=urllib.request.Request('https://api.encarapi.com/api/catalog?'+urlencode(params),
                headers={'x-api-key':key,'Accept':'application/json'})
            data=None
            for attempt in range(2):
                try:
                    with urllib.request.urlopen(req,timeout=35) as resp: data=json.load(resp)
                    if not isinstance(data,dict) or not isinstance(data.get('SearchResults'),list):
                        raise ValueError('Invalid catalog response')
                    break
                except (urllib.error.URLError,TimeoutError,ValueError) as exc:
                    if getattr(exc,'code',None) in (401,403,429): break
                    if attempt==0: sleep(2)
            if not isinstance(data,dict) or not isinstance(data.get('SearchResults'),list):
                failed=True
                break
            rows=data['SearchResults']
            page_matches=[]
            for row in rows:
                try: car=normalize(row)
                except (TypeError,ValueError): continue
                if car and purchase_match(car,make,model,year) and car.get('photos'):
                    car['catalog_checked_at']=datetime.now(timezone.utc).isoformat()
                    car['catalog_stale']=False
                    matches[car['id']]=car
                    page_matches.append(car)
            # The API sorts price ascending, so two matching cars from its pages
            # are sufficient. Existing fresh candidates are compared as well.
            if len(page_matches)>=2 or (len(matches)>=2 and page>1) or len(rows)<40: break
        best=sorted(matches.values(),key=purchase_price_rank)[:2]
        return name,year,best,failed

    added={}
    fulfilled=0
    failed_jobs=0
    missing=[]
    # Bounded concurrency protects the provider and avoids a serial 209-query run.
    with ThreadPoolExecutor(max_workers=6) as pool:
        for name,year,best,failed in pool.map(search,jobs):
            failed_jobs+=int(failed)
            fulfilled+=int(len(best)==2)
            if len(best)<2: missing.append((name,year,len(best)))
            for car in best:
                car['preference_2026']=DEMAND_2026.get(demand_key(car),0)
                added[car['id']]=car
    print('2026 purchase model/year groups:',len(jobs),'with two:',fulfilled,
          'incomplete queries:',failed_jobs,'unique cars:',len(added),flush=True)
    print('2026 purchase groups with fewer than two eligible cars:',missing,flush=True)
    return list(added.values())

def main():
    key=os.environ.get('ENCARAPI_KEY','').strip()
    if not key: raise ValueError('ENCARAPI_KEY repository secret is missing')
    candidates=[]; seen=set()
    failed_searches=[]; consecutive_failures=0; successful_searches=0
    catalog_checked_at=datetime.now(timezone.utc).isoformat()
    try:
        previous=json.loads(Path('inventory.json').read_text(encoding='utf-8'))
        if not isinstance(previous,dict): previous={}
    except (OSError,ValueError):
        previous={}
    old={str(c['id']):c for c in previous.get('results',[]) if isinstance(c,dict) and c.get('id')}
    common={'source':'encar,kbc','lang':'en','sort':'price_asc','fuel':'diesel','has_photos':'true',
            'exclude_duplicates':'true','exclude_prices':'1111,9999'}
    for search_term,limit,pages in TARGET_SEARCHES:
        search_failed=False
        for page in range(1,pages+1):
            params=dict(common)
            params['model_search']=search_term
            params['limit']=limit
            params['page']=page
            req=urllib.request.Request('https://api.encarapi.com/api/catalog?'+urlencode(params),
                                      headers={'x-api-key':key,'Accept':'application/json'})
            data=None
            for attempt in range(1, 4):
                print('Catalog search:',search_term,'page',page,'attempt',attempt,flush=True)
                try:
                    with urllib.request.urlopen(req,timeout=120) as response:
                        data=json.load(response)
                    break
                except (urllib.error.URLError, TimeoutError, ValueError) as e:
                    status=getattr(e,'code',None)
                    retryable=status is None or status in (408,429,500,502,503,504)
                    print('Catalog request failed:',search_term,'page',page,
                          'HTTP '+str(status) if status else type(e).__name__,flush=True)
                    # Authentication, quota/rate limits and other non-transient HTTP
                    # failures are not isolated model failures: preserve the whole snapshot.
                    if not retryable or (status==429 and attempt==3):
                        raise
                    if attempt==3:
                        search_failed=True
                        break
                    import time
                    time.sleep(10*attempt)
            if search_failed or not isinstance(data,dict) or not isinstance(data.get('SearchResults'),list):
                search_failed=True
                print('Catalog search incomplete:',search_term,'page',page,flush=True)
                break
            rows=data['SearchResults']
            for row in rows:
                car=normalize(row)
                if car and car['id'] not in seen:
                    car['catalog_checked_at']=catalog_checked_at
                    car['catalog_stale']=False
                    seen.add(car['id']); candidates.append(car)
            if len(rows)<limit:
                break
        if search_failed:
            failed_searches.append(search_term)
            consecutive_failures+=1
            # A sustained provider outage should not burn through the entire catalog
            # or publish a mostly incomplete replacement.
            if consecutive_failures>=3:
                raise ValueError('Three consecutive catalog searches failed; previous snapshot retained')
        else:
            successful_searches+=1
            consecutive_failures=0
    print('Candidate listings collected:',len(candidates),flush=True)
    if not candidates or not successful_searches:
        raise ValueError('No valid fresh listings; previous snapshot retained')
    if len(failed_searches)*4>len(TARGET_SEARCHES):
        raise ValueError('More than a quarter of catalog searches failed; previous snapshot retained')

    # Recover prior records only for incomplete model searches. Fresh records
    # always win on ID; cached entries keep their original catalog timestamp.
    def compact(value):
        return re.sub(r'[^a-z0-9]','',str(value).lower())
    recovered_catalog=0
    for ident,prior in old.items():
        if ident in seen: continue
        family=compact(demand_key(prior) or '')
        model=compact(prior.get('model',''))
        if not any(compact(term) in family or compact(term) in model for term in failed_searches):
            continue
        if not (prior.get('photos') or (prior.get('details') or {}).get('photos')):
            continue
        cached=dict(prior)
        cached['catalog_checked_at']=prior.get('catalog_checked_at') or previous.get('updated_at')
        cached['catalog_stale']=True
        candidates.append(cached); seen.add(ident); recovered_catalog+=1
    print('Incomplete searches:',failed_searches,'Recovered catalog candidates:',recovered_catalog,flush=True)
    cars=select_public(candidates)
    if len(cars)<PUBLIC_TARGET:
        print('Demand-matched candidate pool produced',len(cars),'listings',flush=True)
    # Add, rather than replace, the existing direct-purchase catalog.
    historical=search_purchased_2026(key,candidates)
    existing_ids={car['id'] for car in cars}
    cars.extend(car for car in historical if car['id'] not in existing_ids)
    enrich(cars,key)
    publishable=[]; recovered=0; removed_no_photo=0
    for car in cars:
        if car.pop('_unavailable',False):
            print('Removed sold/unavailable listing from public inventory:',car.get('id'),flush=True)
            continue
        prior=old.get(str(car['id']),{})
        # Preserve same-vehicle cached details/photos if enrichment is temporarily
        # unavailable; explicitly removed listings have already been excluded.
        if not car.get('details') and prior.get('details'):
            car['details']=prior['details']
        raw_source='encar' if car['source']=='Encar' else 'kbc'
        merged=[]
        for raw in (car.get('photos') or []) + ((car.get('details') or {}).get('photos') or []) + (prior.get('photos') or []) + ((prior.get('details') or {}).get('photos') or []):
            u=photo_url(raw,raw_source)
            if u and u not in merged: merged.append(u)
        if merged: car['photos']=merged
        detail_photos=((car.get('details') or {}).get('photos') or [])
        if not car.get('photos') and detail_photos:
            car['photos']=detail_photos
            recovered+=1
        # A public vehicle card must have a real source photo. If the provider no longer
        # supplies any photo after a fresh detail lookup, treat it as stale/unusable and omit it.
        if not car.get('photos'):
            removed_no_photo+=1
            continue
        publishable.append(car)
    cars=publishable
    if not cars: raise ValueError('No publishable listings; previous snapshot retained')
    print('Recovered photo sets:',recovered,'Removed photo-less/stale listings:',removed_no_photo,flush=True)
    counts={s:sum(c['source']==s for c in cars) for s in ('Encar','KB ChaChaCha')}
    output={'updated_at':datetime.now(timezone.utc).isoformat(),'provider':'EnCarAPI',
            'partial_refresh':bool(failed_searches), 'failed_searches':failed_searches,
            'cached_listing_count':sum(bool(c.get('catalog_stale')) for c in cars),
            'scope':'Sales-driven selection plus two cheapest eligible listings per purchased 2026 model/year','source_counts':counts,'results':cars}
    target=Path('inventory.json'); temp=target.with_suffix('.tmp')
    temp.write_text(json.dumps(output,ensure_ascii=False,indent=2),encoding='utf-8'); temp.replace(target)
    print('Published listings:',len(cars), 'Sources:',json.dumps(counts))
if __name__=='__main__':
    try: main()
    except urllib.error.HTTPError as exc:
        print(f"API HTTP error: {exc.code}; previous snapshot retained", file=sys.stderr, flush=True)
        sys.exit(1)
    except urllib.error.URLError as exc:
        print(f"API connection error: {type(exc.reason).__name__}; previous snapshot retained", file=sys.stderr, flush=True)
        sys.exit(1)
    except TimeoutError:
        print("API request timed out; previous snapshot retained", file=sys.stderr, flush=True)
        sys.exit(1)
    except Exception as exc:
        print(f"Sync failed: {type(exc).__name__}; previous snapshot retained", file=sys.stderr, flush=True)
        if isinstance(exc, ValueError):
            print(str(exc), file=sys.stderr, flush=True)
        # Report code locations without dumping request headers or local variables.
        tb = exc.__traceback__
        while tb is not None:
            frame = tb.tb_frame
            print(f"  {Path(frame.f_code.co_filename).name}:{tb.tb_lineno} in {frame.f_code.co_name}", file=sys.stderr, flush=True)
            tb = tb.tb_next
        sys.exit(1)

