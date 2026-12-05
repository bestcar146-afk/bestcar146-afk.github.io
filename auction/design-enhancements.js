(()=>{
 const logos=[['k car','kcar.jpg'],['autobell','autobell.png'],['kolon','kolon.svg'],['lotte','lotte.png']];
 const logoFor=house=>logos.find(([prefix])=>String(house||'').toLowerCase().startsWith(prefix))?.[1];
 const decorateMarks=root=>root.querySelectorAll('.auction-mark:not([data-ready])').forEach(mark=>{
  const house=mark.dataset.auction||'',file=logoFor(house);mark.dataset.ready='1';
  if(file){const img=document.createElement('img');img.className='auction-logo';img.src='/auction/images/logos/'+file;img.alt=house;img.loading='lazy';img.decoding='async';mark.replaceChildren(img);}
  else{mark.textContent=window.BCSUI?.t(house||'Others')||house||'Others';mark.classList.add('auction-mark-generic');}
 });
 const decorate=()=>{
  document.querySelectorAll('#auctionFees h3').forEach(h=>{const house=h.textContent.trim();if(!h.querySelector('.auction-mark')){const mark=document.createElement('span');mark.className='auction-mark';mark.dataset.auction=house==='Autres'?'Others':house;h.prepend(mark);}});
  document.querySelectorAll('#sourceTabs .source-tab').forEach(btn=>{const house=btn.dataset.source;if(!house||btn.querySelector('.auction-mark'))return;const mark=document.createElement('span');mark.className='auction-mark';mark.dataset.auction=house;btn.prepend(mark)});
  decorateMarks(document);
 };
 function init(){decorate();new MutationObserver(decorate).observe(document.body,{subtree:true,childList:true});}
 window.BCSDesign={imageFor:c=>({ 'AUC-1001':'santafe.webp','AUC-1002':'sorento.webp','AUC-1003':'palisade.webp','HD-DEMO-1001':'mini.webp'}[c.id]||'')};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
