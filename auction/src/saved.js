import {db,currentUser,esc,date,money,tr,friendly} from './client.js';
const bucket='saved-vehicle-previews';
const safeImage=url=>{if(!url)return '';try{const u=new URL(url,location.origin);return u.protocol==='https:'||u.origin===location.origin&&u.pathname.startsWith('/auction/images/')?u.href:'';}catch{return '';}};
const V=()=>window.BCSVehicles;
const U=()=>window.BCSUI;
export function summaryOf(c){const v=V();return {id:c.id,title:v.title(c),source:c.source,price:v.starting(c),close:v.deadline(c)||null,auctionStart:v.auctionDate(c)||null,registration_number:v.registration(c),vin:v.vin(c),preview:safeImage(c.images?.[0]||''),mileage:c.mileage??null,fuel:c.fuel||'',transmission:c.transmission||''};}
function savedLabel(button){button.textContent=tr('♥ Saved','♥ Enregistré');button.title=tr('Available in My Bids → Saved Vehicles','Disponible dans Mes enchères → Véhicules enregistrés');}
export async function saveVehicle(c,button){
 button.disabled=true;
 try{
  const user=await currentUser();if(!user){sessionStorage.setItem('bcs-pending-vehicle',c.id);location.assign('/auction/login/');return;}
  const {data:existing,error:readError}=await db.from('saved_vehicles').select('vehicle_id,removed_at').eq('user_id',user.id).eq('vehicle_id',c.id).maybeSingle();if(readError)throw readError;
  if(existing){if(existing.removed_at){const {error}=await db.from('saved_vehicles').update({removed_at:null}).eq('user_id',user.id).eq('vehicle_id',c.id).select('vehicle_id').single();if(error)throw error;}savedLabel(button);return;}
  let detail={};if(c.detailUrl){const r=await fetch(c.detailUrl);if(!r.ok)throw Error('Vehicle details could not load. Please try saving again.');detail=await r.json();if(detail.id!==c.id)throw Error('Vehicle details do not match.');}
  const snapshot=JSON.parse(JSON.stringify({...c,...detail}));delete snapshot.detailUrl;
  // Record only actual source photos or the explicitly associated, labelled demo asset.
  if(!snapshot.images?.length){const image=V().mainImage(c);if(image.src){snapshot.images=[safeImage(image.src)];snapshot.illustrative=image.illustrative;}}
  const summary=summaryOf({...c,...detail,images:snapshot.images});summary.illustrative=!!snapshot.illustrative;
  const {error}=await db.from('saved_vehicles').insert({user_id:user.id,vehicle_id:c.id,summary,snapshot});if(error&&error.code!=='23505')throw error;
  button.textContent=tr('♥ Saved · archiving photos…','♥ Enregistré · archivage des photos…');
  const {data:archive,error:archiveError}=await db.functions.invoke('archive-saved',{body:{vehicleId:c.id}});
  savedLabel(button);button.title=archiveError||!archive?.archived?tr('Details saved. Preview photos could not be archived; source photos may expire.','Détails enregistrés. Les photos n’ont pas pu être archivées et peuvent expirer.'):tr('Details and '+archive.archived+' preview photos saved.','Détails et '+archive.archived+' photos enregistrés.');
  let note=button.nextElementSibling;if(!note?.matches('[data-save-note]')){note=document.createElement('small');note.dataset.saveNote='';note.setAttribute('role','status');button.after(note);}note.textContent=button.title;
 }catch(e){button.textContent=tr('♡ Retry save','♡ Réessayer');button.title=friendly(e);let note=document.createElement('small');note.setAttribute('role','alert');note.textContent=friendly(e);button.after(note);}finally{button.disabled=false;}
}
export function decorateSaved(cars){
 document.querySelectorAll('#grid [data-id]').forEach(view=>{const c=cars.find(x=>x.id===view.dataset.id);if(!c||view.parentElement.querySelector('[data-save-vehicle]'))return;const button=document.createElement('button');button.type='button';button.className='btn btn-secondary';button.dataset.saveVehicle=c.id;button.innerHTML=U().icon('heart')+' '+esc(tr('Save vehicle'));button.onclick=()=>saveVehicle(c,button);view.after(button);});
}
async function signed(paths){if(!paths.length)return new Map();const {data,error}=await db.storage.from(bucket).createSignedUrls(paths,3600);if(error)return new Map();return new Map(data.map(x=>[x.path,x.signedUrl]));}
async function openSaved(user,id){
 const dialog=document.createElement('dialog');dialog.className='bcs-dialog saved-modal';dialog.style.width='min(1100px,calc(100% - 28px))';
 dialog.innerHTML='<div class="dialog-top"><h2>'+esc(tr('Saved vehicle details','Détails du véhicule enregistré'))+'</h2><button type="button" class="dialog-x" data-close aria-label="'+esc(tr('Close'))+'">×</button></div><div data-content role="status">'+esc(tr('Loading saved details…','Chargement des détails enregistrés…'))+'</div>';document.body.append(dialog);const close=()=>{dialog.close();dialog.remove();};dialog.querySelector('[data-close]').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();close()});dialog.showModal();
 try{
  const {data,error}=await db.from('saved_vehicles').select('summary,snapshot,saved_at').eq('user_id',user.id).eq('vehicle_id',id).single();if(error)throw error;if(!dialog.isConnected)return;
  const c=data.snapshot,s=data.summary,paths=c.archivedPreviews||[],urls=await signed(paths),photos=paths.length?paths.map(p=>urls.get(p)).filter(Boolean):(c.images||[]).map(safeImage).filter(Boolean);if(!dialog.isConnected)return;
  const v=V(),g=v.gallery({...c,images:photos},{demo:false});
  const content=dialog.querySelector('[data-content]');content.innerHTML=`<div class="detail approved-detail">${g.html}<div class="panel"><div class="eyebrow">${v.logo({source:s.source})} ${esc(s.source)}</div><h2 data-raw>${esc(s.title)}</h2><p>${esc(tr('Saved','Enregistré'))} ${esc(date(data.saved_at))}</p><p>${esc(tr('Archived information at the time of saving. This does not reopen bidding.','Informations conservées lors de l’enregistrement. L’enchère ne rouvre pas.'))}</p>${v.overviewFacts({...c,id,auctionStart:s.auctionStart||c.auctionStart,close:s.close,registration_number:s.registration_number||v.registration(c)})}<div class="detail-start"><small>${esc(tr('Starting price · USD'))}</small><strong>${U().positive(s.price)?money(s.price):'N:A'}</strong></div><p>${esc(paths.length?tr('Archived preview photos retained separately.','Photos d’aperçu archivées séparément.'):tr('Photos are source links and may no longer be available.','Les photos proviennent de la source et peuvent ne plus être disponibles.'))}</p></div><div class="detail-lower">${v.specCards(c)}${v.inspectionHTML(c)}</div></div>`;
  v.bindGallery(content,g.photos);v.bindImages(content);
 }catch(e){dialog.querySelector('[data-content]').textContent=friendly(e);}
}
export async function showSaved({user,list,page,isCurrent,onPage,onCount}){
 list.textContent=tr('Loading saved vehicles…','Chargement des véhicules enregistrés…');
 try{
  const {data,error,count}=await db.from('saved_vehicles').select('vehicle_id,summary,saved_at',{count:'exact'}).eq('user_id',user.id).is('removed_at',null).order('saved_at',{ascending:false}).order('vehicle_id').range(page*24,page*24+23);if(error)throw error;if(!isCurrent())return;
  const urls=await signed(data.map(x=>x.summary.archivedPreview).filter(Boolean));if(!isCurrent())return;onCount(count||0);
  const v=V(),u=U();list.innerHTML=data.length?data.map(row=>{const s=row.summary,src=s.archivedPreview?urls.get(s.archivedPreview):safeImage(s.preview);
   return `<article class="bid-card"><div class="eyebrow">${v.logo({source:s.source})} ${esc(s.source)}</div><h2 data-raw>${esc(s.title)}</h2>${v.imageHTML({...s,id:row.vehicle_id,photo_url:src},{className:'saved-vehicle-photo',allowDemo:false})}${v.plate(s)}<p>${v.specificationLine(s)}</p><p>${esc(tr('Auction Date'))}: ${esc(date(s.auctionStart))}</p><p>${esc(tr('Bidding Deadline'))}: ${esc(date(s.close))}</p><p>${Date.parse(s.close)<=Date.now()?esc(tr('Auction closed')):''}</p><div class="price-line"><span>${esc(tr('Saved starting price','Prix de départ enregistré'))}</span><strong>${U().positive(s.price)?money(s.price):'N:A'}</strong></div><div class="bid-controls" style="margin-top:12px"><button class="button primary" data-open-saved="${esc(row.vehicle_id)}">${u.icon('eye')}${esc(tr('View saved details','Voir les détails'))}</button><button class="button danger-outline" data-remove-saved="${esc(row.vehicle_id)}">${u.icon('trash')}${esc(tr('Remove Vehicle'))}</button></div><small style="display:block;margin-top:12px">${esc(tr('Saved','Enregistré'))} ${esc(date(row.saved_at))}</small></article>`;}).join(''):`<div class="empty-state"><h2>${esc(tr('No saved vehicles yet','Aucun véhicule enregistré'))}</h2><p>${esc(tr('Use Save Vehicle on any auction card.','Utilisez Enregistrer le véhicule sur une annonce.'))}</p><a class="button primary" href="/auction/">${esc(tr('Browse vehicles'))}</a></div>`;
  v.bindImages(list);
  const nav=document.createElement('div');nav.style.cssText='grid-column:1/-1;display:flex;gap:16px;justify-content:center;padding:16px;align-items:center';nav.innerHTML=`<button class="button" data-prev ${page===0?'disabled':''}>${esc(tr('Previous'))}</button><span>${esc(tr('Page'))} ${page+1} ${esc(tr('of','sur'))} ${Math.max(1,Math.ceil((count||0)/24))}</span><button class="button" data-next ${(page+1)*24>=(count||0)?'disabled':''}>${esc(tr('Next'))}</button>`;list.append(nav);nav.querySelector('[data-prev]').onclick=()=>onPage(page-1);nav.querySelector('[data-next]').onclick=()=>onPage(page+1);
  list.querySelectorAll('[data-open-saved]').forEach(b=>b.onclick=()=>openSaved(user,b.dataset.openSaved));
  list.querySelectorAll('[data-remove-saved]').forEach(b=>b.onclick=async()=>{if(!await u.confirmDialog({title:tr('Remove Vehicle'),question:tr('Remove this vehicle from Saved Vehicles?','Retirer ce véhicule des véhicules enregistrés ?'),confirm:tr('Remove Vehicle'),kind:'danger',symbol:'trash'}))return;b.disabled=true;try{const {error:e}=await db.from('saved_vehicles').update({removed_at:new Date().toISOString()}).eq('user_id',user.id).eq('vehicle_id',b.dataset.removeSaved).select('vehicle_id').single();if(e)throw e;onPage(page>0&&data.length===1?page-1:page);}catch(e){b.disabled=false;alert(friendly(e));}});
 }catch(e){if(isCurrent())list.textContent=tr('Saved vehicles could not load. ','Impossible de charger les véhicules enregistrés. ')+friendly(e);}
}
