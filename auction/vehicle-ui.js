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
 const title=c=>String(c.title||[c.year,c.make,c.model].filter(has).join(' ')||c.id||'N:A');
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
 const starting=c=>{if(c.provider==='autobell'){const n=Number(c.currentBidKRW);return U.positive(c.currentBidKRW)&&typeof FX_KRW_PER_USD==='number'&&FX_KRW_PER_USD>0?n/FX_KRW_PER_USD:null;}const n=c.start??c.starting_bid_usd;return U.positive(n)?Number(n):null;};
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
    ['calendar','Year','Année',lookup(c,'year')],['car','Version / Trim','Version / Finition',lookup(c,'trim','version','grade')],['car','Body Type','Carrosserie',attribute(lookup(c,'body_type','bodyType'))],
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
  let photos=(c.images||[]).map(safeImage).filter(Boolean);if(limit)photos=photos.slice(0,limit);
  let illustrative=false;if(!photos.length&&demo){const im=demoPhoto(c);if(im){photos=[im];illustrative=true;}}
  const thumbs=(c.thumbnails||[]).map(safeImage);
  const html='<div class="gallery detail-gallery"><div class="mainphoto vehicle-image">'+noImage()+(photos.length?'<img class="vehicle-photo" src="'+esc(photos[0])+'" alt="'+esc(title(c))+'">'+(illustrative?'<small class="illustrative">'+esc(t('Illustrative demo photo'))+'</small>':'')+'<button type="button" class="photo-prev gallery-prev" aria-label="'+esc(t('Previous photo'))+'" '+(photos.length<2?'hidden':'')+'>‹</button><button type="button" class="photo-next gallery-next" aria-label="'+esc(t('Next photo'))+'" '+(photos.length<2?'hidden':'')+'>›</button><span class="photo-counter" aria-live="polite">1 / '+photos.length+'</span>':'')+'</div><div class="thumbs">'+photos.map((u,i)=>'<button type="button" class="thumb '+(i===0?'active':'')+'" data-gallery-photo="'+i+'" aria-label="'+esc(t('View photo '+(i+1),'Voir la photo '+(i+1)))+'" aria-pressed="'+(i===0)+'"><img loading="lazy" src="'+esc(thumbs[i]||previewUrl(u))+'" alt=""></button>').join('')+'</div></div>';
  return {html,photos};
 }
 function bindGallery(root,photos){
  if(!photos.length)return;let idx=0;const pic=root.querySelector('.mainphoto img'),counter=root.querySelector('.photo-counter');const move=i=>{idx=(i+photos.length)%photos.length;pic.src=photos[idx];counter.textContent=(idx+1)+' / '+photos.length;root.querySelectorAll('[data-gallery-photo]').forEach(b=>{const active=Number(b.dataset.galleryPhoto)===idx;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});};root.querySelector('.gallery-prev').onclick=()=>move(idx-1);root.querySelector('.gallery-next').onclick=()=>move(idx+1);root.querySelectorAll('[data-gallery-photo]').forEach(b=>b.onclick=()=>move(Number(b.dataset.galleryPhoto)));bindImages(root);
 }
 const overviewFacts=c=>'<div class="overview-facts"><span>'+plate(c)+'</span><span><b>VIN:</b> <span data-raw>'+esc(vin(c))+'</span></span><span><b>'+esc(t('Vehicle ID'))+':</b> <span data-raw>'+esc(c.id)+'</span></span><span>'+icon('calendar')+'<b>'+esc(t('Auction Date'))+':</b> '+esc(kst(auctionDate(c)))+'</span><span>'+icon('calendar')+'<b>'+esc(t('Bidding Deadline'))+':</b> '+esc(kst(deadline(c)))+'</span></div>';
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
  root.innerHTML='<div class="detail approved-detail">'+g.html+'<div class="panel"><div class="eyebrow">'+logo(c)+' '+esc(source(c))+' · '+esc(t('Demo preview'))+'</div><h2 data-raw>'+esc(title(c))+'</h2><p class="panel-sub" data-raw>'+esc(valid(c.trim))+'</p>'+overviewFacts(c)+countdown(c,false)+'<div class="detail-start"><small>'+esc(t('Starting price · USD'))+'</small><strong>'+esc(price(c))+'</strong></div>'+saveButton(c)+'<section class="auction-price-info"><h3>'+esc(t('Bid & Cost'))+'</h3><p class="auction-note">'+esc(t('This imported listing accepts practice pre-bids while bidding is open. Submissions are saved for BEST CAR STAR admin review and are not sent to the auction house.','Cette annonce importée accepte les pré-enchères de pratique pendant l’ouverture des enchères. Les soumissions sont enregistrées pour examen par l’administrateur BEST CAR STAR et ne sont pas transmises à la maison de vente.'))+'</p><button class="auction-submit" disabled>'+esc(t('Sample preview · bidding unavailable'))+'</button></section></div><div class="detail-lower">'+specCards(c)+inspectionHTML(c)+'</div></div>';
  bindGallery(root,g.photos);bindSave(root,c);window.BCSSampleCosts.mount(c);bindImages(root);U.translateTree(root);
 }
 let catalogPromise;
 function catalogMap(ids){
  if(!ids.length)return Promise.resolve(new Map());
  if(!catalogPromise)catalogPromise=Promise.allSettled(['kolon','autobell'].map(p=>fetch('/auction/data/'+p+'-summary.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}))).then(rs=>new Map(rs.flatMap(r=>r.status==='fulfilled'&&Array.isArray(r.value)?r.value.map(c=>[c.id,c]):[])));
  return catalogPromise;
 }
 function mergeDb(v,inventory,archive){const live=inventory?.get(v.id)||{},snapshot=archive?.vehicle_snapshot||{};return {...live,...snapshot,...v,registration_number:has(v.registration_number)?v.registration_number:registration({...live,...snapshot}),vin:has(v.vin)?v.vin:vin({...live,...snapshot}),auction_starts_at:v.auction_starts_at||auctionDate({...live,...snapshot}),photo_url:v.photo_url||snapshot.photo_url||live.images?.[0]||null,images:live.images||snapshot.images||[],illustrative:!!snapshot.illustrative};}
 function snapshot(c){const img=mainImage(c);return {title:title(c),illustrative:img.illustrative,registration_number:registration(c),vin:vin(c),auction_starts_at:auctionDate(c)||null,photo_url:img.src||null,images:(c.images||[]).map(safeImage).filter(Boolean).slice(0,4),starting_bid_usd:c.starting_bid_usd??null,bidding_closes_at:deadline(c)||null,auction_house:source(c)};}
 window.BCSVehicles={registration,vin,auctionDate,deadline,title,source,mainImage,imageHTML,bindImages,logo,plate,starting,price,attribute,mileage,specificationLine,specCards,inspectionHTML,equipmentStatus,gallery,bindGallery,overviewFacts,countdown,card,bindCards,saveButton,bindSave,mountSample,catalogMap,mergeDb,snapshot,safeImage,previewUrl};
})();

