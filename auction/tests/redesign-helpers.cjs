const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const load=lang=>{
 const context={window:{},document:{documentElement:{lang:''},readyState:'loading',addEventListener(){}},localStorage:{getItem:()=>lang},location:{origin:'https://example.invalid'},URL,Intl,Date,FX_KRW_PER_USD:1300};
 vm.createContext(context);for(const script of ['ui.js','vehicle-ui.js'])vm.runInContext(fs.readFileSync('auction/'+script,'utf8'),context);return context.window;
};
const en=load('en'),fr=load('fr');
for(const env of [en,fr]){
 const v=env.BCSVehicles,u=env.BCSUI;
 assert.equal(v.registration({id:'12가 3456',lot:'12가 3456',vin:'12가 3456'}),'N:A');
 assert.equal(v.registration({registration_number:'12가 3456'}),'12가 3456');
 assert.equal(v.registration({registration_number:'PA261202-0003997'}),'N:A');
 assert.equal(v.auctionDate({close:'2026-12-09T11:00:00+09:00'}),null);
 assert.equal(v.auctionDate({auctionStart:'2026-12-10T13:00:00+09:00'}),'2026-12-10T13:00:00+09:00');
 assert.equal(v.price({start:null}),'N:A');assert.equal(v.price({start:0}),'N:A');assert.equal(v.price({start:'N:A'}),'N:A');assert.equal(v.price({provider:'autobell',currentBidKRW:null}),'N:A');assert.equal(v.starting({provider:'autobell',currentBidKRW:1300000}),1000);
 assert.equal(v.equipmentStatus('Y')[0],'present');assert.equal(v.equipmentStatus('N')[0],'absent');assert.equal(v.equipmentStatus(null)[0],'unknown');assert.equal(v.equipmentStatus('')[0],'unknown');
 const c={id:'actual-id',year:2016,make:'CHEVROLET (DAEWOO)',model:'MALIBU',trim:'Gasoline',fuel:'Gasoline',transmission:'Automatic',mileage:129588,source:'Kolon Auto Auction',start:528,close:'2026-12-09T11:00:00+09:00',images:['https://example.invalid/photo.jpg'],inspection:{car_options_info:[{car_option_name:'Adaptive Cruise Control (ACC)',applicable_yn:'Y'},{car_option_name:'Navigation',applicable_yn:'N'},{car_option_name:'Sunroof',applicable_yn:null}]}};
 const markup=v.card(c);assert.match(markup,/2016 CHEVROLET \(DAEWOO\) MALIBU/);assert.doesNotMatch(markup,/registration-plate|card-deadline/);assert.match(markup,/data-countdown/);assert.equal((markup.match(/Gasoline|Essence/g)||[]).length,1);
 const inspection=v.inspectionHTML(c);assert.doesNotMatch(inspection,/car option name|applicable_yn|car_options_info/);assert.match(inspection,/equipment-status present/);assert.match(inspection,/equipment-status absent/);assert.match(inspection,/equipment-status unknown/);assert.match(inspection,/Adaptive Cruise Control|Régulateur de vitesse adaptatif/);
 assert.match(u.kst('2026-12-09T11:00:00+09:00'),/KST/);assert.equal(u.kst(null),'N:A');assert.match(v.specCards({overview:{cc:1998,mileage:129588,dimension:'4865*1855*1465',m3:13.22}}),/cm³/);
}
assert.equal(fr.BCSVehicles.attribute('Gasoline'),'Essence');assert.equal(fr.BCSVehicles.attribute('Automatic'),'Automatique');assert.equal(fr.BCSVehicles.attribute('Sedan'),'Berline');
console.log('PASS: plate provenance, actual auction date vs deadline, unknown and positive prices, French values, equipment status/category, listing structure and no duplicated fuel.');
