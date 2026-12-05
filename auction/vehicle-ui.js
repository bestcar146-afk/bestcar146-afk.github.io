/* Display-only helpers. Never derive a plate, VIN or auction start from a lot ID or deadline. */
(()=>{
 const U=window.BCSUI,{t,fr,esc,has,numeric,kst,icon}=U;
 const normalized=s=>String(s??'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const lookup=(c,...names)=>{
  const wanted=names.map(normalized);
  for(const key of wanted)for(const source of [c,c?.overview,c?.vehicle_snapshot])for(const [k,v] of Object.entries(source||{}))
    if(key===normalized(k)&&has(v))return v;
  return null;
 };
 function registration(c){
  // These are registration-specific fields, not internal IDs/dates. Accept
  // only an explicitly supplied Korean registration number.
  const s=lookup(c,'registration_number','registrationNumber','registration_plate','plateNumber','plate_no','car_reg_no','carRegNumber','license_plate','registration');
  if(!s||typeof s!=='string')return 'N:A';
  const v=s.trim().replace(/\s+/g,' ');
  return /^(?:[가-힣]{2,4}\s*)?\d{2,3}\s*[가-힣]\s*\d{4}$/.test(v)?v:'N:A';
 }
 const vin=c=>{const v=lookup(c,'vin','chassis_number','chassisNo','vehicle_identification_number');return has(v)?String(v):'N:A'};
 const auctionDate=c=>lookup(c,'auctionStart','auction_starts_at','auctionStartDate','auction_start_at','auction_date');
 const deadline=c=>lookup(c,'bidding_closes_at','close','biddingDeadline');
 const modelNames={
  '그랜저':'Grandeur','그랜저 HG':'Grandeur','그랜저 IG':'Grandeur','그랜저 GN7':'Grandeur','싼타페':'Santa Fe','쏘나타':'Sonata','아반떼':'Avante','모닝':'Morning','스타렉스':'Starex','그랜드 스타렉스':'Grand Starex','스타리아':'Staria','스파크':'Spark','쏘렌토':'Sorento','카니발':'Carnival','투싼':'Tucson','스포티지':'Sportage','제네시스':'Genesis','코란도':'Korando','레이':'Ray','포터':'Porter','봉고':'Bongo','프라이드':'Pride','티볼리':'Tivoli','말리부':'Malibu','K5':'K5','K3':'K3','K7':'K7','K8':'K8','K9':'K9','모하비':'Mohave','쏘울':'Soul','카렌스':'Carens','맥스크루즈':'Maxcruz','코나':'Kona','니로':'Niro','트랙스':'Trax','올란도':'Orlando','크루즈':'Cruze','엑센트':'Accent','벨로스터':'Veloster','에쿠스':'Equus','아슬란':'Aslan','팰리세이드':'Palisade','베뉴':'Venue','스토닉':'Stonic','포르테':'Forte','렉스턴':'Rexton','액티언':'Actyon','티구안':'Tiguan','골프':'Golf','파사트':'Passat','캠리':'Camry','프리우스':'Prius','알티마':'Altima','시빅':'Civic','어코드':'Accord','쿠퍼':'Cooper','체로키':'Cherokee','컴패스':'Compass','파나메라':'Panamera','디스커버리':'Discovery','익스플로러':'Explorer','다마스':'Damas','라보':'Labo','그랜드 카니발':'Grand Carnival','그랜드 모닝':'Morning','제네시스 DH':'Genesis','G4 렉스턴':'G4 Rexton','렉스턴 스포츠':'Rexton Sports','뷰티풀 코란도':'Korando','더 뉴 스파크':'Spark','더 넥스트 스파크':'Spark','뉴 투싼 ix':'Tucson ix','투싼 ix':'Tucson ix','쏘나타 더 브릴리언트':'Sonata','쏘나타 뉴 라이즈':'Sonata','NF 쏘나타':'Sonata','YF 쏘나타':'Sonata','LF 쏘나타':'Sonata','더 뉴 그랜저':'Grandeur','더 럭셔리 그랜저':'Grandeur','그랜저 뉴 럭셔리':'Grandeur','싼타페 더 프라임':'Santa Fe','싼타페 TM':'Santa Fe','싼타페 DM':'Santa Fe','싼타페 CM':'Santa Fe','올 뉴 쏘렌토':'Sorento','쏘렌토 R':'Sorento','더 뉴 쏘렌토':'Sorento','올 뉴 투싼':'Tucson','올 뉴 카니발':'Carnival','더 뉴 카니발':'Carnival','올 뉴 모닝':'Morning','뉴모닝':'Morning','더 뉴 모닝':'Morning','올 뉴 프라이드':'Pride','올 뉴 K7':'K7','올 뉴 K3':'K3','디 올 뉴 스포티지':'Sportage','스포티지 R':'Sportage','더 뉴 스포티지 R':'Sportage','스포티지 4세대':'Sportage','더 뉴 아반떼':'Avante','더 뉴 아반떼 AD':'Avante','아반떼 MD':'Avante','아반떼 AD':'Avante','아반떼 HD':'Avante','아반떼 (CN7)':'Avante','포터2':'Porter 2','봉고III':'Bongo III','5시리즈':'5 Series','3시리즈':'3 Series','6시리즈':'6 Series','E-클래스':'E-Class','S-클래스':'S-Class','GLC-클래스':'GLC-Class','GLA-클래스':'GLA-Class','CLS-클래스':'CLS-Class','B-클래스':'B-Class','A-클래스':'A-Class','1시리즈':'1 Series','더 뉴 QM6':'QM6','SM5':'SM5','SM7':'SM7','SM3':'SM3','뉴 A6':'A6','뉴 캠리':'Camry','뉴 티구안':'Tiguan','뉴코란도':'Korando','뉴 ES300h':'ES 300h','e-에어로타운':'e-Aero Town','액티언 하이브리드':'Actyon','체로키':'Cherokee','뉴 A6 (C7)':'A6','5시리즈 (F10)':'5 Series','5시리즈 (G30)':'5 Series','3시리즈 (F30)':'3 Series','6시리즈 GT (G32)':'6 Series GT','E-클래스 W212':'E-Class','E-클래스 W213':'E-Class','E-클래스 W214':'E-Class','CLS-클래스 W218':'CLS-Class','GLA-클래스 X156':'GLA-Class','GLC-클래스 X253':'GLC-Class','GLK-클래스 X204':'GLK-Class','S-클래스 W222':'S-Class','쿠퍼 (2세대)':'Cooper','쿠퍼 (3세대)':'Cooper','쿠퍼 쿠페':'Cooper','올뉴어코드':'Accord','올 뉴 크루즈':'Cruze','뉴SM5 플래티넘':'SM5','뉴SM5(신형)':'SM5','SM5 노바':'SM5','SM7 노바':'SM7','뉴 ES300h':'ES 300h','뉴 캠리':'Camry','골프 6세대':'Golf','골프 7세대':'Golf','디스커버리 4':'Discovery 4','프리우스':'Prius','뉴코란도 C':'Korando C','더 프레스티지 K7':'K7','K7 프리미어':'K7','더 뉴 K5':'K5','더 뉴 K5 2세대':'K5','K5 2세대':'K5','K5 3세대':'K5','더 뉴 K9':'K9','더 뉴 K3':'K3','티볼리 아머':'Tivoli','티볼리 에어':'Tivoli','더 뉴 모하비':'Mohave','모하비 더 마스터':'Mohave','코나 일렉트릭':'Kona','코나 (SX2)':'Kona','니로':'Niro','5시리즈 GT (F07)':'5 Series GT','1시리즈 (E82)':'1 Series','더 뉴 300C':'300C','뉴 MKS':'MKS','뉴 MKX':'MKX','알티마':'Altima','V60 크로스컨트리':'V60 Cross Country','파사트 GT (B8)':'Passat GT','더 뉴 봉고III':'Bongo III','올 뉴 마이티':'Mighty','프라이드(신형)':'Pride','엑센트(신형)':'Accent','아반떼 (CN7)':'Avante','i30(신형)':'i30','i40 살룬':'i40 Saloon','에쿠스(신형)':'Equus','올 뉴 카렌스':'Carens','뉴카렌스':'Carens','스포티지 4세대':'Sportage','티볼리':'Tivoli','올란도':'Orlando','뉴 다마스':'Damas','뉴 라보':'Labo','올 뉴 말리부':'Malibu','어메이징 뉴 크루즈':'Cruze','더 뉴 봉고III 트럭 특장':'Bongo III','더 뉴 봉고III 트럭 CRDi 카고':'Bongo III','더 뉴 봉고III 트럭 EV 카고':'Bongo III','봉고III 트럭 특장':'Bongo III','봉고III 트럭 CRDi 카고':'Bongo III','포터2 CRDi 카고':'Porter 2','포터2 CRDi 특장':'Porter 2','더 뉴 그랜드 스타렉스':'Grand Starex','그랜드 스타렉스':'Grand Starex','더 뉴 아반떼 (CN7)':'Avante','더 뉴 쏘렌토 4세대 하이브리드':'Sorento','더 뉴 카니발 하이브리드 4세대':'Carnival','K8 하이브리드':'K8','쏘나타 DN8 하이브리드':'Sonata','NF 쏘나타 트랜스폼':'Sonata','티볼리 아머':'Tivoli','엑센트(신형)':'Accent','프리우스':'Prius',
  '코란도 스포츠':'Korando Sports','더 뉴 코란도 스포츠':'Korando Sports','액티언 하이브리드 (J120)':'Actyon','렉스턴 W':'Rexton','렉스턴 스포츠':'Rexton Sports','SM3 네오':'SM3','체로키(KL)':'Cherokee','트레일블레이저':'Trailblazer','B-클래스 W246':'B-Class','쿠퍼 (3세대) 5도어':'Cooper','디 올 뉴 스포티지':'Sportage'
 };
 const generations=/\s*\((?:F\d{2}|G\d{2}|W\d{3}|X\d{3}|C\d|MQ\d|NQ\d|KA\d|CN\d|YF|LF|DN\d|TM|DM|UM|R|JS|J\d{3}|SX\d|QL|SL|TL|AD|MD|HD|HG|IG|GN\d|SP\d|970|XV\d+)\)\s*$/i;
 function romanizeHangul(value){return Array.from(value).map(ch=>{const cp=ch.codePointAt(0)-0xAC00;if(cp<0||cp>11171)return ch;const initial=['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','k','t','p','h'][Math.floor(cp/588)],vowel=['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i'][(cp%588)/28|0],final=['','k','k','ks','n','nj','nh','t','l','lk','lm','lb','ls','lt','lp','lh','m','p','ps','t','t','ng','t','t','k','t','p','t'][cp%28];return initial+vowel+final;}).join('');}
 function localizedText(value){let s=String(value??'').trim();const phrases=[
  [/가솔린\s*\+\s*전기|하이브리드/gi,['Hybrid','Hybride']],[/가솔린|휘발유/gi,['Gasoline','Essence']],[/디젤|경유/gi,['Diesel','Diesel']],[/전기/gi,['Electric','Électrique']],[/LPG|LPI/gi,['LPG','GPL']],[/자동변속기|오토매틱/gi,['Automatic','Automatique']],[/수동변속기/gi,['Manual','Manuelle']],[/프레스티지/gi,['Prestige','Prestige']],[/노블레스/gi,['Noblesse','Noblesse']],[/익스클루시브/gi,['Exclusive','Exclusive']],[/럭셔리/gi,['Luxury','Luxe']],[/프리미엄/gi,['Premium','Premium']],[/스마트/gi,['Smart','Smart']],[/모던/gi,['Modern','Moderne']],[/트렌디/gi,['Trendy','Tendance']],[/디럭스/gi,['Deluxe','Deluxe']],[/기본형/gi,['Standard','Standard']],[/세부등급\s*없음/gi,['Trim not specified','Finition non précisée']],[/노블/gi,['Noble','Noble']],[/터보/gi,['Turbo','Turbo']],[/특장/gi,['Special body','Carrosserie spéciale']],[/카고/gi,['Cargo','Cargo']],[/승인/gi,['seater','places']],[/인승/gi,['-seater',' places']],[/장축/gi,['Long wheelbase','Empattement long']],[/초장축/gi,['Extra-long wheelbase','Empattement extra-long']],[/더블캡/gi,['Double Cab','Double cabine']],[/슈퍼캡/gi,['Super Cab','Super cabine']],[/세단/gi,['Sedan','Berline']],[/왜건/gi,['Wagon','Break']],[/밴/gi,['Van','Fourgon']],[/트럭/gi,['Truck','Camion']],[/신형/gi,['New','Nouveau']],[/올\s*뉴/gi,['All-New','Tout nouveau']],[/더\s*뉴/gi,['New','Nouveau']],[/뉴/gi,['New','Nouveau']]
 ];
  for(const [re,pair] of phrases)s=s.replace(re,fr?pair[1]:pair[0]);
  const more=[[ /최고급형/g,'Top trim','Haut de gamme' ],[/고급형/g,'High trim','Haut de gamme'],[/스페셜/g,'Special','Spéciale'],[/플러스/g,'Plus','Plus'],[/에디션/g,'Edition','Édition'],[/스타일/g,'Style','Style'],[/시그니처/g,'Signature','Signature'],[/프리미어/g,'Premier','Premier'],[/프라임/g,'Prime','Prime'],[/엘레강스/g,'Elegance','Élégance'],[/스포츠/g,'Sport','Sport'],[/리미티드/g,'Limited','Limitée'],[/해치백/g,'Hatchback','Berline à hayon'],[/웨건|왜건/g,'Wagon','Break'],[/장애인용/g,'Mobility adapted','Adapté PMR'],[/렌터카/g,'Rental','Location'],[/하이리무진/g,'High Limousine','Limousine haute'],[/리무진/g,'Limousine','Limousine'],[/프레지던트/g,'President','Président'],[/마스터/g,'Master','Master'],[/마이스터/g,'Meister','Meister']];
  for(const [re,en,french] of more)s=s.replace(re,fr?french:en);
  s=s.replace(/\bmaseuteo\b/gi,'Master').replace(/\bmaiseuteo\b/gi,'Meister');
  if(/[가-힣]/.test(s))s=s.replace(/[가-힣]+/g,romanizeHangul);
  return s.replace(/\s+/g,' ').trim()||'N:A';
 }
 function modelName(c){
  let raw=String(c.model||c.carName||c.car_name||'').trim();if(!raw)return 'N:A';
  const make=String(c.make||c.brand||'').trim();if(make){const makeTokens=make.replace(/\([^)]*\)/g,'').split(/\s+/).filter(Boolean);if(makeTokens.length){const re=new RegExp('^'+makeTokens.map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('\\s+')+'\\s+','i');raw=raw.replace(re,'').trim()||raw;}}
  let translated=modelNames[raw]||'';
  if(!translated&&/[가-힣]/.test(raw)){
   const compact=raw.replace(/[\s()[\]_-]/g,'').toLowerCase();
   const aliases=Object.keys(modelNames).sort((a,b)=>b.length-a.length);
   const alias=aliases.find(key=>compact.startsWith(key.replace(/[\s()[\]_-]/g,'').toLowerCase()));
   if(alias)translated=modelNames[alias];
   if(!translated){const stripped=raw.replace(/^(?:(?:디\s*)?올\s*뉴|더\s*뉴|뉴|신형|구형|더\s*)\s*/,'').replace(/\s*\([^)]*\)\s*$/,'').trim();const base=stripped.split(/\s+/).find(x=>/[가-힣]/.test(x));translated=modelNames[stripped]||modelNames[base]||localizedText(base||stripped);}
  }
  if(!translated){
   let cleaned=raw.replace(/^\d{4}\s+/,'').replace(/\([^)]*\)/g,' ').replace(/\b(?:the\s+)?(?:all\s*[- ]?new|new)\b/ig,' ').replace(/\bhybrid\b|\bhev\b|\belectric\b|\bev\b/ig,' ').replace(/\s+/g,' ').trim();
   cleaned=cleaned.replace(/^(?:Kia|Hyundai|Genesis|Chevrolet|Renault Korea|KG Mobility)\s+/i,'').replace(/^The\s+/i,'').trim();
   if(/^sorento\s+r$/i.test(cleaned))cleaned='Sorento';
   const tokens=cleaned.split(/\s+/).filter(Boolean);translated=tokens.map((word,i)=>/^(?:[A-Z0-9-]{1,4}|\d+(?:\.\d+)?[a-z]*)$/i.test(word)&&/[0-9]/.test(word)?word:word.charAt(0).toUpperCase()+word.slice(1).toLowerCase()).join(' ');
  }
  translated=translated.replace(/Ⅲ/g,'III').replace(/\s+/g,' ').trim();
  translated=translated.replace(/^(?:(?:The\s+)?All[- ]?New|The\s+New|New)\s+/i,'').replace(/^(?:Kia|Hyundai|Genesis|Chevrolet|Renault Korea|KG Mobility)\s+/i,'').replace(/^The\s+/i,'').trim();
  for(let i=0;i<3;i++)translated=translated.replace(/\s+(?:III|R|The Master|The Bold|Urban|Prestige|Premier|Luxury|Innovation|Cargo|Hybrid|Electric|HEV|EV|Air|ix|C|Meister)$/i,'').trim();
  translated=({'Grand Carnival':'Carnival','Grand Starex':'Starex'})[translated]||translated;
  if(/^The\s+K9$/i.test(translated))translated='K9';
  return translated||'N:A';
 }
 const makeName=value=>({'현대':'Hyundai','기아':'Kia','제네시스':'Genesis','쉐보레':'Chevrolet','한국GM':'Chevrolet','르노삼성':'Renault Korea','르노코리아':'Renault Korea','쌍용':'KG Mobility','KG모빌리티':'KG Mobility','벤츠':'Mercedes-Benz','메르세데스-벤츠':'Mercedes-Benz','BMW':'BMW','아우디':'Audi','폭스바겐':'Volkswagen','볼보':'Volvo','테슬라':'Tesla','토요타':'Toyota','렉서스':'Lexus','혼다':'Honda','랜드로버':'Land Rover','포르쉐':'Porsche','미니':'MINI','재규어':'Jaguar','포드':'Ford','링컨':'Lincoln'})[String(value||'').trim()]||localizedText(value);
 const title=c=>{const core=[c.year,makeName(c.make||c.brand),has(c.model||c.carName||c.car_name)?modelName(c):''].filter(has).join(' ');return String(core||localizedText(c.title)||'N:A');};
 const source=c=>c.auction_house||c.source||'Others';
 const assetMap={'AUC-1001':'santafe.webp','AUC-1002':'sorento.webp','AUC-1003':'palisade.webp','HD-DEMO-1001':'mini.webp'};
 const demoPhoto=c=>c.is_demo!==false&&assetMap[c.id]?'/auction/images/'+assetMap[c.id]:'';
 function safeImage(value){
  if(!has(value))return '';
  try{const u=new URL(value,location.origin);if(u.username||u.password)return '';
   if(u.origin===location.origin&&u.pathname.startsWith('/auction/images/'))return u.pathname;
   if(u.protocol==='https:')return u.href;
  }catch{}
  return '';
 }
 const previewUrl=u=>String(u).replace('https://image.kolonautointernational.com/','https://image-resize.kolonautointernational.com/');
 function mainImage(c,{allowDemo=true}={}){
  const raw=safeImage(c.photo_url||c.preview||c.images?.[0]||c.vehicle_snapshot?.photo_url);
  if(raw)return {src:previewUrl(raw),illustrative:!!c.illustrative};
  const src=allowDemo&&demoPhoto(c);return {src:src||'',illustrative:!!src};
 }
 const noImage=()=>'<span class="no-photo">'+icon('car')+'<span>'+esc(t('No photograph available'))+'</span></span>';
 function imageHTML(c,{className='',allowDemo=true,loading='lazy'}={}){
  const img=mainImage(c,{allowDemo});return '<div class="vehicle-image '+className+'">'+noImage()+(img.src?'<img loading="'+loading+'" decoding="async" src="'+esc(img.src)+'" alt="'+esc(title(c))+'">'+(img.illustrative?'<small class="illustrative">'+esc(t('Illustrative demo photo'))+'</small>':''):'')+'</div>';
 }
 function bindImages(root=document){root.querySelectorAll('.vehicle-image img,.photo img,.mainphoto img,.thumb img').forEach(img=>{
  if(img.dataset.imageBound)return;img.dataset.imageBound='1';
  const fallback=()=>{img.classList.add('image-failed');img.parentElement?.classList.add('image-error');const note=img.parentElement?.querySelector('.no-photo');if(note)note.hidden=false;};
  const good=()=>{img.classList.remove('image-failed');img.parentElement?.classList.remove('image-error');const note=img.parentElement?.querySelector('.no-photo');if(note)note.hidden=true;};
  img.addEventListener('error',fallback);img.addEventListener('load',good);if(img.complete){if(img.naturalWidth===0)fallback();else good();}
 });}
 const logo=c=>'<span class="auction-mark" data-auction="'+esc(source(c))+'">'+esc(source(c))+'</span>';
 const plate=c=>'<span class="registration-plate" title="'+esc(t('Registration Number'))+'">'+icon('car')+'<b data-raw>'+esc(registration(c))+'</b></span>';
 const starting=c=>{if(c.provider==='autobell'||c.provider==='kcarweekly'){const n=Number(c.currentBidKRW);return U.positive(c.currentBidKRW)&&typeof FX_KRW_PER_USD==='number'&&FX_KRW_PER_USD>0?n/FX_KRW_PER_USD:null;}const n=c.start??c.starting_bid_usd;return U.positive(n)?Number(n):null;};
 const price=c=>starting(c)===null?'N:A':U.usd(Math.round(starting(c)));
 const valid=v=>has(v)?String(v).trim():'N:A';
 const specValues={
  'gasoline':['Gasoline','Essence'],'petrol':['Gasoline','Essence'],'diesel':['Diesel','Diesel'],'hybrid':['Hybrid','Hybride'],'electric':['Electric','Électrique'],'lpg':['LPG','GPL'],'gas':['Gas','Gaz'],'gasolinehybrid':['Gasoline hybrid','Hybride essence'],'gasolineelectric':['Gasoline + Electric','Essence + électrique'],'combineduse':['Combined use','Utilisation mixte'],
  'automatic':['Automatic','Automatique'],'at':['Automatic (A/T)','Automatique (A/T)'],'manual':['Manual','Manuelle'],'mt':['Manual (M/T)','Manuelle (M/T)'],'cvt':['CVT','CVT'],'dct':['DCT','DCT'],'semiat':['Semi-automatic (A/T)','Semi-automatique (A/T)'],
  'sedan':['Sedan','Berline'],'wagon':['Wagon','Break'],'hatchback':['Hatchback','Berline à hayon'],'minivan':['Minivan','Monospace'],'suv':['SUV','SUV'],'coupe':['Coupe','Coupé'],'truck':['Truck','Camion'],'pickup':['Pickup','Pick-up'],'van':['Van','Fourgon'],'convertible':['Convertible','Cabriolet'],
  'white':['White','Blanc'],'black':['Black','Noir'],'silver':['Silver','Argent'],'gray':['Gray','Gris'],'grey':['Gray','Gris'],'blue':['Blue','Bleu'],'red':['Red','Rouge'],'green':['Green','Vert'],'brown':['Brown','Marron'],'beige':['Beige','Beige'],'yellow':['Yellow','Jaune'],'orange':['Orange','Orange'],'others':['Others','Autres'],'pearlwhite':['Pearl white','Blanc nacré'],
  'fwd':['FWD (front-wheel drive)','Traction avant (FWD)'],'rwd':['RWD (rear-wheel drive)','Propulsion (RWD)'],'awd':['AWD','Transmission intégrale (AWD)'],'4wd':['4WD','4 roues motrices (4WD)'],'2wd':['2WD','2 roues motrices (2WD)'],'lhd':['Left-hand drive','Volant à gauche'],'rhd':['Right-hand drive','Volant à droite']
 };
 function attribute(v,short=false){if(!has(v))return 'N:A';const pair=specValues[normalized(v)];if(!pair)return String(v);if(short&&/^(at|mt)$/.test(normalized(v)))return normalized(v)==='at'?t('Automatic','Automatique'):t('Manual','Manuelle');return pair[fr?1:0];}
 function measurement(v,unit){
  if(!has(v))return 'N:A';
  const m=String(v).trim().match(/^([\d, .]+)\s*(?:km|cc|cm3|cm³|m3|m³)?$/i);
  if(!m)return 'N:A';let raw=m[1].replace(/\s/g,'');
  if(unit==='m³'){raw=raw.replace(',','.');}else raw=raw.replaceAll(',','');
  const n=Number(raw);return Number.isFinite(n)&&n>=0?numeric(n,unit==='m³'?2:0)+' '+unit:'N:A';
 }
 const mileage=c=>measurement(lookup(c,'mileage'),'km');
 const specificationLine=c=>[mileage(c),attribute(c.fuel,true),attribute(c.transmission,true)].map(esc).join(' · ');
 function firstReg(value){if(!has(value))return 'N:A';const s=String(value);if(/^\d{4}-\d{2}-\d{2}$/.test(s))return U.localDate(s+'T00:00:00+09:00');if(/^\d{4}-\d{2}$/.test(s)){const [y,m]=s.split('-');if(Number(m)>=1&&Number(m)<=12)return new Intl.DateTimeFormat(U.locale,{timeZone:'Asia/Seoul',year:'numeric',month:'short'}).format(new Date(s+'-01T00:00:00+09:00'));}return s;}
 function dimensions(v){if(!has(v))return 'N:A';const m=String(v).trim().match(/^(\d+)\s*[*×xX]\s*(\d+)\s*[*×xX]\s*(\d+)(?:\s*mm)?$/);return m?m.slice(1).map(n=>numeric(n)).join(' × ')+' mm':String(v);}
 function specCards(c){
  const pairs=[
    ['calendar','Year','Année',lookup(c,'year')],['car','Version / Trim','Version / Finition',localizedText(lookup(c,'trim','version','grade'))],['car','Body Type','Carrosserie',attribute(lookup(c,'body_type','bodyType'))],
    ['info','Color','Couleur',attribute(lookup(c,'color'))],['calendar','First Registration','Première mise en circulation',firstReg(lookup(c,'r_year_month','firstRegistration'))],
    ['calendar','Production Year','Année de production',lookup(c,'p_year','productionYear')],['gauge','Mileage','Kilométrage',mileage(c)],
    ['tools','Engine Displacement','Cylindrée',measurement(lookup(c,'cc','engine','displacement'),'cm³')],['fuel','Fuel Type','Carburant',attribute(lookup(c,'fuel','fuelType'))],
    ['car','Number of Doors','Nombre de portes',lookup(c,'door','doors')],['users','Seating Capacity','Nombre de places',lookup(c,'seat','seats')],['gear','Transmission','Boîte de vitesses',attribute(lookup(c,'transmission'))],
    ['gear','Drive Type','Roues motrices',attribute(lookup(c,'drive'))],['car','Dimensions (L × W × H)','Dimensions (L × l × H)',dimensions(lookup(c,'dimension','dimensions'))],
    ['info','Volume (m³)','Volume (m³)',measurement(lookup(c,'m3','volume'),'m³')],['car','Shipping Port','Port de chargement',lookup(c,'port','shippingPort')],
    ['car','Registration Number','Immatriculation',registration(c)],['shield','VIN','VIN',vin(c)]
  ];
  for(const [key,label,frLabel] of [['Steering','Steering position','Position du volant'],['Evaluation grade','Evaluation grade','Note d’évaluation'],['Condition grade','Condition grade','Note d’état']]){const v=lookup(c,key);if(has(v))pairs.push(['info',label,frLabel,attribute(v)]);}
  if(!c.overview&&has(c.grade))pairs.push(['info','Condition grade','Note d’état',c.grade]);
  return '<section class="detail-section"><h3>'+icon('car')+esc(t('Vehicle Information'))+'</h3><div class="spec-grid">'+pairs.map(([sym,en,f,v])=>'<div class="spec-card">'+icon(sym)+'<div><span>'+esc(t(en,f))+'</span><b data-raw>'+esc(valid(v))+'</b></div></div>').join('')+'</div></section>';
 }
 const translations={
 'Navigation':'Système de navigation (GPS)','Navigation System (GPS)':'Système de navigation (GPS)','Navigation system':'Système de navigation',
 'Around View Monitor (360 Camera)':'Caméra panoramique (360°)','Around View Monitor (360° Camera)':'Caméra panoramique (360°)','Sunroof':'Toit ouvrant','Power Trunk (Electric Tailgate)':'Hayon électrique','Electric Tailgate':'Hayon électrique','Head-Up Display (HUD)':'Affichage tête haute (HUD)','Adaptive Cruise Control (ACC)':'Régulateur de vitesse adaptatif (ACC)','Lane Departure Warning System (LDWS)':'Alerte de franchissement de ligne (LDWS)','Rear Seat Monitor':'Écran arrière','Memory Seat':'Siège à mémoire','Smart Key':'Clé intelligente','Power Sliding Door':'Porte coulissante électrique','Head Lamp':'Phare','Halogen':'Halogène','LED':'LED','Side Mirror':'Rétroviseur extérieur','Manual':'Manuel','Automatic Folding':'Rabattement automatique','With Built-in Heating Wire':'Chauffant','With Built-in Turn Signal':'Avec clignotant intégré','Wheel Tire':'Roues et pneus','Aluminum Wheel':'Jantes alliage','Seats':'Sièges','With Built-in Heating Wire (Front)':'Sièges avant chauffants','With Built-in Heating Wire (Rear)':'Sièges arrière chauffants','Artificial Leather Seats':'Sièges en similicuir','Leather Seats':'Sièges en cuir','Steering Wheel':'Volant','Leather Steering Wheel':'Volant cuir','Speed Sensitive Steering Wheel':'Direction assistée variable','Airbag':'Airbag',"Driver's Seat":'Conducteur','Passenger Seat':'Passager','Side':'Latéral','Curtain':'Rideau','Driving Safety':'Sécurité de conduite','Vehicle Dynamic Control, Electronic Stability Control, Electronic Stability Program (VDC, ESC, ESP)':'Contrôle électronique de stabilité (VDC, ESC, ESP)','Emergency Stop System (ESS)':'Signal d’arrêt d’urgence (ESS)','Parking Assistance':'Aide au stationnement','Rear Detection Sensor':'Capteur arrière','Front Detection Sensor':'Capteur avant','Rear Camera':'Caméra de recul','Hill Start Assis (HSA)':'Aide au démarrage en côte (HSA)','Tire Pressure Monitoring System (TPMS)':'Contrôle de pression des pneus (TPMS)','Child Safety Seat Restraint (ISOFIX)':'Fixations sièges enfant (ISOFIX)','Wired / Wireless Terminal':'Connectivité','Bluetooth':'Bluetooth','AUX':'AUX','USB':'USB','Speaker':'Haut-parleur','Air Conditioner':'Climatisation','Manual Air Conditioner':'Climatisation manuelle','Automatic Air Conditioner':'Climatisation automatique','Steering Wheel Remote Control':'Commandes au volant','Cruise Control':'Régulateur de vitesse','Power Window':'Vitres électriques','Smart Cruise Control':'Régulateur de vitesse intelligent','Heated Seats':'Sièges chauffants','Ventilated Seats':'Sièges ventilés',
 'Engine':'Moteur','Cooling System':'Circuit de refroidissement','Cooling system':'Circuit de refroidissement','Operational Status':'Fonctionnement','Operating condition':'Fonctionnement','Transmission':'Boîte de vitesses','Powertrain':'Chaîne cinématique','Drive Shaft (Axle)':'Arbre de transmission (essieu)','Drive shaft':'Arbre de transmission','Clutch':'Embrayage','Steering':'Direction','Braking':'Freinage','Electrical System':'Système électrique','Electrical':'Électricité','Charging System':'Circuit de charge','Charging system':'Circuit de charge','Starting System':'Circuit de démarrage','Starting system':'Circuit de démarrage','Heating, Ventilation and Air Conditioning (HVAC)':'Chauffage, ventilation et climatisation (CVC)','HVAC':'Climatisation / chauffage','HVAC Unit (Air Conditioning & Heating)':'Climatisation et chauffage','Air conditioner / HVAC unit':'Climatisation / chauffage','Interior':'Habitacle','Interior Trim / Upholstery':'Garnitures / sellerie','Interior trim / upholstery':'Garnitures / sellerie','Seat':'Siège','Lighting System':'Éclairage','Lighting system':'Éclairage','Electrical equipment':'Équipements électriques','Headlamps / Rear Lamps':'Phares et feux arrière','Headlamp / rear lamp':'Phares et feux arrière','Daytime Running Lights (DRL)':'Feux de jour (DRL)','DRL (Daytime Running Light)':'Feux de jour (DRL)','Warning Lights':'Voyants d’alerte','Body Corrosion':'Corrosion de la carrosserie','Corrosion/Rust':'Corrosion / rouille','Structural Modification':'Modification structurelle','Illegal Modification':'Modification illégale','Window':'Vitrage','Aftermarket parts':'Pièces non d’origine','Instrument cluster':'Combiné d’instruments','Parking assist system':'Aide au stationnement',
 'Good':'Bon état','Common':'État courant','Repair Required':'Réparation nécessaire','Repair Required(R)':'Réparation nécessaire (R)','Not Present':'Non constaté','Exchange(XX)':'Remplacement (XX)','Painting(P)':'Peinture (P)','Welding/Bending(W)':'Soudure / redressement (W)','Seat Failure':'Défaut du siège','Upholstery Failure':'Défaut de sellerie','Major parts replacement required':'Remplacement de pièces majeures nécessaire','Shift shock':'À-coups de boîte de vitesses','HVAC malfunction':'Dysfonctionnement de la climatisation','Engine misfire/rough idle':'Ratés moteur / ralenti irrégulier','Part damage':'Pièce endommagée','Contamination / stain':'Salissure / tache','Not specified':'N:A','Exterior':'Carrosserie','Glass':'Vitrage','Frame':'Structure','Front Bumper':'Pare-chocs avant','Rear Bumper':'Pare-chocs arrière','Bonnet (Hood)':'Capot','Front Windshield':'Pare-brise avant','Roof':'Toit','Trunk':'Coffre','Headlamp':'Phare','Rear Lamp':'Feu arrière','Front Fender':'Aile avant','Rear Fender':'Aile arrière','Side Mirror':'Rétroviseur extérieur','Front Door':'Porte avant','Rear Door':'Porte arrière','Side Step':'Marchepied','A-Pillar':'Montant A','B-Pillar':'Montant B','Front Panel':'Panneau avant','Wheel House':'Passage de roue','Inside Panel':'Panneau intérieur','Dash Panel':'Tablier','Floor Panel':'Plancher','Side Member':'Longeron','Seat Back Panel':'Panneau de dossier','Rear Wheel House':'Passage de roue arrière','Trunk Floor Panel':'Plancher du coffre','Rear Panel':'Panneau arrière','Left':'Gauche','Right':'Droite','Front':'Avant','Rear':'Arrière','Accident / repair summary':'Résumé des accidents et réparations','No major structural damage':'Aucun dommage structurel majeur','Minor repaired panels':'Panneaux légèrement réparés','Minor cosmetic repairs':'Réparations esthétiques mineures','Rear panel repaired':'Panneau arrière réparé','Inspection pending':'Inspection en attente',
 'Information':'Informations','History':'Historique','Detail':'Détails','Additional':'Informations complémentaires','Inspection report':'Rapport d’inspection','Mechanic comment':'Commentaire du mécanicien'
 };
 const friendlySource=v=>{
  if(!has(v))return 'N:A';const s=String(v).trim();if(!fr){return s==='Navigation'?'Navigation System (GPS)':s==='Around View Monitor (360 Camera)'?'Around View Monitor (360° Camera)':s;}
  if(translations[s])return translations[s];if(s.includes(' · '))return s.split(' · ').map(friendlySource).join(' · ');
  const par=s.match(/^(.*?)\s*\((Left|Right|Front|Rear)\)$/);if(par)return friendlySource(par[1])+' ('+friendlySource(par[2])+')';
  return s;
 };
 const equipmentStatus=v=>/^(Y|YES|PRESENT|TRUE|1)$/i.test(String(v??'').trim())?['present',t('Present','Présent'),'check']:/^(N|NO|ABSENT|FALSE|0)$/i.test(String(v??'').trim())?['absent',t('Absent','Absent'),'cross']:['unknown','N:A','question'];
 const statusMarkup=v=>{const [cls,label,sym]=equipmentStatus(v);return '<span class="equipment-status '+cls+'">'+icon(sym)+esc(label)+'</span>';};
 const categoryOrder=[
 ['comfort','Comfort & Convenience','Confort et équipements','car'],['safety','Safety & Driver Assistance','Sécurité et aides à la conduite','shield'],['mechanical','Mechanical Condition','État mécanique','tools'],['exterior','Exterior Condition','État de la carrosserie','car'],['history','Inspection Report & History','Historique et rapport d’inspection','info'],['additional','Additional Remarks','Observations complémentaires','info']
 ];
 function equipmentCategory(name){return /cruise|lane|airbag|brak|parking|collision|safety|isofix|tpms|monitor \(360|around view|hill start|stability|detection|driver assistance|warning|camera|abs|blind spot|hud|head-up|daytime running/i.test(name)?'safety':'comfort';}
 function inspectionHTML(c){
  const groups=new Map(categoryOrder.map(([k])=>[k,[]]));
  const add=(key,name,value,isEquipment=false,detail='')=>{if(!name)return;groups.get(key).push({name:friendlySource(name),value:isEquipment?statusMarkup(value):esc(friendlySource(value)),detail:has(detail)?friendlySource(detail):''});};
  const data=c.inspection&&typeof c.inspection==='object'?c.inspection:{};
  const asRows=value=>Array.isArray(value)?value.filter(x=>x&&typeof x==='object'):value&&typeof value==='object'?[value]:[];
  if(Array.isArray(data)){
   for(const row of data){if(row&&typeof row==='object'){const name=String(row.part||'').trim(),result=String(row.result||'').trim();if(!name&&!result)continue;const code=/^[A-Z]{2,}\d*(?:-\d+)*$/.test(name);const cat=/body|corrosion|rust|paint|window|glass|exterior/i.test(name+' '+result)?'exterior':'mechanical';if(code)add(cat,t('Inspection reference','Référence d’inspection')+' '+name,result||'N:A');else add(cat,name||t('Inspection finding','Constat d’inspection'),result||'N:A');}}
  }else{
   const electronic=new Map(asRows(data.car_electronic_system).map(x=>[x.car_electronic_name,x.car_electronic_value]));
   const used=new Set();for(const item of asRows(data.car_options_info)){if(!item.car_option_name)continue;const n=item.car_option_name;used.add(n);add(equipmentCategory(n),n,item.applicable_yn,true,electronic.get(n)||'');}
   for(const [n,value] of electronic)if(!used.has(n))add(equipmentCategory(n),n,null,true,value);
   for(const item of asRows(data.condition)){if(!item.car_condition_name&&!item.car_condition_kind)continue;const cat=/body|corrosion|structural|modification|lighting/i.test(item.car_condition_kind)?'exterior':'mechanical';add(cat,[item.car_condition_kind,item.car_condition_name].filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i).join(' · '),item.car_condition_value,false,(Array.isArray(item.car_condition_details)?item.car_condition_details.join(' · '):item.car_condition_details||''));}
   for(const item of asRows(data.frame_condition)){if(!item.car_frame_name)continue;const value=Array.isArray(item.car_frame_value)?item.car_frame_value.join(' · '):item.car_frame_value;add('exterior',item.car_frame_name,value||'N:A');}
   function flatten(v,category,label=''){
    if(Array.isArray(v)){if(!v.length&&label)add(category,label,'N:A');for(const x of v)flatten(x,category,label);return;}
    if(v&&typeof v==='object'){for(const [k,x] of Object.entries(v)){if(/(?:^|_)(?:code|id|uuid|index)$/.test(k)||k==='ref_no')continue;const friendly=k.replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());flatten(x,category,friendly);}return;}
    if(label)add(category,label,v);
   }
   for(const [k,v] of Object.entries(data))if(!['car_options_info','car_electronic_system','condition','frame_condition'].includes(k))flatten(v,/history|information|detail/.test(k)?'history':'additional',k.replaceAll('_',' ').replace(/^./,c=>c.toUpperCase()));
  }
  for(const option of [...new Set(Array.isArray(c.options)?c.options:typeof c.options==='string'?[c.options]:[])])if(has(option))add(equipmentCategory(option),option,'Y',true);
  if(has(c.accident))add('history','Accident / repair summary',c.accident);
  if(has(c.mechanicComment))add('additional','Mechanic comment',c.mechanicComment);
  const report=safeImage(c.conditionReport);if(report)groups.get('history').push({name:t('Inspection report','Rapport d’inspection'),value:'<a href="'+esc(report)+'" rel="noopener noreferrer" target="_blank">'+esc(t('Open inspection report','Ouvrir le rapport d’inspection'))+' ↗</a>',detail:''});
  const sections=categoryOrder.filter(([k])=>groups.get(k).length).map(([k,en,f,sym],i)=>{
   const rows=groups.get(k);
   return '<details class="inspection-group" '+(i===0?'open':'')+'><summary>'+icon(sym)+'<strong>'+esc(t(en,f))+'</strong><span>'+rows.length+'</span></summary><div class="inspection-table-wrap"><table class="inspection-table"><thead><tr><th>'+esc(t(k==='comfort'||k==='safety'?'Equipment':'Item',k==='comfort'||k==='safety'?'Équipement':'Élément'))+'</th><th>'+esc(t('Status','État'))+'</th></tr></thead><tbody>'+rows.map(r=>'<tr><td data-raw>'+esc(r.name)+'</td><td>'+r.value+(r.detail?'<small data-raw>'+esc(r.detail)+'</small>':'')+'</td></tr>').join('')+'</tbody></table></div></details>';
  }).join('');
  return '<section class="detail-section"><h3>'+icon('shield')+esc(t('Inspection & Equipment Details'))+'</h3>'+(sections||'<p class="empty-inspection">'+esc(t('Inspection information is not available.','Les informations d’inspection ne sont pas disponibles.'))+'</p>')+'</section>';
 }
 function gallery(c,{demo=false,limit}={}){
  let photos=(c.images||[]).map(safeImage).filter(Boolean);if(Number.isFinite(limit))photos=photos.slice(0,limit);
  let illustrative=false;if(!photos.length&&demo){const im=demoPhoto(c);if(im){photos=[im];illustrative=true;}}
  const thumbs=(c.thumbnails||[]).map(safeImage);
  const html='<div class="gallery detail-gallery"><div class="mainphoto vehicle-image">'+noImage()+(photos.length?'<img class="vehicle-photo" src="'+esc(photos[0])+'" alt="'+esc(title(c))+'">'+(illustrative?'<small class="illustrative">'+esc(t('Illustrative demo photo'))+'</small>':'')+'<button type="button" class="photo-prev gallery-prev" aria-label="'+esc(t('Previous photo'))+'" '+(photos.length<2?'hidden':'')+'>‹</button><button type="button" class="photo-next gallery-next" aria-label="'+esc(t('Next photo'))+'" '+(photos.length<2?'hidden':'')+'>›</button><span class="photo-counter" aria-live="polite">1 / '+photos.length+'</span>':'')+'</div><div class="thumbs">'+photos.map((u,i)=>'<button type="button" class="thumb '+(i===0?'active':'')+'" data-gallery-photo="'+i+'" aria-label="'+esc(t('View photo '+(i+1),'Voir la photo '+(i+1)))+'" aria-pressed="'+(i===0)+'"><img loading="lazy" src="'+esc(thumbs[i]||previewUrl(u))+'" alt=""></button>').join('')+'</div></div>';
  return {html,photos};
 }
 function bindGallery(root,photos){
  if(!photos.length)return;let idx=0;const pic=root.querySelector('.mainphoto img'),counter=root.querySelector('.photo-counter');const move=i=>{idx=(i+photos.length)%photos.length;pic.src=photos[idx];counter.textContent=(idx+1)+' / '+photos.length;root.querySelectorAll('[data-gallery-photo]').forEach(b=>{const active=Number(b.dataset.galleryPhoto)===idx;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});};root.querySelector('.gallery-prev').onclick=()=>move(idx-1);root.querySelector('.gallery-next').onclick=()=>move(idx+1);root.querySelectorAll('[data-gallery-photo]').forEach(b=>b.onclick=()=>move(Number(b.dataset.galleryPhoto)));bindImages(root);
 }
 const shownAuctionDate=c=>auctionDate(c)||deadline(c);
 const overviewFacts=c=>'<div class="overview-facts"><span>'+plate(c)+'</span><span><b>VIN:</b> <span data-raw>'+esc(vin(c))+'</span></span><span><b>'+esc(t('Vehicle ID'))+':</b> <span data-raw>N:A</span></span><span>'+icon('calendar')+'<b>'+esc(t('Auction Date'))+':</b> '+esc(kst(shownAuctionDate(c)))+'</span><span>'+icon('calendar')+'<b>'+esc(t('Bidding Deadline'))+':</b> '+esc(kst(shownAuctionDate(c)))+'</span></div>';
 const countdown=(c,demo=false)=>'<div class="bidding-countdown" data-countdown="'+esc(deadline(c)||'')+'" data-demo="'+demo+'" data-auction-status="'+esc(c.bidStatus||c.status||'open')+'">'+esc(window.BCSCountdownFormat?((demo?t('Demo ·','Démo ·')+' ':'')+((c.bidStatus||c.status||'open')!=='open'?t('Bidding closed'):window.BCSCountdownFormat(Date.parse(deadline(c))-Date.now()))):t('Loading deadline…'))+'</div>';
 function card(c){
  let photos=(c.images||[]).map(safeImage).filter(Boolean).slice(0,4);const illustrated=!photos.length&&!c.sample;if(illustrated&&demoPhoto(c))photos=[demoPhoto(c)];
  const status=c.sample?t('Demo preview'):t('Demo listing');
  return '<article class="card approved-card"><div class="photo card-photo" data-preview="'+esc(c.id)+'">'+noImage()+(photos.length?'<img loading="lazy" class="vehicle-photo" src="'+esc(previewUrl(photos[0]))+'" alt="'+esc(title(c))+'">':'')+'<span class="badge source">'+logo(c)+'</span>'+(photos.length>1?'<button type="button" class="photo-prev kolon-prev" aria-label="'+esc(t('Previous photo'))+'">‹</button><button type="button" class="photo-next kolon-next" aria-label="'+esc(t('Next photo'))+'">›</button>':'')+(photos.length?'<span class="kolon-count photo-counter" aria-live="polite">1 / '+photos.length+'</span>':'')+'<span class="badge open">'+esc(status)+'</span>'+(illustrated&&photos.length?'<span class="image-caption">'+esc(t('Illustrative photo'))+'</span>':'')+'</div>'+countdown(c,false)+'<div class="body"><h3 data-raw>'+esc(title(c))+'</h3><div class="specs">'+specificationLine(c)+'</div><div class="pricebox"><div class="price-label">'+esc(t('Starting price · USD'))+'</div><div class="start">'+esc(price(c))+'</div></div><button type="button" class="btn btn-primary" data-id="'+esc(c.id)+'">'+esc(t('View vehicle'))+'</button></div></article>';
 }
 function bindCards(cars){const map=new Map(cars.map(c=>[c.id,c]));document.querySelectorAll('.card-photo[data-preview]').forEach(box=>{const c=map.get(box.dataset.preview);if(!c)return;const b=box.querySelector('.photo-prev');if(!b)return;const photos=(c.images||[]).map(safeImage).filter(Boolean).slice(0,4);let idx=0,start=null;const move=delta=>{idx=(idx+delta+photos.length)%photos.length;box.querySelector('img').src=previewUrl(photos[idx]);box.querySelector('.photo-counter').textContent=(idx+1)+' / '+photos.length;};b.onclick=e=>{e.stopPropagation();move(-1)};box.querySelector('.photo-next').onclick=e=>{e.stopPropagation();move(1)};box.addEventListener('touchstart',e=>{start={x:e.changedTouches[0].clientX,y:e.changedTouches[0].clientY}},{passive:true});box.addEventListener('touchend',e=>{if(!start)return;const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy))move(dx<0?1:-1);start=null;},{passive:true});});bindImages(document.getElementById('grid')||document);}
 const saveButton=c=>'<button type="button" class="btn btn-secondary detail-save" data-detail-save="'+esc(c.id)+'">'+icon('heart')+' '+esc(t('Save vehicle'))+'</button>';
 function bindSave(root,c){const b=root.querySelector('[data-detail-save]');if(b)b.onclick=()=>window.BCSSaved?.save(c,b);}
 function mountSample(c,root){
  const g=gallery(c);
  root.innerHTML='<div class="detail approved-detail">'+g.html+'<div class="panel"><div class="eyebrow">'+logo(c)+' '+esc(source(c))+' · '+esc(t('Demo preview'))+'</div><h2 data-raw>'+esc(title(c))+'</h2><p class="panel-sub" data-raw>'+esc(localizedText(c.trim||''))+'</p>'+overviewFacts(c)+countdown(c,false)+'<div class="detail-start"><small>'+esc(t('Starting price · USD'))+'</small><strong>'+esc(price(c))+'</strong></div>'+saveButton(c)+'<section class="auction-price-info"><h3>'+esc(t('Bid & Cost'))+'</h3><p class="auction-note">'+esc(t('This imported listing accepts practice pre-bids while bidding is open. Submissions are saved for BEST CAR STAR admin review and are not sent to the auction house.','Cette annonce importée accepte les pré-enchères de pratique pendant l’ouverture des enchères. Les soumissions sont enregistrées pour examen par l’administrateur BEST CAR STAR et ne sont pas transmises à la maison de vente.'))+'</p><button class="auction-submit" disabled>'+esc(t('Sample preview · bidding unavailable'))+'</button></section></div><div class="detail-lower">'+specCards(c)+inspectionHTML(c)+'</div></div>';
  bindGallery(root,g.photos);bindSave(root,c);window.BCSSampleCosts.mount(c);bindImages(root);U.translateTree(root);
 }
 let catalogPromise;
 function catalogMap(ids){
  if(!ids.length)return Promise.resolve(new Map());
  if(!catalogPromise)catalogPromise=Promise.allSettled(['kolon','autobell','kcarweekly'].map(p=>fetch('/auction/data/'+p+'-summary.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}))).then(rs=>new Map(rs.flatMap(r=>r.status==='fulfilled'&&Array.isArray(r.value)?r.value.map(c=>[c.id,c]):[])));
  return catalogPromise;
 }
 function mergeDb(v,inventory,archive){const live=inventory?.get(v.id)||{},snapshot=archive?.vehicle_snapshot||{};return {...live,...snapshot,...v,registration_number:has(v.registration_number)?v.registration_number:registration({...live,...snapshot}),vin:has(v.vin)?v.vin:vin({...live,...snapshot}),auction_starts_at:v.auction_starts_at||auctionDate({...live,...snapshot}),photo_url:v.photo_url||snapshot.photo_url||live.images?.[0]||null,images:live.images||snapshot.images||[],illustrative:!!snapshot.illustrative};}
 function snapshot(c){const img=mainImage(c);return {title:title(c),illustrative:img.illustrative,registration_number:registration(c),vin:vin(c),auction_starts_at:auctionDate(c)||null,photo_url:img.src||null,images:(c.images||[]).map(safeImage).filter(Boolean),starting_bid_usd:c.starting_bid_usd??null,bidding_closes_at:deadline(c)||null,auction_house:source(c)};}
 window.BCSVehicles={registration,vin,auctionDate,deadline,title,modelName,localizedText,source,mainImage,imageHTML,bindImages,logo,plate,starting,price,attribute,mileage,specificationLine,specCards,inspectionHTML,equipmentStatus,gallery,bindGallery,overviewFacts,countdown,card,bindCards,saveButton,bindSave,mountSample,catalogMap,mergeDb,snapshot,safeImage,previewUrl};
})();

