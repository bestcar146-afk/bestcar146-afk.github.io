/* Existing public Auction Pro catalog, source matching, and lazy detail loading. */
window.BCSAutobell=(()=>{
 const cache=new Map();
 function card(c){return BCSVehicles.card(c);}
 async function open(c){
  $('#detail').innerHTML='<div class="panel" role="status">'+esc(BCSUI.t('Loading vehicle details…'))+'</div>';$('#modal').classList.add('open');$('#modal').setAttribute('aria-hidden','false');
  try{
   let d=cache.get(c.detailUrl);if(!d){const r=await fetch(c.detailUrl);if(!r.ok)throw Error('Detail request failed');d=await r.json();if(d.id!==c.id)throw Error('Vehicle mismatch');cache.set(c.detailUrl,d);}
   if(activeCarId!==c.id||!$('#modal').classList.contains('open'))return;
   BCSVehicles.mountSample({...c,...d},$('#detail'));$('#modal .dialog').scrollTop=0;
  }catch{if(activeCarId===c.id)$('#detail').innerHTML='<div class="panel">'+esc(BCSUI.t('Vehicle details could not load. Close and reopen to retry.'))+'</div>';}
 }
 return {card,open};
})();
(async()=>{try{
 const response=await fetch('/auction/data/autobell-summary.json',{cache:'no-store'});if(!response.ok)throw Error();const cars=await response.json();if(!Array.isArray(cars))throw Error('Invalid catalogue');
 cars.forEach(c=>{c.start=BCSUI.positive(c.currentBidKRW)?Number(c.currentBidKRW)/FX_KRW_PER_USD:null;});
 CARS.splice(0,CARS.length,...CARS.filter(c=>c.source!=='Autobell Smart Auction'),...cars);
 const year=$('#quickYear').value;
 const years=[...new Set(CARS.map(c=>c.year).filter(Boolean))].sort((a,b)=>Number(b)-Number(a));
 $('#quickYear').replaceChildren(new Option(BCSUI.t('All years'),''),...years.map(y=>new Option(String(y),String(y))));
 if(years.some(y=>String(y)===year))$('#quickYear').value=year;
 render();
 const id=new URLSearchParams(location.search).get('vehicle');if(cars.some(c=>c.id===id))openCar(id);
}catch(error){console.error('Autobell catalogue loading failed',error);const note=document.createElement('p');note.textContent=BCSUI.t('Autobell listings could not load. Please refresh to retry.');$('#grid').before(note);}})();
