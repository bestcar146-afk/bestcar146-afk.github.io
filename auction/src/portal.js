import {showSaved} from './saved.js';
import {db,date,esc,message,friendly,currentUser,ensureProfile,saveBid,redirectURL,reviewBid,withdrawBid,removeBid,biddingEnabled,requestAccess,tr,money} from './client.js';
const view=document.body.dataset.view,$=s=>document.querySelector(s),U=window.BCSUI,V=window.BCSVehicles;
function setBusy(form,busy){form.querySelectorAll('button,input').forEach(el=>el.disabled=busy);}
async function afterLogin(){const u=await currentUser();if(u)await ensureProfile(u);const id=sessionStorage.getItem('bcs-pending-vehicle');location.assign(id?'/auction/?vehicle='+encodeURIComponent(id):'/auction/account/');}
if(view==='login'){
 let mode='login',recovery=false;
 const form=$('#authForm'),msg=$('#authMessage');
 function setMode(next){mode=next;msg.hidden=true;form.reset();
  $('#authTitle').textContent=tr({login:'Welcome back',signup:'Create your client account',forgot:'Reset your password',recover:'Choose a new password'}[mode]);
  $('#authSubmit').textContent=tr({login:'Log in',signup:'Create account',forgot:'Send reset email',recover:'Save new password'}[mode]);
  document.querySelectorAll('[data-signup]').forEach(e=>e.hidden=mode!=='signup');$('#emailGroup').hidden=mode==='recover';$('#email').required=mode!=='recover';$('#passwordGroup').hidden=mode==='forgot';$('#password').required=mode!=='forgot';$('#password').minLength=mode==='login'?1:8;$('#password').autocomplete=mode==='login'?'current-password':'new-password';$('#name').required=mode==='signup';$('#authTabs').hidden=mode==='recover';
  $('#authHint').textContent=tr(mode==='forgot'?'We will send a link to your email address.':mode==='recover'?'Use at least 8 characters.':mode==='signup'?'Confirm your email before placing a pre-bid.':'Log in to save your maximum bids and follow them here.');
  document.querySelectorAll('[data-mode]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.mode===mode)));
 }
 document.querySelectorAll('[data-mode]').forEach(el=>el.onclick=()=>setMode(el.dataset.mode));
 db.auth.onAuthStateChange(event=>{if(event==='PASSWORD_RECOVERY'){recovery=true;setMode('recover');}});
 if(new URLSearchParams(location.search).get('mode')==='recovery'&&!location.hash)setMode('forgot');
 form.onsubmit=async e=>{e.preventDefault();if(!form.reportValidity())return;setBusy(form,true);try{
  const email=$('#email').value.trim(),password=$('#password').value;
  if(mode==='login'){const {error}=await db.auth.signInWithPassword({email,password});if(error)throw error;await afterLogin();}
  else if(mode==='signup'){const {data,error}=await db.auth.signUp({email,password,options:{emailRedirectTo:redirectURL,data:{full_name:$('#name').value.trim(),company:$('#company').value.trim(),phone:$('#phone').value.trim()}}});if(error)throw error;$('#password').value='';if(data.session)await afterLogin();else message(msg,tr('Check your inbox for the confirmation email. If an account already exists, log in or reset your password.','Consultez votre boîte de réception pour confirmer votre compte. Si vous avez déjà un compte, connectez-vous ou réinitialisez votre mot de passe.'));}
  else if(mode==='forgot'){const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:redirectURL+'?mode=recovery'});if(error)throw error;message(msg,tr('If this address has an account, a password-reset email will arrive shortly.','Si cette adresse est associée à un compte, vous recevrez bientôt un e-mail de réinitialisation.'));}
  else if(mode==='recover'){if(!recovery)throw new Error('Please open a valid password-reset link first.');const {error}=await db.auth.updateUser({password});if(error)throw error;await db.auth.signOut({scope:'local'});recovery=false;setMode('login');message(msg,tr('Password updated. Log in with your new password.','Mot de passe mis à jour. Connectez-vous avec votre nouveau mot de passe.'));}
 }catch(err){message(msg,friendly(err),true);}finally{setBusy(form,false);}};
 const hash=new URLSearchParams(location.hash.slice(1));const callbackError=hash.get('error_description')||new URLSearchParams(location.search).get('error_description');
 currentUser().then(user=>{if(callbackError){message(msg,friendly({message:callbackError}),true);history.replaceState(null,'',location.pathname);return;}if(user&&!recovery){$('#signedIn').hidden=false;$('#signedInEmail').textContent=user.email;}});
 $('#continueAccount').onclick=async()=>{try{await afterLogin()}catch(e){message(msg,friendly(e),true)}};
 $('#switchAccount').onclick=async()=>{const {error}=await db.auth.signOut({scope:'local'});if(error){message(msg,friendly(error),true);return;}$('#signedIn').hidden=true;setMode('login');};
}
if(view==='account'){
 window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
 let user=null,loadVersion=0,navigating=false,canBid=false,selectedTab='bids',savedPage=0;
 function goLogin(){if(!navigating){navigating=true;location.replace('/auction/login/');}}
 const msg=$('#accountMessage'),list=$('#bidList');
 db.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){loadVersion++;user=null;list.replaceChildren();goLogin();}});
 async function all(table,select,filter){
  let rows=[];for(let i=0;;i+=500){let q=db.from(table).select(select);if(filter)q=filter(q);const {data,error}=await q.range(i,i+499);if(error)throw error;rows.push(...data);if(data.length<500)return rows;}
 }
 const openVehicle=v=>v&&v.status==='open'&&Date.parse(v.bidding_closes_at)>Date.now();
 async function load(){
  const version=++loadVersion;list.textContent=tr('Loading your bids…');
  try{
   const u=await currentUser();if(!u){goLogin();return;}user=u;$('#accountEmail').textContent=u.email;await ensureProfile(u);canBid=await biddingEnabled(u);
   if(version!==loadVersion)return;
   $('#accessStatus').textContent=canBid?tr('Bidding privileges: Active','Autorisation d’enchérir : active'):tr('Bidding privileges: Inactive','Autorisation d’enchérir : inactive');$('#accessStatus').className=canBid?'access-active':'access-inactive';$('#biddingAccess').classList.toggle('primary',canBid);$('#biddingAccess').textContent=canBid?tr('Browse & bid','Parcourir et enchérir'):tr('Bidding locked · request access','Enchères verrouillées · demander l’accès');
   if(selectedTab==='saved'){await showSaved({user:u,list,page:savedPage,isCurrent:()=>version===loadVersion&&selectedTab==='saved',onPage:p=>{savedPage=p;load();},onCount:n=>{$('#bidCount').textContent=n;$('#bidCountLabel').textContent=tr('saved vehicles · private to you','véhicules enregistrés · privés');$('#savedTab').textContent=tr('Saved Vehicles')+' ('+n+')';}});return;}
   const [data,wins,removals,results,savedCount]=await Promise.all([
    all('bids','id,status,vehicle_id,maximum_bid_usd,created_at,updated_at,vehicles(id,title,auction_house,starting_bid_usd,bidding_closes_at,status,is_demo,auction_starts_at,registration_number,vin,photo_url)',q=>q.eq('user_id',u.id).order('updated_at',{ascending:false}).order('id')),
    all('auction_wins','vehicle_id,bid_id,confirmed_at,winning_bid_usd',q=>q.order('vehicle_id')),
    all('auction_bid_removals','bid_id,removed_at',q=>q.order('removed_at',{ascending:false}).order('id')),
    all('auction_vehicle_results','vehicle_id,winner_confirmed',q=>q.order('vehicle_id')),
    db.from('saved_vehicles').select('vehicle_id',{count:'exact',head:true}).eq('user_id',u.id).is('removed_at',null)
   ]);
   const inventory=await V.catalogMap(data.map(b=>b.vehicle_id));
   if(version!==loadVersion)return;
   const winMap=new Map(wins.map(w=>[w.bid_id,w])),resultMap=new Map(results.map(r=>[r.vehicle_id,r.winner_confirmed]));
   const latest=new Map();for(const r of removals)if(!latest.has(r.bid_id)||Date.parse(r.removed_at)>Date.parse(latest.get(r.bid_id)))latest.set(r.bid_id,r.removed_at);
   const visible=data.filter(b=>winMap.has(b.id)||!latest.has(b.id)||Date.parse(b.updated_at)>Date.parse(latest.get(b.id)));
   const nonWon=visible.filter(b=>!winMap.has(b.id)),wonBids=visible.filter(b=>winMap.has(b.id)),shown=selectedTab==='won'?wonBids:nonWon;
   $('#bidsTab').textContent=tr('My Bids')+' ('+nonWon.length+')';$('#wonTab').textContent=tr('Won Vehicles')+' ('+wonBids.length+')';if(!savedCount.error)$('#savedTab').textContent=tr('Saved Vehicles')+' ('+(savedCount.count||0)+')';
   $('#bidCount').textContent=shown.length;$('#bidCountLabel').textContent=selectedTab==='won'?tr('confirmed wins · private to you and BEST CAR STAR','véhicules remportés · privés'):tr('bids · private to you and BEST CAR STAR');
   list.innerHTML=shown.length?shown.map(b=>{
    const win=winMap.get(b.id),won=!!win,v=V.mergeDb(b.vehicles||{id:b.vehicle_id,title:b.vehicle_id,status:'closed',is_demo:false},inventory),open=!won&&openVehicle(v),withdrawn=b.status==='withdrawn',lost=!won&&!withdrawn&&resultMap.get(b.vehicle_id)===true,canRemove=!won&&(withdrawn||!open);
    const state=won?tr('Won','Remportée'):withdrawn?tr('Withdrawn','Retirée'):open?tr('Active','Active'):tr('Closed','Clôturée');
    const result=won?tr(v.is_demo?'Demo win':'Win confirmed',v.is_demo?'Gain de démonstration':'Gain confirmé'):withdrawn?tr('Not participating','Non participant'):lost?tr('Unsuccessful','Non remportée'):open?tr('Pending'):tr('Awaiting result','En attente du résultat');
    const openLink=open?'/auction/?vehicle='+encodeURIComponent(b.vehicle_id):'';
    return `<article class="bid-card auction-row"><div class="vehicle-overview"><div class="vehicle-thumb">${V.imageHTML(v)}</div><div class="vehicle-identity"><div>${v.is_demo?'<span class="tag">'+esc(tr('DEMO','DÉMO'))+'</span> ':''}${V.logo(v)}</div>${openLink?'<a class="vehicle-title" href="'+openLink+'"><h2 data-raw>'+esc(v.title)+'</h2></a>':'<h2 data-raw>'+esc(v.title)+'</h2>'}${V.plate(v)}<p class="vehicle-meta-line"><b>${esc(tr('Vehicle ID'))}:</b> <span data-raw>${esc(v.id)}</span></p><p class="vehicle-meta-line"><b>VIN:</b> <span data-raw>${esc(V.vin(v))}</span></p><p class="vehicle-meta-line" data-raw>${esc(V.source(v))}</p></div></div>
    ${V.countdown({...v,bidStatus:v.status},v.is_demo)}<div class="vehicle-meta-line">${U.icon('calendar')} <b>${esc(tr('Auction Date'))}:</b> ${esc(date(V.auctionDate(v)))}</div><div class="vehicle-meta-line">${U.icon('calendar')} <b>${esc(tr('Bidding Deadline'))}:</b> ${esc(date(v.bidding_closes_at))}</div>
    <div class="bid-status-grid"><div><span>${esc(tr('Bid status','État de l’enchère'))}</span><strong class="${withdrawn?'muted':open?'access-active':''}">${esc(state)}</strong></div><div class="${won?'result-won':lost?'result-lost':''}"><span>${esc(tr('Auction result','Résultat de l’enchère'))}</span><strong>${won?U.icon('trophy')+' ':''}${esc(result)}</strong></div></div>
    <div class="price-line"><span>${esc(tr('Starting price'))}</span><strong>${U.positive(v.starting_bid_usd)?money(v.starting_bid_usd):'N:A'} <small>USD</small></strong></div><div class="price-line maximum"><span>${esc(tr('Your maximum bid','Votre enchère maximale'))}</span><strong>${money(b.maximum_bid_usd)} <small>USD</small></strong></div>
    ${won?`<div class="price-line"><span>${esc(tr('Winning Bid','Enchère gagnante'))}</span><strong>${money(win.winning_bid_usd??b.maximum_bid_usd)} <small>USD</small></strong></div>`:''}
    <div class="bid-controls" style="margin-top:13px">${open?(canBid?`<details class="edit-panel"><summary class="button primary">${esc(withdrawn?tr('Resubmit bid','Soumettre à nouveau'):tr('Edit bid','Modifier l’enchère'))}</summary><form class="edit-bid" data-vehicle="${esc(v.id)}"><label for="amount-${esc(b.id)}">${esc(tr('New maximum (USD)','Nouveau maximum (USD)'))}</label><div class="edit-row"><input id="amount-${esc(b.id)}" type="number" step="0.01" min="${Number(v.starting_bid_usd)}" value="${Number(b.maximum_bid_usd)}" required><button class="button primary">${esc(tr('Review','Vérifier'))}</button></div><p class="form-message" hidden></p></form></details>`:`<button type="button" class="button locked-bid">${esc(tr('Request Approval'))}</button>`):''}
    ${open&&!withdrawn?`<button class="button danger-outline withdraw-bid" data-id="${esc(b.id)}" data-vehicle="${esc(v.id)}" data-amount="${Number(b.maximum_bid_usd)}">${esc(tr('Withdraw bid','Retirer l’enchère'))}</button>`:''}
    ${canRemove?`<button type="button" class="button danger-outline remove-bid" data-bid="${esc(b.id)}">${U.icon('trash')}${esc(tr('Remove Vehicle'))}</button>`:''}</div>
    ${won?`<p class="closed-note">${esc(tr('Confirmed by admin','Confirmé par l’administrateur'))} · ${esc(date(win.confirmed_at))}. ${esc(tr('Contact the admin on WhatsApp for purchase details.','Contactez l’administrateur via WhatsApp pour les détails de l’achat.'))}</p>`:!open?`<p class="closed-note">${esc(tr('Editing and withdrawal are closed.','La modification et le retrait de l’enchère sont clôturés.'))}</p>`:''}
    <div class="row-foot"><span>${esc(tr('Updated','Mis à jour'))} ${esc(date(b.updated_at))}</span>${v.is_demo?'<span class="tag">'+esc(tr('DEMO · No purchase commitment','DÉMO · Aucun engagement d’achat'))+'</span>':''}</div></article>`;
   }).join(''):`<div class="empty-state"><h2>${esc(selectedTab==='won'?tr('No confirmed wins yet','Aucun véhicule remporté pour le moment'):tr('No bids here yet','Aucune enchère ici'))}</h2><p>${esc(selectedTab==='won'?tr('Vehicles appear here after BEST CAR STAR confirms that you won.','Les véhicules apparaissent ici après confirmation par BEST CAR STAR.'):tr('Your bidding history appears here. Confirmed wins are in Won Vehicles.','Votre historique s’affiche ici. Les gains confirmés sont dans Véhicules remportés.'))}</p><a class="button primary" href="/auction/">${esc(tr('Browse vehicles'))}</a></div>`;
   V.bindImages(list);
   list.querySelectorAll('.locked-bid').forEach(b=>b.onclick=()=>requestAccess(user));
   list.querySelectorAll('.withdraw-bid').forEach(button=>button.onclick=async()=>{button.disabled=true;try{if(!await reviewBid(button.dataset.vehicle,Number(button.dataset.amount),true))return;await withdrawBid(button.dataset.id);message(msg,tr('Bid withdrawn. It remains in your history and is excluded from active bidding.','Enchère retirée. Elle reste dans l’historique et ne participe plus aux enchères actives.'));await load();}catch(err){message(msg,friendly(err),true);}finally{button.disabled=false;}});
   list.querySelectorAll('.remove-bid').forEach(button=>button.onclick=async()=>{if(!await U.confirmDialog({title:tr('Remove Vehicle'),question:tr('Remove this vehicle from My Bids?','Retirer ce véhicule de Mes enchères ?'),confirm:tr('Remove Vehicle'),kind:'danger',symbol:'trash'}))return;button.disabled=true;try{await removeBid(button.dataset.bid);message(msg,tr('Vehicle removed.','Véhicule retiré.'));await load();}catch(e){message(msg,friendly(e),true);button.disabled=false;}});
   list.querySelectorAll('form').forEach(f=>f.onsubmit=async e=>{e.preventDefault();const m=f.querySelector('.form-message');setBusy(f,true);try{const amount=Number(f.querySelector('input').value);if(!await reviewBid(f.dataset.vehicle,amount))return;const saved=await saveBid(f.dataset.vehicle,amount);message(msg,tr(saved.is_demo?'Demo bid saved':'Pre-bid saved',saved.is_demo?'Enchère de démonstration enregistrée':'Pré-enchère enregistrée')+': '+money(saved.maximum_bid_usd)+'.');await load();}catch(err){message(m,friendly(err),true);}finally{setBusy(f,false);}});
  }catch(err){if(version===loadVersion){list.replaceChildren();message(msg,friendly(err),true);}}
 }
 $('#biddingAccess').onclick=()=>canBid?location.assign('/auction/'):requestAccess(user);$('#requestAccess').onclick=()=>requestAccess(user);$('#refreshBids').onclick=load;
 for(const name of ['bids','saved','won'])$('#'+name+'Tab').onclick=()=>{selectedTab=name;for(const n of ['bids','saved','won']){$('#'+n+'Tab').classList.toggle('primary',n===name);$('#'+n+'Tab').setAttribute('aria-selected',String(n===name));}$('#bidList').setAttribute('aria-labelledby',name+'Tab');load();};
 $('#logout').onclick=async()=>{const {error}=await db.auth.signOut({scope:'local'});if(error)message(msg,friendly(error),true);else{sessionStorage.removeItem('bcs-pending-vehicle');sessionStorage.removeItem('bcs-pending-amount');goLogin();}};
 load();
}
