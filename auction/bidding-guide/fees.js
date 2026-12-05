(()=>{
let rate=1343.36;
const t=(s,f)=>window.BCSUI?.t(s,f)||s;
const usd=n=>new Intl.NumberFormat(window.BCSUI?.locale||'en-US',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2}).format(n);
function render(){const C=window.BCSCosts,fx='1 USD = ₩'+rate.toLocaleString(window.BCSUI?.locale||'en-US',{maximumFractionDigits:2});
const table=(headers,rows)=>'<div class="table-wrap"><table><thead><tr>'+headers.map(h=>'<th>'+t(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
document.getElementById('auctionFees').innerHTML=C.houses.map(h=>'<h3>'+h[0]+'</h3>'+table(['Vehicle price','Calculation','Fee (USD)'],[['All prices',(h[1]*100).toFixed(3).replace(/0+$/,'').replace(/\.$/,'')+t('% of vehicle price',' % du prix du véhicule'),t('Minimum ','Minimum ')+usd(C.roundUp5(h[2]/rate))+(h[3]?t(' · Maximum ',' · Maximum ')+usd(C.roundUp5(h[3]/rate)):t(' · No maximum',' · Sans maximum'))]])).join('')+'<h3>Others</h3>'+table(['Vehicle price (USD equivalent)','Vehicle type','Standard fee (USD, VAT included)'],C.others.map(r=>[(r[0]?t('Over ','Plus de ')+usd(r[0]/rate):t('Up to','Jusqu’à'))+(r[1]?(r[0]?' – ':' ')+usd(r[1]/rate):''),t(r[3]),usd(C.roundUp5(r[2]/rate))]));
document.getElementById('transportFees').innerHTML=table(['Vehicle region','Transport (USD)'],C.regions.map(r=>[t(r[0]),usd(C.roundUp5(r[1]/rate)+50)]));document.getElementById('exchangeRate').textContent=fx;
const example=C.costs({source:'K Car Auction',region:'Incheon'},10000,rate);
document.getElementById('calculationExample').innerHTML=table(['Item','USD'],[['Vehicle bid',usd(10000)],['Auction-house fee (2.2%)',usd(example.auctionFeeUsd)],['Inland transport · Incheon',usd(example.transportUsd)],['BEST CAR STAR handling service',usd(example.handlingUsd)],['<strong>'+t('Estimated subtotal')+'</strong>','<strong>'+usd(example.total)+'</strong>']]);
}
async function refresh(){try{const r=await fetch('../fx.json',{cache:'no-store'});if(!r.ok)throw Error();const x=await r.json();if(x.bank==='Hana Bank'&&x.rate_type==='TT_BUY'&&Number(x.krw_per_usd)>0)rate=Number(x.krw_per_usd);}catch(e){}render();}render();refresh();setInterval(refresh,300000);
})();
