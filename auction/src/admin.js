import {db,esc,money,date,friendly,tr} from './client.js';
const $=id=>document.getElementById(id),U=window.BCSUI,V=window.BCSVehicles;
let vehicles=[],bids=[],profiles=[],access=[],wins=[],archives=[],removals=[],removedSaved=[],winnerHistory=[],inventory=new Map(),view='overview',archiveView='active',generation=0,sortMode='upcoming',lastUpdated=null;
const expanded=new Set(),expandedClients=new Set();
const adminLabels={overview:['chart','Auction Overview','Clients and their confidential maximum bids, in one place.'],vehicles:['car','Bids by Vehicle','Vehicle-level bidding summary and winner selection.','Récapitulatif des enchères par véhicule et sélection du gagnant.'],clients:['users','Clients & Bidding Access','Manage client accounts, bidding permissions and bid history.','Gérez les comptes, les autorisations et l’historique des enchères.']};
const e=esc,icon=U.icon;
function notice(text,error=false){$('message').textContent=text;$('message').hidden=!text;$('message').classList.toggle('error',error);$('message').setAttribute('role',error?'alert':'status');}
function clear(){generation++;vehicles=[];bids=[];profiles=[];access=[];wins=[];archives=[];removals=[];removedSaved=[];winnerHistory=[];inventory=new Map();$('dashboard').hidden=true;$('results').replaceChildren();$('stats').replaceChildren();$('bidSummary').replaceChildren();$('refresh').hidden=true;for(const n of Object.keys(adminLabels))$(n+'Tab').hidden=true;$('publicLink').hidden=false;}
async function all(table,columns,order,condition){let rows=[];for(let start=0;;start+=500){let q=db.from(table).select(columns).order(order);if(condition)q=condition(q);const {data,error}=await q.range(start,start+499);if(error)throw error;rows.push(...data);if(data.length<500)return rows;}}
function archived(v){return archives.find(a=>a.vehicle_id===v.id&&!a.restored_at);}
function isOpen(v){return v?.status==='open'&&Date.parse(v?.bidding_closes_at)>Date.now();}
function isClosed(v){return v?.status==='closed'||v?.status==='open'&&Date.parse(v?.bidding_closes_at)<=Date.now();}
function client(b){return profiles.find(p=>p.user_id===b.user_id)||{full_name:'',user_id:b.user_id,company:'',phone:''};}
function clientName(b){return client(b).full_name||tr('Name not provided','Nom non renseigné');}
function vehicleById(id){return vehicles.find(v=>v.id===id);}
function latestRemoval(b){return removals.filter(r=>r.bid_id===b.id).reduce((latest,r)=>!latest||Date.parse(r.removed_at)>Date.parse(latest.removed_at)?r:latest,null);}
function visibleRemoved(b){const r=latestRemoval(b);return r&&Date.parse(r.removed_at)>=Date.parse(b.updated_at)&&!wins.some(w=>w.bid_id===b.id);}
function removedMarker(b){const r=latestRemoval(b);if(!r)return '';const current=visibleRemoved(b),history=removals.filter(x=>x.bid_id===b.id).sort((a,c)=>Date.parse(c.removed_at)-Date.parse(a.removed_at));return '<small class="removed-marker">'+icon('trash')+e(current?tr('Removed by customer','Retiré par le client'):tr('Previously removed','Précédemment retiré'))+'</small><small>'+e(date(r.removed_at))+(r.maximum_bid_usd!=null?' · '+e(money(r.maximum_bid_usd)):'')+'</small>'+(history.length>1?'<details><summary>'+e(tr('Removal history','Historique des retraits'))+' ('+history.length+')</summary>'+history.map(x=>'<small>'+e(date(x.removed_at))+' · '+e(money(x.maximum_bid_usd))+'</small>').join('')+'</details>':'');}
const vBids=v=>bids.filter(b=>b.vehicle_id===v.id);
const activeBids=bs=>bs.filter(b=>b.status==='active');
function highest(bs){const a=activeBids(bs);return a.length?Math.max(...a.map(b=>Number(b.maximum_bid_usd))):null;}
function result(b,v){const winner=wins.find(w=>w.vehicle_id===v?.id);if(winner?.bid_id===b.id)return ['won',tr('Win confirmed','Gain confirmé')];if(b.status==='withdrawn')return ['withdrawn',tr('Withdrawn','Retirée')];if(winner)return ['closed',tr('Unsuccessful','Non remportée')];if(isOpen(v))return ['active',tr('Active','Active')];return ['closed',tr('Awaiting result','En attente du résultat')];}
function resultMarkup(b,v){const [kind,label]=result(b,v);return '<span class="inline-status '+kind+'">'+(kind==='won'?icon('trophy'):'')+e(label)+'</span>';}
function compareDates(a,b,mode=sortMode){const x=Date.parse(V.auctionDate(a)),y=Date.parse(V.auctionDate(b));if(!Number.isFinite(x))return Number.isFinite(y)?1:String(a.id).localeCompare(String(b.id));if(!Number.isFinite(y))return -1;if(mode==='desc')return y-x;if(mode==='asc')return x-y;const now=Date.now(),f1=x>=now,f2=y>=now;if(f1!==f2)return f1?-1:1;return f1?x-y:y-x;}
function dateCell(v){const d=V.auctionDate(v);if(!d||!Number.isFinite(Date.parse(d)))return '<td class="date-cell">N:A</td>';const s=new Date(d),time=new Intl.DateTimeFormat(U.locale,{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(s);return '<td class="date-cell"><strong>'+e(U.localDate(d))+'</strong><small>'+e(time)+' KST</small></td>';}
function auctionDateHeader(){const dir=sortMode==='desc'?'descending':sortMode==='asc'?'ascending':'none';return '<th aria-sort="'+dir+'"><button class="sort-date" type="button" data-sort-date>'+e(tr('Auction Date'))+' <span aria-hidden="true">'+(sortMode==='desc'?'↓':sortMode==='asc'?'↑':'↕')+'</span></button></th>';}
function rowState(v){return v.status==='withdrawn'?tr('Withdrawn','Retiré'):v.status==='draft'?tr('Draft','Brouillon'):isOpen(v)?tr('Bidding open','Enchères ouvertes'):tr('Bidding closed');}
function filteredVehicles(){const house=$('filter').value,type=$('auctionType').value;return vehicles.filter(v=>(house==='all'||v.auction_house===house)&&(type==='all'||v.is_demo===(type==='demo')));}
function matches(...values){const q=$('search').value.trim().toLocaleLowerCase();return !q||values.some(x=>String(x??'').toLocaleLowerCase().includes(q));}
async function load(){
 clear();const token=generation;$('refresh').disabled=true;notice(tr('Checking administrator access…'));
 try{
  const {data:{user},error}=await db.auth.getUser();if(token!==generation)return;
  if(error||!user){$('login').hidden=false;$('logout').hidden=true;notice(tr('Log in with your administrator account.','Connectez-vous avec votre compte administrateur.'));return;}
  $('login').hidden=true;$('logout').hidden=false;
  const {data:admin,error:ae}=await db.from('auction_admins').select('user_id').eq('user_id',user.id).maybeSingle();if(ae)throw ae;
  if(!admin){notice(tr('This account does not have administrator access. Contact BEST CAR STAR or log out to use another account.','Ce compte ne dispose pas des droits administrateur. Contactez BEST CAR STAR ou déconnectez-vous pour utiliser un autre compte.'),true);return;}
  const data=await Promise.all([
   all('vehicles','id,title,auction_house,starting_bid_usd,bidding_closes_at,status,is_demo,auction_starts_at,registration_number,vin,photo_url','id'),
   all('bids','id,status,user_id,vehicle_id,maximum_bid_usd,created_at,updated_at','id'),
   all('profiles','user_id,full_name,company,phone,created_at','user_id'),
   all('bidding_access','user_id,enabled,updated_at','user_id'),
   all('auction_wins','vehicle_id,bid_id,confirmed_at,winning_bid_usd,selected_client_name,selected_by','vehicle_id'),
   all('auction_vehicle_archives','id,vehicle_id,archived_at,archived_by,restored_at,restored_by,vehicle_snapshot','id'),
   all('auction_bid_removals','id,bid_id,removed_at,maximum_bid_usd,bid_status','id'),
   all('saved_vehicles','user_id,vehicle_id,summary,removed_at','vehicle_id',q=>q.not('removed_at','is',null)),
   all('auction_winner_history','vehicle_id,bid_id,winning_bid_usd,selected_client_name,action,event_at','event_at')
  ]);
  if(token!==generation)return;[vehicles,bids,profiles,access,wins,archives,removals,removedSaved,winnerHistory]=data;
  inventory=await V.catalogMap(vehicles.map(v=>v.id));if(token!==generation)return;
  vehicles=vehicles.map(v=>V.mergeDb(v,inventory,archived(v)||archives.filter(a=>a.vehicle_id===v.id).sort((a,b)=>Date.parse(b.archived_at)-Date.parse(a.archived_at))[0]));
  const {data:contact,error:ce}=await db.from('auction_contact').select('whatsapp_number').eq('id',1).single();if(ce)throw ce;if(token!==generation)return;
  $('adminWhatsApp').value=contact.whatsapp_number?('+'+contact.whatsapp_number):'';
  const houses=[...new Set(vehicles.map(v=>v.auction_house))].sort();const selected=$('filter').value;
  $('filter').replaceChildren(new Option(tr('All auctions'),'all'),...houses.map(h=>new Option(h==='Others'?tr('Others'):h,h)));if(houses.includes(selected))$('filter').value=selected;
  lastUpdated=new Date();$('dashboard').hidden=false;$('refresh').hidden=false;
  for(const n of Object.keys(adminLabels))$(n+'Tab').hidden=false;$('publicLink').hidden=true;notice('');render();
 }catch(err){if(token===generation){clear();notice(tr('Could not load dashboard: ','Impossible de charger le tableau de bord : ')+friendly(err),true);$('refresh').hidden=false;}}
 finally{$('refresh').disabled=false;}
}
function render(){
 const [sym,label,desc,descFr]=adminLabels[view];document.querySelector('main').dataset.section=view;
 $('pageTitle').innerHTML=icon(sym)+e(tr(label));$('pageDescription').textContent=tr(desc,descFr);
 for(const [name,[sym,label]] of Object.entries(adminLabels)){const button=$(name+'Tab');button.innerHTML=icon(sym)+e(tr(label));button.setAttribute('aria-pressed',String(name===view));}
 $('overviewPanel').hidden=view!=='overview';$('toolbar').hidden=view==='overview';$('archiveTabs').hidden=view!=='vehicles';$('auctionType').parentElement.hidden=view==='clients';
 $('search').placeholder=view==='clients'?tr('Search client, company or vehicle…','Rechercher un client, une société ou un véhicule…'):tr('Search by vehicle ID, name, or client…');
 $('updated').textContent=lastUpdated?tr('Last refreshed: ','Dernière actualisation : ')+date(lastUpdated)+'  |  '+tr('Total vehicles: ','Nombre de véhicules : ')+vehicles.length:'';
 $('stats').innerHTML=[['car',tr('Vehicles','Véhicules'),vehicles.length],['chart',tr('Saved bids','Enchères enregistrées'),activeBids(bids).length],['users',tr('Client profiles','Profils clients'),profiles.length]].map(([sym,label,n])=>'<div class="stat"><span>'+icon(sym)+e(label)+'</span><strong>'+n.toLocaleString(U.locale)+'</strong></div>').join('');
 if(view==='overview'){renderSummary();$('results').replaceChildren();return;}
 if(view==='clients'){renderClients();return;}
 renderVehicles();
}
function renderSummary(){
 const rows=vehicles.filter(v=>vBids(v).length).sort((a,b)=>compareDates(a,b)).map(v=>{
  const vb=vBids(v),max=highest(vb),bidders=vb.slice().sort((a,b)=>Number(b.maximum_bid_usd)-Number(a.maximum_bid_usd));
  const withdrawn=vb.filter(b=>b.status==='withdrawn').length,removed=vb.filter(visibleRemoved).length;
  return '<tr>'+dateCell(v)+'<td><strong data-raw>'+e(v.id)+'</strong><small>'+e(v.is_demo?tr('DEMO','DÉMO'):tr('REAL AUCTION','ENCHÈRE RÉELLE'))+'</small></td><td data-raw>'+e(v.title)+'</td><td><strong>'+e(max===null?'N:A':money(max))+'</strong><small>'+withdrawn+' '+e(tr('withdrawn','retirée(s)'))+' · '+removed+' '+e(tr('removed','masquée(s)'))+'</small></td><td>'+(bidders.length?bidders.map(b=>'<div data-customer><strong>'+e(clientName(b))+'</strong><small>'+e(client(b).company||'')+' · '+e(money(b.maximum_bid_usd))+' · '+e(b.status==='active'?tr('Active','Active'):tr('Withdrawn','Retirée'))+(visibleRemoved(b)?' · '+e(tr('Removed by customer','Retirée par le client')):'')+'</small></div>').join(''):'—')+'</td></tr>';
 }).join('');
 $('bidSummary').innerHTML=rows?'<div class="table-wrap"><table><thead><tr>'+auctionDateHeader()+'<th>'+e(tr('Vehicle ID'))+'</th><th>'+e(tr('Vehicle Name','Nom du véhicule'))+'</th><th>'+e(tr('Highest Bid (USD)','Enchère la plus élevée (USD)'))+'</th><th>'+e(tr('Clients and bids','Clients et enchères'))+'</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<p class="empty">'+e(tr('No bids have been submitted yet.','Aucune enchère n’a encore été soumise.'))+'</p>';
}
function renderVehicles(){
 const vs=filteredVehicles();const act=vs.filter(v=>!archived(v)),arc=vs.filter(v=>archived(v));
 $('activeTab').innerHTML=e(tr('Active Vehicles','Véhicules actifs'))+' ('+act.length+')';$('archivedTab').innerHTML=icon('archive')+e(tr('Archived Vehicles','Véhicules archivés'))+' ('+arc.length+')';
 for(const name of ['active','archived']){$(name+'Tab').classList.toggle('primary',archiveView===name);$(name+'Tab').setAttribute('aria-pressed',String(archiveView===name));}
 const shown=(archiveView==='active'?act:arc).filter(v=>matches(v.id,v.title,v.auction_house,V.registration(v),V.vin(v))||vBids(v).some(b=>matches(clientName(b),client(b).company,client(b).phone)));
 $('results').innerHTML=shown.length?shown.sort((a,b)=>compareDates(a,b)).map(v=>{
  const vb=vBids(v).sort((a,b)=>Number(b.maximum_bid_usd)-Number(a.maximum_bid_usd)),max=highest(vb),winner=wins.find(w=>w.vehicle_id===v.id),selected=winner&&bids.find(b=>b.id===winner.bid_id),arc=archived(v);
  const canArchive=!(isOpen(v)&&activeBids(vb).length);
  const name=winner?.selected_client_name||(selected?clientName(selected):tr('Name not provided','Nom non renseigné')),winning=winner?.winning_bid_usd??selected?.maximum_bid_usd;
  return `<article class="admin-vehicle" data-vehicle-card="${e(v.id)}"><div class="admin-vehicle-row"><div class="admin-car">${V.imageHTML(v)}<div class="vehicle-identity"><span class="tag">${e(v.is_demo?tr('DEMO','DÉMO'):tr('REAL AUCTION','ENCHÈRE RÉELLE'))}</span><h2 data-raw>${e(v.title)}</h2><p class="status house-line"><span data-raw>${e(v.id)}</span> · ${V.logo(v)} <span data-raw>${e(v.auction_house)}</span></p>${V.plate(v)}<p class="status">VIN: <span data-raw>${e(V.vin(v))}</span></p><p class="status">${icon('calendar')} ${e(tr('Auction Date'))}: ${e(date(V.auctionDate(v)))}</p><p class="status">${icon('calendar')} ${e(tr('Bidding Deadline'))}: ${e(date(v.bidding_closes_at))}</p>${V.countdown({...v,bidStatus:v.status},v.is_demo)}</div></div>
    <div class="admin-winner">${winner?`<div class="winner-box selected"><h3>${icon('trophy')}${e(tr('Selected Winner','Gagnant sélectionné'))}</h3><div class="winner-client">${e(tr('Client','Client'))}: <strong data-customer>${e(name)}</strong></div><div class="winner-amount">${e(tr('Winning Bid','Enchère gagnante'))}<strong>${winning==null?'N:A':e(money(winning))}</strong></div></div>`:`<div class="winner-box no-winner">${icon('trophy')}<strong>${e(tr('No Winner Selected','Aucun gagnant sélectionné'))}</strong></div>`}</div>
    <div class="admin-actions"><p class="status">${vb.length} ${e(tr(vb.length===1?'bid':'bids',vb.length===1?'enchère':'enchères'))} · ${e(tr('Highest Maximum Bid','Enchère maximale la plus élevée'))}</p><strong class="highest-bid">${max===null?'—':e(money(max))}</strong><div class="action-buttons"><button type="button" class="button view-bids" data-vehicle="${e(v.id)}" aria-expanded="${expanded.has(v.id)}">${icon('eye')}${e(expanded.has(v.id)?tr('Hide bids','Masquer les enchères'):tr('View Bids','Voir les enchères'))}</button>${arc?`<button type="button" class="button restore-outline restore-vehicle" data-archive="${e(arc.id)}" data-vehicle="${e(v.id)}">${icon('restore')}${e(tr('Restore Vehicle','Restaurer le véhicule'))}</button>`:`<button type="button" class="button archive-outline archive-vehicle" data-vehicle="${e(v.id)}" ${canArchive?'':'disabled title="'+e(tr('Active bids must end or be withdrawn before archiving.','Les enchères actives doivent se terminer ou être retirées avant archivage.'))+'"'}>${icon('archive')}${e(tr('Archive Vehicle','Archiver le véhicule'))}</button>`}</div>${arc?`<div class="archive-date">${icon('archive')} ${e(tr('Archived','Archivé'))}: ${e(date(arc.archived_at))}</div>`:!canArchive?`<small class="status">${e(tr('Active bids prevent archiving.','Les enchères actives empêchent l’archivage.'))}</small>`:''}</div></div>${expanded.has(v.id)?`<div class="admin-bid-detail">${bidDetails(v,vb)}${winnerAudit(v)}</div>`:''}</article>`;
 }).join(''):'<p class="empty">'+e(tr('No vehicles match these filters.','Aucun véhicule ne correspond à ces filtres.'))+'</p>';
 V.bindImages($('results'));
}
function winnerControl(v,b){const winner=wins.find(w=>w.vehicle_id===v.id);if(winner?.bid_id===b.id)return '<strong class="inline-status won">'+icon('trophy')+e(tr(v.is_demo?'Demo win confirmed':'Win confirmed',v.is_demo?'Gain de démonstration confirmé':'Gain confirmé'))+'</strong><br><button type="button" class="button win-action" data-remove="true" data-bid="'+e(b.id)+'" data-vehicle="'+e(v.id)+'">'+e(tr('Undo confirmation','Annuler la confirmation'))+'</button>';
 if(b.status!=='active')return e(tr('Withdrawn','Retirée'));if(!isClosed(v))return e(tr('Awaiting auction close','En attente de la clôture'));
 return '<button type="button" class="button win-action" data-bid="'+e(b.id)+'" data-vehicle="'+e(v.id)+'">'+e(winner?tr('Change winner','Changer le gagnant'):tr(v.is_demo?'Confirm demo win':'Confirm win',v.is_demo?'Confirmer le gain de démonstration':'Confirmer le gain'))+'</button>';
}
function bidDetails(v,vb){return vb.length?'<div class="table-wrap"><table><thead><tr><th>'+e(tr('Client','Client'))+'</th><th>'+e(tr('Company / phone','Société / téléphone'))+'</th><th>'+e(tr('Maximum (USD)','Maximum (USD)'))+'</th><th>'+e(tr('Bid status','État de l’enchère'))+'</th><th>'+e(tr('Last updated','Dernière mise à jour'))+'</th><th>'+e(tr('Auction result','Résultat de l’enchère'))+'</th></tr></thead><tbody>'+vb.map(b=>{const p=client(b);return '<tr><td data-customer><strong>'+e(clientName(b))+'</strong>'+removedMarker(b)+'</td><td data-customer>'+e(p.company||'—')+'<small>'+e(p.phone||'—')+'</small></td><td><strong>'+e(money(b.maximum_bid_usd))+'</strong></td><td>'+resultMarkup(b,v)+'</td><td>'+e(date(b.updated_at))+'<small>'+e(tr('Submitted','Soumise'))+': '+e(date(b.created_at))+'</small></td><td>'+winnerControl(v,b)+'</td></tr>';}).join('')+'</tbody></table></div>':'<p class="empty">'+e(tr('No bids saved for this vehicle.','Aucune enchère enregistrée pour ce véhicule.'))+'</p>';}
function winnerAudit(v){const history=winnerHistory.filter(row=>row.vehicle_id===v.id);if(!history.length)return '';return '<details style="margin-top:12px"><summary>'+e(tr('Winner selection history','Historique de sélection du gagnant'))+'</summary><div class="table-wrap"><table><thead><tr><th>'+e(tr('Date','Date'))+'</th><th>'+e(tr('Client','Client'))+'</th><th>'+e(tr('Winning Bid','Enchère gagnante'))+'</th><th>'+e(tr('Action','Action'))+'</th></tr></thead><tbody>'+history.map(row=>'<tr><td>'+e(date(row.event_at))+'</td><td data-customer>'+e(row.selected_client_name||tr('Name not provided','Nom non renseigné'))+'</td><td>'+e(money(row.winning_bid_usd))+'</td><td>'+e(row.action==='selected'?tr('Selected','Sélectionné'):tr('Revoked','Révoqué'))+'</td></tr>').join('')+'</tbody></table></div></details>';}
function renderClients(){
 const allowedIds=new Set(filteredVehicles().map(v=>v.id));
 const ps=profiles.filter(p=>matches(p.full_name,p.company,p.phone,p.user_id)||bids.some(b=>b.user_id===p.user_id&&matches(b.vehicle_id,vehicleById(b.vehicle_id)?.title)));
 $('results').innerHTML=ps.length?'<div class="table-wrap"><table><thead><tr><th>'+e(tr('Client','Client'))+'</th><th>'+e(tr('Company','Société'))+'</th><th>'+e(tr('Phone','Téléphone'))+'</th><th>'+e(tr('Saved bids','Enchères enregistrées'))+'</th><th>'+e(tr('Joined','Inscription'))+'</th><th>'+e(tr('Bidding privileges','Autorisation d’enchérir'))+'</th><th>'+e(tr('History','Historique'))+'</th></tr></thead><tbody>'+ps.map(p=>{
  const bs=bids.filter(b=>b.user_id===p.user_id&&allowedIds.has(b.vehicle_id)),enabled=access.some(a=>a.user_id===p.user_id&&a.enabled),saved=removedSaved.filter(s=>s.user_id===p.user_id);
  return `<tr><td data-customer><strong class="client-row-header">${e(p.full_name||tr('Name not provided','Nom non renseigné'))}</strong><small>${e(p.user_id)}</small></td><td data-customer>${e(p.company||'—')}</td><td data-customer>${e(p.phone||'—')}</td><td>${bs.length}${bs.some(visibleRemoved)?'<small class="removed-marker">'+bs.filter(visibleRemoved).length+' '+e(tr('removed','retirée(s)'))+'</small>':''}</td><td>${e(date(p.created_at))}</td><td><span class="inline-status ${enabled?'active':'withdrawn'}">${e(enabled?tr('Active','Actif'):tr('Inactive','Inactif'))}</span><br><button type="button" class="button access-toggle" data-user="${e(p.user_id)}" data-enable="${!enabled}">${e(enabled?tr('Deactivate','Désactiver'):tr('Activate','Activer'))}</button></td><td><button type="button" class="button client-history" data-user="${e(p.user_id)}" aria-expanded="${expandedClients.has(p.user_id)}">${icon('eye')}${e(tr('View bids','Voir les enchères'))}</button></td></tr>${expandedClients.has(p.user_id)?'<tr><td colspan="7" class="client-bids">'+clientBidTable(bs,saved)+'</td></tr>':''}`;
 }).join('')+'</tbody></table></div>':'<p class="empty">'+e(tr('No matching client profiles.','Aucun profil client ne correspond.'))+'</p>';
}
function clientBidTable(bs,saved){
 const rows=bs.slice().sort((a,b)=>compareDates(vehicleById(a.vehicle_id)||{id:a.vehicle_id},vehicleById(b.vehicle_id)||{id:b.vehicle_id})).map(b=>{
  const v=vehicleById(b.vehicle_id)||{id:b.vehicle_id,title:b.vehicle_id};return '<tr>'+dateCell(v)+'<td data-raw>'+e(v.id)+'</td><td data-raw>'+e(v.title)+'</td><td>'+e(money(b.maximum_bid_usd))+'</td><td data-customer>'+e(clientName(b))+'</td><td>'+resultMarkup(b,v)+removedMarker(b)+'</td><td>'+e(date(b.updated_at))+'</td></tr>';
 }).join('');
 const sb=saved.length?'<h3 style="margin-top:14px">'+e(tr('Removed saved vehicles','Véhicules enregistrés retirés'))+'</h3><div class="table-wrap"><table><thead><tr><th>'+e(tr('Vehicle ID'))+'</th><th>'+e(tr('Vehicle Name','Nom du véhicule'))+'</th><th>'+e(tr('Starting Price'))+'</th><th>'+e(tr('Removed','Retiré'))+'</th></tr></thead><tbody>'+saved.map(s=>'<tr><td data-raw>'+e(s.vehicle_id)+'</td><td data-raw>'+e(s.summary?.title||s.vehicle_id)+'</td><td>'+e(U.positive(s.summary?.price)?money(s.summary.price):'N:A')+'</td><td>'+e(date(s.removed_at))+'</td></tr>').join('')+'</tbody></table></div>':'';
 return '<h3>'+e(tr('Client bid history','Historique des enchères du client'))+'</h3>'+(rows?'<div class="table-wrap"><table><thead><tr>'+auctionDateHeader()+'<th>'+e(tr('Vehicle ID'))+'</th><th>'+e(tr('Vehicle Name','Nom du véhicule'))+'</th><th>'+e(tr('Highest Bid (USD)','Enchère maximale (USD)'))+'</th><th>'+e(tr('Client','Client'))+'</th><th>'+e(tr('Auction result','Résultat'))+'</th><th>'+e(tr('Last updated','Dernière mise à jour'))+'</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<p>'+e(tr('No bids saved.','Aucune enchère enregistrée.'))+'</p>')+sb;
}
$('contactLabel').innerHTML=icon('whatsapp')+e(tr('Admin WhatsApp'));document.querySelector('.search-icon').innerHTML=icon('search');$('logout').innerHTML=icon('logout')+e(tr('Log out'));
$('loginForm').addEventListener('submit',async ev=>{ev.preventDefault();const button=ev.target.querySelector('button');button.disabled=true;try{const {error}=await db.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});$('password').value='';if(error)throw error;await load();}catch(err){notice(friendly(err),true);}finally{button.disabled=false;}});
$('logout').onclick=async()=>{clear();const {error}=await db.auth.signOut({scope:'local'});if(error){notice(friendly(error),true);return;}$('logout').hidden=true;$('login').hidden=false;notice(tr('Logged out.','Déconnecté.'));};
$('refresh').onclick=load;$('search').oninput=render;$('filter').onchange=render;$('auctionType').onchange=render;
for(const name of Object.keys(adminLabels))$(name+'Tab').onclick=()=>{view=name;render();};
for(const name of ['active','archived'])$(name+'Tab').onclick=()=>{archiveView=name;render();};
db.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){clear();$('login').hidden=false;$('logout').hidden=true;notice(tr('Please log in.','Veuillez vous connecter.'));}});
addEventListener('pagehide',clear);addEventListener('pageshow',ev=>{if(ev.persisted)load();});
$('backToTop').onclick=()=>window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
$('dashboard').addEventListener('click',async ev=>{
 const button=ev.target.closest('button');if(!button)return;
 if(button.matches('[data-sort-date]')){sortMode=sortMode==='asc'?'desc':'asc';render();return;}
 if(button.matches('.view-bids')){const id=button.dataset.vehicle;expanded.has(id)?expanded.delete(id):expanded.add(id);render();return;}
 if(button.matches('.client-history')){const id=button.dataset.user;expandedClients.has(id)?expandedClients.delete(id):expandedClients.add(id);render();return;}
 if(button.matches('.access-toggle')){
  const enabled=button.dataset.enable==='true',id=button.dataset.user,p=profiles.find(x=>x.user_id===id),action=enabled?tr('Activate','Activer'):tr('Deactivate','Désactiver');
  if(!await U.confirmDialog({title:action,question:action+' — '+(p?.full_name||tr('Client','Client'))+'?',body:enabled?tr('Confirm any required deposit externally first. Demo access does not require payment.','Confirmez d’abord tout dépôt requis hors du site. L’accès de démonstration ne nécessite aucun paiement.'):tr('Existing bids remain saved; this blocks new bids and edits.','Les enchères existantes restent enregistrées ; les nouvelles enchères et modifications seront bloquées.'),confirm:action,kind:enabled?'primary':'danger',symbol:'users'}))return;
  button.disabled=true;try{const {error}=await db.from('bidding_access').upsert({user_id:id,enabled},{onConflict:'user_id'}).select('user_id').single();if(error)throw error;await load();notice(enabled?tr('Bidding privileges activated.','Autorisation d’enchérir activée.'):tr('Bidding privileges deactivated.','Autorisation d’enchérir désactivée.'));}catch(err){notice(friendly(err),true);button.disabled=false;}return;
 }
 if(button.matches('.win-action')){
  const b=bids.find(b=>b.id===button.dataset.bid),v=vehicleById(button.dataset.vehicle);if(!b||!v)return;
  const remove=button.dataset.remove==='true',action=remove?tr('Undo confirmation','Annuler la confirmation'):tr('Confirm winner','Confirmer le gagnant');
  if(!await U.confirmDialog({title:action,question:action+' — '+clientName(b)+' · '+v.title+'?',body:remove?tr('The confirmation is removed; the selection history remains.','La confirmation est annulée ; l’historique est conservé.'):tr('Confirm only after checking the auction result. The highest maximum bid alone is not proof of winning.','Confirmez uniquement après avoir vérifié le résultat. L’enchère maximale la plus élevée ne constitue pas une preuve de gain.'),confirm:action,kind:remove?'danger':'primary',symbol:'trophy'}))return;
  button.disabled=true;try{const {error}=await db.rpc('set_auction_winner',{p_vehicle_id:v.id,p_bid_id:remove?null:b.id});if(error)throw error;await load();notice(remove?tr('Win confirmation removed.','Confirmation annulée.'):tr('Win confirmed. The client can see it in Won Vehicles.','Gain confirmé. Le client peut le consulter dans Véhicules remportés.'));}catch(err){notice(friendly(err),true);button.disabled=false;}return;
 }
 if(button.matches('.archive-vehicle,.restore-vehicle')){
  const v=vehicleById(button.dataset.vehicle),restore=button.matches('.restore-vehicle');if(!v)return;
  const title=restore?tr('Restore Vehicle','Restaurer le véhicule'):tr('Archive Vehicle','Archiver le véhicule');
  if(!await U.confirmDialog({title,question:restore?tr('Are you sure you want to restore this vehicle?','Voulez-vous restaurer ce véhicule ?'):tr('Are you sure you want to archive this vehicle?','Voulez-vous archiver ce véhicule ?'),body:restore?tr('Return the vehicle to Active Vehicles. Its original deadline and bidding history will not change.','Le véhicule revient dans Véhicules actifs. Sa date limite et son historique ne changent pas.'):tr('The vehicle will be moved to Archived Vehicles and hidden from the active list. All bidding records, client information and the selected winner (if any) will be preserved.','Le véhicule sera déplacé dans Véhicules archivés et masqué de la liste active. Toutes les enchères, les informations clients et le gagnant sélectionné (le cas échéant) seront conservés.'),confirm:title,kind:restore?'primary':'archive',symbol:restore?'restore':'archive'}))return;
  button.disabled=true;try{let res;if(restore)res=await db.from('auction_vehicle_archives').update({restored_at:new Date().toISOString()}).eq('id',button.dataset.archive).select('id').single();else res=await db.from('auction_vehicle_archives').insert({vehicle_id:v.id,vehicle_snapshot:V.snapshot(v)}).select('id').single();if(res.error)throw res.error;await load();notice(restore?tr('Vehicle restored.','Véhicule restauré.'):tr('Vehicle archived.','Véhicule archivé.'));}catch(err){notice(friendly(err),true);button.disabled=false;}
 }
});
$('contactForm').onsubmit=async ev=>{ev.preventDefault();const number=$('adminWhatsApp').value.replace(/[+\s()-]/g,'');if(!/^[1-9][0-9]{7,14}$/.test(number)){notice(tr('Enter the WhatsApp number with its country code.','Saisissez le numéro WhatsApp avec son indicatif pays.'),true);return;}const button=ev.target.querySelector('button');button.disabled=true;try{const {error}=await db.from('auction_contact').update({whatsapp_number:number}).eq('id',1).select('id').single();if(error)throw error;notice(tr('Admin WhatsApp contact saved. Clients can now open prefilled access requests.','Contact WhatsApp enregistré. Les clients peuvent ouvrir une demande préremplie.'));}catch(err){notice(friendly(err),true);}finally{button.disabled=false;}};
load();
