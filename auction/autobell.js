/* Public Auction Pro records; vehicle details and galleries load only when opened. */
window.BCSAutobell=(()=>{
 const cache=new Map();
 const price=c=>!(Number(c.currentBidKRW)>0)?'N:A':money(c.currentBidKRW/FX_KRW_PER_USD);
 const stamp=value=>new Date(value).toLocaleString('en-GB',{timeZone:'Asia/Seoul'})+' KST';
 const deadline=c=>'<div class="bidding-countdown" data-demo="false" data-countdown="'+esc(c.close)+'" data-auction-status="'+esc(c.bidStatus)+'"></div><p class="auction-note">Bidding deadline: '+esc(stamp(c.close))+'</p>';
 function card(c){return '<article class="card"><div class="photo kolon-preview" data-preview="'+esc(c.id)+'"><img loading="lazy" class="vehicle-photo" src="'+esc(c.images[0])+'" alt="'+esc(c.make+' '+c.model)+'"><button type="button" class="kolon-prev" aria-label="Previous photo">‹</button><button type="button" class="kolon-next" aria-label="Next photo">›</button><span class="kolon-count" aria-live="polite">1 / '+Math.min(4,c.images.length)+'</span><span class="badge source"><span class="auction-mark" data-auction="Autobell Smart Auction"></span></span><span class="badge open">Sample preview</span></div>'+deadline(c)+'<div class="body"><h3>'+esc(c.year+' '+c.make+' '+c.model)+'</h3><div class="trim">'+esc(c.trim)+'</div><div class="specs">'+esc((c.mileage==null?'N:A':Number(c.mileage).toLocaleString()+' km')+' · '+(c.fuel||'N:A')+' · '+(c.transmission||'N:A'))+'</div><div class="pricebox"><div class="price-label">Starting price · USD</div><div class="start">'+price(c)+'</div></div><button class="btn btn-primary" data-id="'+esc(c.id)+'">View vehicle</button></div></article>';}
 async function open(c){
  $('#detail').innerHTML='<div class="panel" role="status">Loading Autobell vehicle details…</div>';$('#modal').classList.add('open');$('#modal').setAttribute('aria-hidden','false');
  try{
   let d=cache.get(c.detailUrl);if(!d){const r=await fetch(c.detailUrl);if(!r.ok)throw Error('Detail request failed');d=await r.json();if(d.id!==c.id)throw Error('Vehicle mismatch');cache.set(c.detailUrl,d);}
   if(activeCarId!==c.id||!$('#modal').classList.contains('open'))return;
   $('#detail').innerHTML='<div class="detail"><div class="gallery kolon-gallery"><div class="mainphoto"><img id="autobellMain" class="vehicle-photo" src="'+esc(d.images[0])+'" alt="'+esc(c.make+' '+c.model)+'"></div><div class="thumbs">'+d.images.map((u,i)=>'<button class="thumb" data-autobell-photo="'+i+'" aria-label="View photo '+(i+1)+'"><img loading="lazy" src="'+esc(d.thumbnails?.[i]||u)+'" style="width:100%;height:100%;object-fit:contain" alt="Vehicle photo '+(i+1)+'"></button>').join('')+'</div></div><div class="panel"><div class="eyebrow">Autobell Auction Pro · sample preview</div><h2>'+esc(c.year+' '+c.make+' '+c.model)+'</h2><p>'+esc(c.trim)+'</p>'+deadline(c)+'<section class="auction-price-info"><h3>Bid & Cost</h3><p>Starting price: <strong>'+price(c)+'</strong></p><button class="auction-submit" disabled>Sample preview · bidding unavailable</button></section><div class="detail-specs">'+Object.entries(d.overview||{}).map(([k,v])=>'<div class="d-spec"><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>').join('')+'</div><details class="condition" open><summary>Inspection results</summary>'+(d.inspection||[]).map(r=>'<div class="condition-row"><span>'+esc(r.part)+'</span><b>'+esc(r.result)+'</b></div>').join('')+'</details>'+(d.conditionReport?'<details class="condition"><summary>Original condition report</summary><a href="'+esc(d.conditionReport)+'" target="_blank" rel="noopener">Open original report ↗</a></details>':'')+'<details class="condition"><summary>Equipment and options</summary><ul>'+(d.options||[]).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></details><p>Mechanic’s comment: '+esc(d.mechanicComment||'Not provided')+'</p><p><a href="'+esc(c.sourceUrl)+'" target="_blank" rel="noopener">Original Autobell listing ↗</a></p></div></div>';
   if(d.images.length<2){const note=document.createElement('p');note.className='auction-note';note.textContent='Only one photograph is available in our synchronized catalogue. Open the original Autobell listing for more photographs.';$('#detail .gallery').append(note);}
   window.BCSSampleCosts.mount(c);
   $$('#detail [data-autobell-photo]').forEach(b=>b.onclick=()=>{$('#autobellMain').src=d.images[Number(b.dataset.autobellPhoto)];});$('#modal .dialog').scrollTop=0;
  }catch{if(activeCarId===c.id)$('#detail').innerHTML='<div class="panel">Autobell details could not load. Close and reopen to retry.</div>';}
 }
 return {card,open};
})();
(async()=>{try{
 const response=await fetch('/auction/data/autobell-summary.json',{cache:'no-store'});if(!response.ok)throw Error();const cars=await response.json();if(!Array.isArray(cars))throw Error('Invalid catalogue');
 cars.forEach(c=>{c.start=Number(c.currentBidKRW)>0?Number(c.currentBidKRW)/FX_KRW_PER_USD:null;});
 CARS.splice(0,CARS.length,...CARS.filter(c=>c.source!=='Autobell Smart Auction'),...cars);
 const year=$('#quickYear').value;
 const years=[...new Set(CARS.map(c=>c.year).filter(Boolean))].sort((a,b)=>Number(b)-Number(a));
 $('#quickYear').replaceChildren(new Option('All years',''),...years.map(y=>new Option(String(y),String(y))));
 if(years.some(y=>String(y)===year))$('#quickYear').value=year;
 render();
 const id=new URLSearchParams(location.search).get('vehicle');if(cars.some(c=>c.id===id))openCar(id);
}catch(error){console.error('Autobell catalogue loading failed',error);const note=document.createElement('p');note.textContent='Autobell listings could not load. Please refresh to retry.';$('#grid').before(note);}})();
