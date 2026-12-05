import {decorateSaved,saveVehicle} from './saved.js';
import {db,currentUser,saveBid,message,friendly,money,reviewBid,biddingEnabled,requestAccess,ensureProfile,tr} from './client.js';
let user=null;
const login=document.getElementById('clientLogin');
const renderLogin=u=>{user=u;login.textContent=u?tr('My account'):tr('Client login');login.href=u?'/auction/account/':'/auction/login/';};
currentUser().then(renderLogin);
db.auth.onAuthStateChange((_event,session)=>renderLogin(session?.user||null));
window.BCSAccounts={
 async decorate(button){if(button.disabled)return;button.style.background='';button.removeAttribute('aria-disabled');button.textContent=tr('Submit pre-bid · approval required','Soumettre une pré-enchère · autorisation requise');try{const u=await currentUser();const active=await biddingEnabled(u);if(active){button.style.background='';button.removeAttribute('aria-disabled');button.textContent=tr('Review pre-bid','Vérifier la pré-enchère');}}catch(e){}},
 async sampleRequest(status){try{const u=await currentUser();if(await biddingEnabled(u)){message(status,tr('Your bidding access is active. You can submit a pre-bid while this listing is open; it will be saved for BEST CAR STAR admin review, not sent to the auction house.','Votre accès aux enchères est actif. Vous pouvez soumettre une pré-enchère tant que cette annonce est ouverte ; elle sera enregistrée pour examen par l’administrateur BEST CAR STAR et ne sera pas transmise à la maison de vente.'));return;}await requestAccess(u);}catch(e){message(status,friendly(e),true);}},
 async request(){await requestAccess(await currentUser());},
 async submit(vehicle,amount,button,status){button.disabled=true;try{
 user=await currentUser();
 if(!user){sessionStorage.setItem('bcs-pending-vehicle',vehicle.id);sessionStorage.setItem('bcs-pending-amount',String(amount));await requestAccess(null);return;}
 await ensureProfile(user);if(!await biddingEnabled(user)){await requestAccess(user);return;}
 if(!await reviewBid(vehicle.id,amount,false,vehicle))return;
 const saved=await saveBid(vehicle.id,amount,vehicle);
 const demo=saved.is_demo&&!vehicle.sample;
 message(status,tr(demo?'Demo bid saved':'Pre-bid saved',demo?'Enchère de démonstration enregistrée':'Pré-enchère enregistrée')+': '+money(saved.maximum_bid_usd)+tr('. View or update it in My Bids.','. Retrouvez-la dans Mes enchères.'));
 sessionStorage.removeItem('bcs-pending-vehicle');sessionStorage.removeItem('bcs-pending-amount');
 }catch(e){message(status,friendly(e),true);}finally{button.disabled=false;status.classList.add('show');}},
 async vehicles(){const {data,error}=await db.from('vehicles').select('id,starting_bid_usd,bidding_closes_at,status,is_demo,auction_starts_at,registration_number,vin,photo_url');if(error)throw error;return data;}
};
window.dispatchEvent(new Event('bcs-accounts-ready'));
window.BCSSaved={decorate:decorateSaved,save:saveVehicle};
window.dispatchEvent(new Event('bcs-saved-ready'));
