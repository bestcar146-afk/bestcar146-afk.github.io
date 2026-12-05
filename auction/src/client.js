import { createClient } from '@supabase/supabase-js';
export const db = createClient('https://wicormiabeufioouzwoa.supabase.co','sb_publishable_jmTXDrvpCQMLxjvlfx_owQ_d9OKTt7L',{auth:{storageKey:'bcs-auction-auth-v1',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
export const tr=(en,fr)=>window.BCSUI.t(en,fr);
export const money=n=>window.BCSUI.usd(n,2);
export const date=n=>window.BCSUI.kst(n);
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const loginURL=()=>'/auction/login/';
export const redirectURL=new URL('/auction/login/',location.origin).href;
export function message(el,text,error=false){el.textContent=text;el.hidden=false;el.classList.toggle('error',error);el.setAttribute('role',error?'alert':'status');}
export function friendly(error){
 const msg=error?.message||'',code=error?.code||'';
 if(code==='42501')return tr('This action is not allowed. Check your bidding access, auction deadline and account permissions.','Cette action n’est pas autorisée. Vérifiez votre accès aux enchères, la date limite et les droits de votre compte.');
 if(code==='23505')return tr('A record already exists. Refresh and try again.','Un enregistrement existe déjà. Actualisez puis réessayez.');
 if(code==='23514')return tr('This action is not allowed for the current auction status.','Cette action n’est pas autorisée pour l’état actuel de l’enchère.');
 if(/invalid.login.credentials|invalid credentials/i.test(msg+' '+code))return tr('Incorrect email or password.','Adresse e-mail ou mot de passe incorrect.');
 if(/email.*not.*confirmed/i.test(msg))return tr('Please confirm your email before logging in.','Veuillez confirmer votre adresse e-mail avant de vous connecter.');
 if(/email_address_not_authorized|email.*not.*authorized/i.test(code+' '+msg))return tr('Registration emails are not available yet. Please contact BEST CAR STAR to arrange account access.','Les e-mails d’inscription ne sont pas disponibles. Contactez BEST CAR STAR pour obtenir un accès.');
 if(/rate.limit|too.many.requests/i.test(code+' '+msg))return tr('Too many requests. Please wait a moment and try again.','Trop de demandes. Patientez un instant et réessayez.');
 if(/password.*(weak|short|length)/i.test(msg+' '+code))return tr('Choose a stronger password with at least 8 characters.','Choisissez un mot de passe plus sûr comportant au moins 8 caractères.');
 return tr(msg||'Something went wrong. Please try again.',error?.bcsLocalized?msg:'Une erreur est survenue. Veuillez réessayer ou contacter BEST CAR STAR.');
}
function err(en,fr){const e=new Error(tr(en,fr));e.bcsLocalized=true;return e;}
export async function currentUser(){const {data,error}=await db.auth.getUser();if(error)return null;return data.user;}
export async function ensureProfile(user){const {data,error}=await db.from('profiles').select('user_id').eq('user_id',user.id).maybeSingle();if(error)throw error;if(!data){const m=user.user_metadata||{};const {error:e}=await db.from('profiles').insert({user_id:user.id,full_name:String(m.full_name||'').slice(0,200),company:String(m.company||'').slice(0,200),phone:String(m.phone||'').slice(0,50)});if(e&&e.code!=='23505')throw e;}}
async function saveLiveBid(vehicleId,amount){
 const {data,error}=await db.functions.invoke('place-live-bid',{body:{vehicleId,maximumBidUsd:amount}});
 if(error){let detail;try{detail=await error.context?.json();}catch{}const e=new Error(detail?.error||error.message);e.code=detail?.code||error.code;e.bcsLocalized=true;throw e;}
 if(!data?.bid)throw err('The pre-bid could not be confirmed. Please refresh the listing and try again.','La pré-enchère n’a pas pu être confirmée. Actualisez l’annonce puis réessayez.');
 return {...data.bid,is_demo:true};
}
export async function saveBid(vehicleId,amount,listing=null){
 const user=await currentUser();if(!user)throw err('Please log in again before saving your bid.','Veuillez vous reconnecter avant d’enregistrer votre enchère.');
 await requireBiddingAccess();const {data:v,error:ve}=await db.from('vehicles').select('*').eq('id',vehicleId).maybeSingle();if(ve)throw ve;
 if(listing){
  if(listing.id!==vehicleId)throw err('The listing changed. Refresh and try again.','L’annonce a changé. Actualisez puis réessayez.');
  const close=listing.close||listing.bidding_closes_at,start=window.BCSVehicles?.starting(listing)??listing.starting_bid_usd;
  if((listing.bidStatus||listing.status)!=='open'||!close||Date.parse(close)<=Date.now())throw err('Bidding has closed for this vehicle.','Les enchères sont clôturées pour ce véhicule.');
  if(!Number.isFinite(amount)||amount<Number(start)||Math.abs(amount*100-Math.round(amount*100))>0.0001)throw err('Enter a valid USD amount of at least '+money(start)+'.','Saisissez un montant valide en USD d’au moins '+money(start)+'.');
  return saveLiveBid(vehicleId,amount);
 }
 if(ve)throw ve;if(!v)throw err('This vehicle listing could not be found. Refresh and try again.','Cette annonce est introuvable. Actualisez puis réessayez.');
 if(v.status!=='open'||new Date(v.bidding_closes_at)<=new Date())throw err('Bidding has closed for this vehicle.','Les enchères sont clôturées pour ce véhicule.');
 if(!Number.isFinite(amount)||amount<Number(v.starting_bid_usd)||Math.abs(amount*100-Math.round(amount*100))>0.0001)throw err('Enter a valid USD amount of at least '+money(v.starting_bid_usd)+'.','Saisissez un montant valide en USD d’au moins '+money(v.starting_bid_usd)+'.');
 if(!v.is_demo)return saveLiveBid(vehicleId,amount);
 const {data:old,error:oe}=await db.from('bids').select('id').eq('user_id',user.id).eq('vehicle_id',vehicleId).maybeSingle();if(oe)throw oe;
 const query=old?db.from('bids').update({maximum_bid_usd:amount,status:'active'}).eq('id',old.id).eq('user_id',user.id):db.from('bids').insert({user_id:user.id,vehicle_id:vehicleId,maximum_bid_usd:amount});
 const {data,error}=await query.select('id,maximum_bid_usd,updated_at').single();if(error)throw error;return {...data,is_demo:v.is_demo};
}
export async function withdrawBid(id){const user=await currentUser();if(!user)throw err('Please log in again.','Veuillez vous reconnecter.');const {error}=await db.from('bids').update({status:'withdrawn'}).eq('id',id).eq('user_id',user.id).select('id').single();if(error)throw error;}
export async function removeBid(id){const user=await currentUser();if(!user)throw err('Please log in again.','Veuillez vous reconnecter.');const {error}=await db.from('auction_bid_removals').insert({bid_id:id}).select('id,removed_at').single();if(error)throw error;}
export async function reviewBid(vehicleId,amount,withdraw=false,listing=null){
 if(!withdraw)await requireBiddingAccess();
 let v,error;
 if(listing){
  if(listing.id!==vehicleId)throw err('The listing changed. Refresh and try again.','L’annonce a changé. Actualisez puis réessayez.');
  v={id:vehicleId,title:window.BCSVehicles?.title(listing)||listing.title||vehicleId,auction_house:window.BCSVehicles?.source(listing)||listing.source||'Others',bidding_closes_at:listing.close||listing.bidding_closes_at,status:listing.bidStatus||listing.status||'open',starting_bid_usd:window.BCSVehicles?.starting(listing)??listing.starting_bid_usd,is_demo:!!listing.sample};
 }else{const result=await db.from('vehicles').select('*').eq('id',vehicleId).single();v=result.data;error=result.error;}
 if(error)throw error;
 if(v.status!=='open'||new Date(v.bidding_closes_at)<=new Date())throw err('The deadline has passed. This bid can no longer be changed.','La date limite est dépassée. Cette enchère ne peut plus être modifiée.');
 if(!withdraw&&(!Number.isFinite(amount)||amount<Number(v.starting_bid_usd)||Math.abs(amount*100-Math.round(amount*100))>0.0001))throw err('Enter a valid maximum of at least '+money(v.starting_bid_usd)+'.','Saisissez un maximum valide d’au moins '+money(v.starting_bid_usd)+'.');
 return new Promise(resolve=>{
  const liveNote=(listing||!v.is_demo)?'<p>'+tr('This saves your maximum with BEST CAR STAR for admin review. It is not sent to the auction house automatically.','Votre maximum est enregistré auprès de BEST CAR STAR pour examen par l’administrateur. Il n’est pas automatiquement transmis à la maison de vente.')+'</p>':'';
  const dialog=document.createElement('dialog');dialog.className='bcs-dialog';dialog.innerHTML=`<h2>${tr(withdraw?'Withdraw this bid?':'Review your maximum bid',withdraw?'Retirer cette enchère ?':'Vérifier votre enchère maximale')}</h2><p><strong data-raw>${esc(v.title)}</strong><br><span data-raw>${esc(v.id)}</span></p><p>${tr('Auction house')}: <strong data-raw>${esc(v.auction_house)}</strong></p><p style="font-size:26px;font-weight:750">${money(amount)} USD</p><p>${tr('Bidding Deadline')}: ${esc(date(v.bidding_closes_at))}</p><p>${withdraw?tr('Your bid will no longer be active. You may submit again before the deadline.','Votre enchère ne sera plus active. Vous pouvez en soumettre une autre avant la date limite.'):tr('This is your vehicle-only maximum. Auction fees, transport, handling and shipping are additional.','Il s’agit de votre maximum pour le véhicule seul. Les frais de vente, de transport, de gestion et d’expédition s’ajoutent.')}</p>${liveNote}${v.is_demo?'<p><strong>'+tr('DEMO · No purchase authorization or deposit.','DÉMO · Aucune autorisation d’achat ni dépôt.')+'</strong></p><p>'+tr('USD maximum covers the vehicle only. Fees and shipping are additional; estimates are not a final invoice.','Le maximum en USD couvre seulement le véhicule. Les frais et l’expédition s’ajoutent ; les estimations ne sont pas une facture.')+'</p><p><a href="/auction/bidding-guide/" target="_blank" rel="noopener">'+tr('Currency, fees, deposits & bidding authorization','Devise, frais, dépôts et autorisation d’enchérir')+' ↗</a></p>':''}<div class="dialog-actions"><button class="button btn btn-secondary" type="button" data-cancel>${tr('Go back','Retour')}</button><button class="button btn btn-primary" type="button" data-confirm>${withdraw?tr('Confirm withdrawal','Confirmer le retrait'):tr('Confirm maximum bid','Confirmer l’enchère maximale')}</button></div>`;
  document.body.append(dialog);const finish=value=>{dialog.close();dialog.remove();resolve(value);};dialog.querySelector('[data-cancel]').onclick=()=>finish(false);dialog.querySelector('[data-confirm]').onclick=()=>finish(true);dialog.addEventListener('cancel',e=>{e.preventDefault();finish(false);});dialog.showModal();
 });
}
export const accessWarning=tr('A deposit is required before bidding is allowed. Arrange it directly with the admin on WhatsApp. The admin must then activate your bidding privileges. This website does not process payments.','Un dépôt est requis pour les enchères réelles. Convenez-en avec l’administrateur via WhatsApp, qui doit ensuite activer vos droits. Ce site ne traite pas les paiements.');
export async function biddingEnabled(user){if(!user)return false;const {data,error}=await db.from('bidding_access').select('enabled').eq('user_id',user.id).maybeSingle();if(error)throw error;return data?.enabled===true;}
export async function requireBiddingAccess(){const user=await currentUser();if(!await biddingEnabled(user)){const e=new Error(accessWarning);e.bcsLocalized=true;throw e;}}
export function accessRequestText(user){return tr('Hello BEST CAR STAR Admin, I would like to participate in the vehicle auctions. Please send me the deposit amount, payment instructions and refund conditions. Once my deposit is confirmed, please activate bidding access for my account','Bonjour, je souhaite participer aux enchères automobiles BEST CAR STAR. Merci de m’indiquer le montant du dépôt, les modalités de paiement et les conditions de remboursement. Une fois le dépôt confirmé, veuillez activer les droits d’enchérir de mon compte')+(user?.email?' ('+user.email+')':'')+tr('. Thank you.','. Merci.');}
export async function requestAccess(user){
 const dialog=document.createElement('dialog');dialog.className='bcs-dialog';
 dialog.innerHTML='<h2>'+tr('Request bidding approval?','Demander l’autorisation d’enchérir ?')+'</h2><p>'+tr('You can review the cost estimate without approval. Would you like to ask the admin for bidding access through WhatsApp?','Vous pouvez consulter les coûts sans autorisation. Souhaitez-vous demander l’accès aux enchères via WhatsApp ?')+'</p><p role="alert">'+esc(accessWarning)+'</p><p><strong>'+tr('Current listings are demos. Do not pay for a demo bid.','Les annonces actuelles sont des démonstrations. Ne payez pas pour une enchère de démonstration.')+'</strong> '+tr('Contact the admin about eligibility for future real auctions.','Contactez l’administrateur pour les futures enchères réelles.')+'</p><blockquote>'+esc(accessRequestText(user))+'</blockquote><label style="display:flex;gap:10px;align-items:start;margin:18px 0"><input type="checkbox" style="width:auto;flex:none" data-consent> '+tr('I agree to open WhatsApp with the request shown above','J’accepte d’ouvrir WhatsApp avec la demande ci-dessus')+(user?.email?tr(' and my account email',' et mon e-mail de compte'):'')+tr('. I will review it and press Send myself.','. Je vérifierai le message et l’enverrai moi-même.')+'</label><p data-contact>'+tr('Loading WhatsApp contact…','Chargement du contact WhatsApp…')+'</p><button class="button btn btn-secondary" type="button" data-close>'+tr('Not now','Pas maintenant')+'</button>';
 document.body.append(dialog);dialog.querySelector('[data-close]').onclick=()=>{dialog.close();dialog.remove();};dialog.addEventListener('cancel',()=>dialog.remove());dialog.showModal();
 try{const {data,error}=await db.from('auction_contact').select('whatsapp_number').eq('id',1).single();if(error)throw error;const box=dialog.querySelector('[data-contact]');if(/^[1-9][0-9]{7,14}$/.test(data.whatsapp_number)){const a=document.createElement('a');a.className='button btn btn-primary';a.textContent=tr('Agree and open WhatsApp','Accepter et ouvrir WhatsApp');const url='https://wa.me/'+data.whatsapp_number+'?text='+encodeURIComponent(accessRequestText(user));a.setAttribute('aria-disabled','true');a.style.opacity='.5';const consent=dialog.querySelector('[data-consent]');consent.onchange=()=>{if(consent.checked)a.href=url;else a.removeAttribute('href');a.setAttribute('aria-disabled',String(!consent.checked));a.style.opacity=consent.checked?'1':'.5';};a.onclick=e=>{if(!consent.checked)e.preventDefault();};a.target='_blank';a.rel='noopener noreferrer';box.replaceChildren(a);}else box.textContent=tr('The admin has not configured the WhatsApp number yet. You can copy the request above and send it to your usual BEST CAR STAR contact.','Le numéro WhatsApp administrateur n’est pas encore configuré. Copiez la demande et contactez votre interlocuteur BEST CAR STAR habituel.');}catch(e){dialog.querySelector('[data-contact]').textContent=tr('WhatsApp contact is unavailable. Please try again later.','Contact WhatsApp indisponible. Réessayez plus tard.');}
}
