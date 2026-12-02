/* Calm garden: its own quiet, endless game. Petals come only from building in Calm (1 every 5 blocks, +2 at milestones) and from picking blooms.
   Decorate freely, plant seeds that bloom over real hours, unlock new areas forever, feed animal friends (never punished). */
const assert=require('assert');
const go=async(p,n)=>{ for(let i=0;i<n;i++){ await p.evaluate(()=>{ const s=__sr; if(s.state==='playing' && s.cur){ s.cur.x=s.topX+2; document.getElementById('c').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); } }); await p.waitForTimeout(60); } };
const openG=async p=>{ await p.evaluate(()=>{ __sr.S.tips.calm=1; __sr.calmSetOn(true); }); await p.waitForTimeout(200); await p.click('#gardenBtn'); await p.waitForTimeout(500); };
const tapAt=(p,x,y)=>p.evaluate(([x,y])=>{ const c=document.getElementById('gcv'), r=c.getBoundingClientRect(); for(const t of ['pointerdown','pointerup']) c.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:r.left+x,clientY:r.top+y,pointerId:1})); },[x,y]);

module.exports=[

['garden: petals are slow to earn: 1 for every 5 blocks built in Calm, +2 at milestone heights; coins never change', async(e,L)=>{
  const p=await L.open(e);
  await p.evaluate(()=>{ __sr.S.tips.calm=1; __sr.calmSetOn(true); });
  const coins=await p.evaluate(()=>__sr.S.coins);
  await p.click('#play'); await p.waitForTimeout(300); await p.click('#cmGo'); await p.waitForTimeout(500);
  await go(p,12);
  assert.equal(await p.evaluate(()=>__sr.S.petals),2+2,'12 blocks = 2 petals, plus 2 for reaching 10 high');
  assert.equal(await p.evaluate(()=>__sr.S.coins),coins,'no coins');
  await p.click('#endCalm'); await p.waitForTimeout(1500);
  assert.match(await p.textContent('#ceSub'),/\+4 petals/);
  assert.equal(await p.isVisible('#ceGarden'),true);
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['garden: buy a piece, drag it into place, tap it later to move it or put it away (nothing is lost)', async(e,L)=>{
  const p=await L.open(e); await p.evaluate(()=>{ __sr.S.petals=20; __sr.gState().gift=__sr.today(); }); await openG(p);      // (today's gift already opened, so taps land on the pieces)
  assert.equal(await p.isVisible('#gcv'),true); assert.ok(await p.evaluate(()=>{ const r=document.getElementById('gcv').getBoundingClientRect(); return r.width>300 && r.height>400; }),'the garden fills the screen');
  await p.click('[data-gt="build"]'); await p.waitForTimeout(300);
  assert.ok(await p.locator('#gSheetBody canvas.gico').count()>=15,'every piece has a drawn picture');
  const blank=await p.evaluate(()=>[...document.querySelectorAll('#gSheetBody canvas.gico')].filter(c=>{ const d=c.getContext('2d').getImageData(40,30,48,60).data; let n=new Set(); for(let i=0;i<d.length;i+=16) n.add(d[i]>>4<<8|d[i+1]>>4<<4|d[i+2]>>4); return n.size<6; }).length);
  assert.equal(blank,0,'no card picture is blank');
  await p.click('[data-gb="buy"][data-id="lantern"]'); await p.waitForTimeout(200);
  assert.equal(await p.evaluate(()=>__sr.S.petals),8); assert.equal(await p.isVisible('#gPlaceBar'),true,'now placing');
  const pos=await p.evaluate(()=>{ const c=document.getElementById('gcv').getBoundingClientRect(); return [c.width*.3,c.height*.75]; });
  await tapAt(p,pos[0],pos[1]); await p.click('#gOk'); await p.waitForTimeout(200);
  const it=await p.evaluate(()=>__sr.gState().items.find(i=>i.k==='lantern'));
  assert.ok(it && Math.abs(it.x-.3)<.05 && it.y>.5,'placed where tapped '+JSON.stringify(it));
  // tap it again: it is picked up; put it away; it waits in the Build list to be placed again for free
  const sp=await p.evaluate(i=>__sr.gScreen(i.x,i.y),it); await tapAt(p,sp[0],sp[1]-12*sp[2]); await p.waitForTimeout(150);
  assert.equal(await p.evaluate(()=>!!__sr.gHold),true,'picked up');
  await p.click('#gPutAway'); await p.waitForTimeout(150);
  assert.deepEqual(await p.evaluate(()=>[__sr.gState().items.length,__sr.gState().inv.lantern]),[0,1]);
  await p.click('[data-gt="build"]'); await p.waitForTimeout(200); await p.click('[data-gb="place"][data-id="lantern"]'); await p.click('#gOk');
  assert.deepEqual(await p.evaluate(()=>[__sr.gState().items.length,__sr.gState().inv.lantern||0,__sr.S.petals]),[1,0,8],'placed again for free');
  // it survives a reload
  await p.reload(); await p.waitForFunction(()=>document.body.classList.contains('ready')); await p.waitForTimeout(300);
  assert.equal(await p.evaluate(()=>__sr.S.gd.items.length),1);
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['garden: seeds grow over real hours, a bloom can be picked for a petal and blooms again later; nothing wilts', async(e,L)=>{
  const p=await L.open(e); await p.evaluate(()=>{ __sr.S.petals=10; }); await openG(p);
  await p.evaluate(()=>{ __sr.gBuy('iris'); __sr.gPlace(); });
  const t0=await p.evaluate(()=>__sr.gState().plants[0].t);
  const st=async h=>p.evaluate(([t,h])=>{ __sr.setNow(t+h*36e5); return __sr.gStage(__sr.gState().plants[0]); },[t0,h]);
  assert.deepEqual([await st(0),await st(.5),await st(2),await st(3.1)],[0,1,2,3],'seed, sprout, bud, bloom');
  const before=await p.evaluate(()=>__sr.S.petals);
  assert.equal(await p.evaluate(()=>__sr.gPick(__sr.gState().plants[0])),true);
  assert.equal(await p.evaluate(()=>__sr.S.petals),before+1);
  assert.equal(await p.evaluate(()=>__sr.gPick(__sr.gState().plants[0])),false,'not again right away');
  assert.equal(await st(3.2),2,'right after picking it is a bud again'); assert.equal(await st(3.1+6.1),3,'six hours later it blooms again'); assert.equal(await st(3.1+24*90),3,'and three months later it is still in bloom, waiting (nothing wilts)');
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['garden: new areas unlock forever, each a little dearer; animals need what they live in and are never punished', async(e,L)=>{
  const p=await L.open(e); await p.evaluate(()=>{ __sr.S.petals=5000; }); await openG(p);
  const costs=await p.evaluate(()=>[1,2,3,4,10,50].map(i=>__sr.gAreaCost(i)));
  assert.ok(costs.every((c,i)=>i===0||c>costs[i-1]),'each area costs more '+costs);
  assert.equal(await p.evaluate(()=>__sr.gUnlockArea()),true); assert.equal(await p.evaluate(()=>__sr.gState().areas),2);
  assert.equal(await p.evaluate(()=>__sr.S.petals),5000-costs[0]);
  for(let i=0;i<8;i++) await p.evaluate(()=>__sr.gUnlockArea());
  assert.equal(await p.evaluate(()=>__sr.gState().areas),10,'and it keeps going (the sixth area starts the cycle of scenery again)');
  assert.equal(await p.evaluate(()=>__sr.gBuy('koi')),false,'koi need a pond');
  await p.evaluate(()=>{ __sr.gBuy('pond'); __sr.gPlace(); });
  assert.equal(await p.evaluate(()=>__sr.gBuy('koi')),true);
  assert.equal(await p.evaluate(()=>__sr.gBuy('cat')),true); assert.equal(await p.evaluate(()=>__sr.gBuy('cat')),false,'one of each');
  // pixel mode
  await p.click('#gPix'); await p.waitForTimeout(400);
  assert.equal(await p.evaluate(()=>[__sr.gState().pixel,document.getElementById('gcv').classList.contains('pix')].join()),'true,true');
  await p.evaluate(()=>history.back()); await p.waitForTimeout(400); assert.equal(await p.isVisible('#garden'),false,'Back closes it');
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['garden: day and night follow the real clock', async(e,L)=>{
  const p=await L.open(e); await openG(p);
  const px=async h=>p.evaluate(h=>{ __sr.setNow(new Date(2026,11,1,h,0).getTime()); return new Promise(r=>setTimeout(()=>{ const c=document.getElementById('gcv'), g=c.getContext('2d'), d=g.getImageData(Math.round(c.width/2),Math.round(c.height*.12),1,1).data; r(d[0]+d[1]+d[2]); },300)); },h);
  const noon=await px(12), mid=await px(1);
  assert.ok(noon>mid*2,`the sky is light at noon (${noon}) and dark at night (${mid})`);
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['garden: a hand-edited save cannot break it', async(e,L)=>{
  const p=await L.open(e,{init:()=>{ localStorage.setItem('stackrush.v2',JSON.stringify({petals:-5,gd:{areas:'x',items:[{k:'lantern',x:9,y:-3},{k:'spaceship',x:.5,y:.5},null],plants:[{k:'iris',x:.2,y:.2,t:'z'}],pets:{cat:{fed:'nope'}},inv:{lantern:-4}}})); }});
  await openG(p); await p.waitForTimeout(400);
  assert.deepEqual(await p.evaluate(()=>[__sr.S.petals,__sr.S.gd.areas,__sr.S.gd.items.map(i=>[i.k,i.x,i.y]),__sr.S.gd.pets.cat.fed]),[0,1,[['lantern',1,0]],'']);
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['garden: animals eat food bought with petals; a full bar drains over about a day and a half; a hungry animal lies down and says so, but never leaves', async(e,L)=>{
  const p=await L.open(e); await p.evaluate(()=>{ __sr.S.petals=500; }); await openG(p);
  const now=await p.evaluate(()=>Date.now()); await p.evaluate(t=>__sr.setNow(t),now);
  await p.evaluate(()=>__sr.gBuy('cat'));
  assert.equal(await p.evaluate(()=>Math.round(__sr.gFull(__sr.gState().pets.cat))),100,'a new friend arrives full');
  await p.evaluate(t=>__sr.setNow(t+30*36e5),now);
  const v=await p.evaluate(()=>__sr.gFull(__sr.gState().pets.cat)); assert.ok(v<25 && v>0,'hungry after 30 hours ('+v+')');
  assert.equal(await p.evaluate(()=>__sr.gFeed('cat')),false,'tapping opens the card, it does not feed');
  assert.equal(await p.isVisible('.petcard'),true); assert.match(await p.textContent('.petcard'),/Sooo hungry/);
  assert.equal(await p.evaluate(()=>__sr.gFeed('cat','fish')),false,'no fish yet');
  const pet=await p.evaluate(()=>__sr.S.petals); assert.equal(await p.evaluate(()=>__sr.gBuyFood('fish',5)),true); assert.equal(await p.evaluate(()=>__sr.S.petals),pet-25,'5 fish for 25 petals');
  await p.click('[data-gb="feed"][data-f="fish"]'); await p.waitForTimeout(200);
  const after=await p.evaluate(()=>__sr.gFull(__sr.gState().pets.cat)); assert.ok(after>v+80 && after<=100,'fish is a favourite: it fills 90, up to full ('+v+' -> '+after+')');
  assert.equal(await p.evaluate(()=>__sr.gState().food.fish),4,'one fish eaten');
  await p.evaluate(t=>__sr.setNow(t+24*365*36e5),now);
  assert.equal(await p.evaluate(()=>[!!__sr.gState().pets.cat,Math.round(__sr.gFull(__sr.gState().pets.cat))].join()),'true,0','a year away: empty, but still there');
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['garden: tap the tea house to go inside; order furniture (delivered in 5 to 20 minutes), arrange it, make the house bigger', async(e,L)=>{
  const p=await L.open(e); await p.evaluate(()=>{ __sr.S.petals=2000; }); await openG(p);
  await p.evaluate(()=>{ __sr.gBuy('house'); __sr.gPlace(); });
  const it=await p.evaluate(()=>__sr.gState().items.find(i=>i.k==='house')); const sp=await p.evaluate(i=>__sr.gScreen(i.x,i.y),it);
  await tapAt(p,sp[0],sp[1]-30*sp[2]); await p.waitForTimeout(200);
  assert.match(await p.textContent('#gSheetBody'),/Go inside/);
  await p.click('[data-gb="enter"]'); await p.waitForTimeout(400);
  assert.equal(await p.evaluate(()=>__sr.gView),'house'); assert.match(await p.textContent('#gTitle'),/HOUSE/);
  for(const k of Object.keys(await p.evaluate(()=>__sr.GFURN))){ const m=await p.evaluate(k=>__sr.GFURN[k][2],k); assert.ok(m>=5&&m<=20,k+' arrives in 5-20 min'); }
  const now=await p.evaluate(()=>Date.now()); await p.evaluate(t=>__sr.setNow(t),now);
  await p.click('[data-gt="furn"]'); await p.waitForTimeout(200); await p.click('[data-gb="order"][data-id="kotatsu"]'); await p.waitForTimeout(150);
  assert.equal(await p.evaluate(()=>__sr.S.petals),2000-70-60);
  assert.equal(await p.evaluate(()=>__sr.gHome().orders.length),1);
  await p.evaluate(t=>{ __sr.setNow(t+19*60e3); __sr.gArrivals(); },now); assert.equal(await p.evaluate(()=>__sr.gHome().furn.length),0,'not yet after 19 minutes');
  await p.evaluate(t=>{ __sr.setNow(t+20*60e3+1000); __sr.gArrivals(); },now); assert.deepEqual(await p.evaluate(()=>__sr.gHome().furn),['kotatsu'],'arrived after 20 minutes');
  // fill the room, overflow waits in storage, then a bigger house takes it
  for(let i=0;i<5;i++) await p.evaluate(()=>__sr.gOrder('cushion'));
  await p.evaluate(t=>{ __sr.setNow(t+60*60e3); __sr.gArrivals(); },now);
  assert.deepEqual(await p.evaluate(()=>[__sr.gHome().furn.length,__sr.gHome().inv.cushion]),[4,2],'4 spots at level 1; 2 wait in storage');
  assert.equal(await p.evaluate(()=>__sr.gExpand()),true); assert.deepEqual(await p.evaluate(()=>[__sr.gHome().lvl,__sr.gHome().furn.length,__sr.gHome().inv.cushion||0]),[2,6,0]);
  assert.equal(await p.evaluate(()=>__sr.gFurnAway(0)),true); assert.equal(await p.evaluate(()=>__sr.gHome().inv.kotatsu),1);
  await p.evaluate(()=>history.back()); await p.waitForTimeout(300); assert.equal(await p.evaluate(()=>__sr.gView),'house','Back closes the open sheet first');
  await p.evaluate(()=>history.back()); await p.waitForTimeout(300); assert.equal(await p.evaluate(()=>__sr.gView),'garden','then leaves the house (not the garden)');
  assert.equal(await p.isVisible('#garden'),true);
  await p.reload(); await p.waitForFunction(()=>document.body.classList.contains('ready')); await p.waitForTimeout(300);
  assert.equal(await p.evaluate(()=>__sr.S.gd.homes.house.rooms[0].lvl),2,'the house is saved');
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['garden: buildings have rooms you can buy and visit; furniture goes to the room it was ordered for; a log cabin works the same; animals can go inside and out', async(e,L)=>{
  const p=await L.open(e); await p.evaluate(()=>{ __sr.S.petals=3000; }); await openG(p);
  await p.evaluate(()=>{ for(const [k,x,y] of [['cabin',.5,.3],['driveway',.2,.8],['patio',.8,.8]]){ __sr.gBuy(k); __sr.gHold.x=x; __sr.gHold.y=y; __sr.gPlace(); } __sr.gBuy('cat'); });
  assert.deepEqual(await p.evaluate(()=>__sr.gState().items.map(i=>i.k)),['cabin','driveway','patio']);
  const it=await p.evaluate(()=>__sr.gState().items.find(i=>i.k==='cabin')); const sp=await p.evaluate(i=>__sr.gScreen(i.x,i.y),it);
  await tapAt(p,sp[0],sp[1]-35*sp[2]); await p.waitForTimeout(200); assert.match(await p.textContent('#gSheetBody'),/Log cabin/);
  await p.click('[data-gb="enter"]'); await p.waitForTimeout(300);
  assert.deepEqual(await p.evaluate(()=>[__sr.gView,__sr.gBld]),['house','cabin']); assert.match(await p.textContent('#gTitle'),/CABIN/i);
  // rooms
  await p.click('[data-gt="rooms"]'); await p.waitForTimeout(200);
  const before=await p.evaluate(()=>__sr.S.petals); await p.click('[data-gb="buyroom"][data-id="bed"]'); await p.waitForTimeout(200);
  assert.equal(await p.evaluate(()=>__sr.S.petals),before-120); assert.deepEqual(await p.evaluate(()=>[__sr.gB('cabin').rooms.map(r=>r.t),__sr.gB('cabin').cur]),[['living','bed'],1],'bought and moved into the bedroom');
  assert.equal(await p.evaluate(()=>__sr.gBuyRoom('bed')),false,'one of each room');
  const now=await p.evaluate(()=>Date.now()); await p.evaluate(t=>__sr.setNow(t),now);
  await p.evaluate(()=>__sr.gOrder('bed')); await p.evaluate(()=>__sr.gGoRoom(0));
  await p.evaluate(t=>{ __sr.setNow(t+19*60e3); __sr.gArrivals(); },now);
  assert.deepEqual(await p.evaluate(()=>[__sr.gB('cabin').rooms[1].furn,__sr.gB('cabin').rooms[0].furn]),[['bed'],[]],'the bed went to the bedroom it was ordered for');
  // animals: go inside, show up in that room, come back out
  await p.evaluate(()=>__sr.gPetInside('cat','cabin'));
  assert.deepEqual(await p.evaluate(()=>[__sr.gState().pets.cat.in,__sr.gState().pets.cat.room]),['cabin',0]);
  await p.evaluate(()=>{ __sr.gSheet='pet:cat'; }); await p.waitForTimeout(150);
  assert.match(await p.textContent('#gSheetBody'),/Go out to the garden/); assert.match(await p.textContent('#gSheetBody'),/Things for Cat/);
  assert.ok(await p.locator('[data-gb="porder"]').count()>=4,'toys, a bowl, a bed and a cat tree to buy');
  await p.click('[data-gb="porder"][data-id="toyball"]'); await p.waitForTimeout(150); assert.equal(await p.evaluate(()=>__sr.gB('cabin').orders.length),1,'delivered to the cabin the cat lives in');
  await p.click('[data-gb="petout"]'); await p.waitForTimeout(150); assert.equal(await p.evaluate(()=>__sr.gState().pets.cat.in||null),null);
  await p.reload(); await p.waitForFunction(()=>document.body.classList.contains('ready')); await p.waitForTimeout(300);
  assert.deepEqual(await p.evaluate(()=>[__sr.S.gd.homes.cabin.rooms.length,__sr.S.gd.homes.cabin.rooms[1].furn[0],__sr.S.gd.homes.cabin.orders.length]),[2,'bed',1],'all saved');
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['garden: a house from the previous version keeps its furniture, size and deliveries', async(e,L)=>{
  const p=await L.open(e);
  await p.evaluate(()=>{ localStorage.setItem('stackrush.v2',JSON.stringify({calm:true,petals:10,gd:{areas:1,items:[{k:'house',x:.5,y:.3}],plants:[],pets:{},inv:{},home:{lvl:3,furn:['kotatsu','lamp'],inv:{rug:1},orders:[{k:'tank',eta:9e13}]}}})); });
  await p.reload(); await p.waitForFunction(()=>document.body.classList.contains('ready')); await p.waitForTimeout(300);
  await p.evaluate(()=>{ __sr.S.tips.garden=1; __sr.openGarden('menu'); __sr.gEnterHouse('house'); }); await p.waitForTimeout(500);
  assert.deepEqual(await p.evaluate(()=>{ const B=__sr.gB('house'); return [B.rooms[0].lvl,B.rooms[0].furn,B.inv.rug,B.orders.length]; }),[3,['kotatsu','lamp'],1,1]);
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['garden: on a phone held upright the room suggests turning sideways; sideways, the garden and house use the whole screen while the game itself still asks for portrait', async(e,L)=>{
  const p=await L.open(e,{ctx:{viewport:{width:390,height:844}}}); await p.evaluate(()=>{ __sr.S.petals=500; }); await openG(p);
  await p.evaluate(()=>{ __sr.gBuy('house'); __sr.gPlace(); __sr.gEnterHouse('house'); }); await p.waitForTimeout(300);
  assert.equal(await p.isVisible('#gRot'),true,'the hint is under the room'); assert.match(await p.textContent('#gRot'),/sideways/);
  await p.click('[data-gt="furn"]'); await p.waitForTimeout(150); assert.equal(await p.isVisible('#gRot'),false,'hidden while a sheet is open');
  await p.setViewportSize({width:844,height:390}); await p.waitForTimeout(700);
  assert.equal(await p.isVisible('#rotate'),false,'no rotate prompt in the house');
  assert.equal(await p.evaluate(()=>Math.round(document.getElementById('stage').getBoundingClientRect().width)),844,'the whole width is used');
  assert.equal(await p.isVisible('#gRot'),false,'no hint when already sideways');
  await p.evaluate(()=>{ __sr.gLeaveHouse(); __sr.closeGarden(); __sr.closeGarden(); }); await p.waitForTimeout(700);
  assert.equal(await p.isVisible('#garden'),false); assert.equal(await p.isVisible('#rotate'),true,'back on the menu, sideways asks for portrait again');
  assert.ok(await p.evaluate(()=>document.getElementById('stage').getBoundingClientRect().width)<=520,'and the game column is back to its normal width');
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['garden: six more animal friends (shiba, panda, red panda, hedgehog, owl, duckling), every animal drawn with a picture, the duckling needs a pond', async(e,L)=>{
  const p=await L.open(e); await p.evaluate(()=>{ __sr.S.petals=5000; }); await openG(p);
  assert.equal(await p.evaluate(()=>__sr.gBuy('duck')),false,'ducklings need a pond');
  await p.evaluate(()=>{ __sr.gBuy('pond'); __sr.gPlace(); });
  for(const id of ['duck','shiba','panda','redpanda','hedgehog','owl']) assert.equal(await p.evaluate(id=>__sr.gBuy(id),id),true,id);
  await p.click('[data-gt="friends"]'); await p.waitForTimeout(300);
  const blank=await p.evaluate(()=>[...document.querySelectorAll('#gSheetBody canvas.gico')].filter(c=>!c.dataset.ico.startsWith('food')).filter(c=>{ const d=c.getContext('2d').getImageData(24,24,80,80).data; let n=new Set(); for(let i=0;i<d.length;i+=16) n.add(d[i]>>4<<8|d[i+1]>>4<<4|d[i+2]>>4); return n.size<8; }).map(c=>c.dataset.ico));
  assert.deepEqual(blank,[],'no animal picture is blank');
  await p.evaluate(()=>{ __sr.gBuy('house'); __sr.gPlace(); });
  for(const id of ['shiba','panda','owl']) assert.equal(await p.evaluate(id=>__sr.gPetInside(id,'house'),id),true,id+' can go inside');
  await p.evaluate(()=>__sr.gEnterHouse('house')); await p.waitForTimeout(400);
  await p.waitForTimeout(400); assert.deepEqual(p.errs,[]); await L.close(p);
}],

['sky: the real moon phase, a weather cycle that is mostly clear, snow only in winter, the northern lights on some nights (more after a long night session)', async(e,L)=>{
  const p=await L.open(e);
  const r=await p.evaluate(()=>{ const t0=Date.UTC(2026,0,1), out={kinds:{},snowMonths:new Set(),clear:0,n:0,aur:0,aurLong:0};
    for(let h=0;h<24*365;h+=3){ const ms=t0+h*36e5+60e3, k=__sr.wxAt(ms); out.kinds[k]=(out.kinds[k]||0)+1; out.n++; if(k==='clear') out.clear++; if(k==='snow') out.snowMonths.add(new Date(ms).getMonth()); }
    for(let d=0;d<365;d++){ const ms=t0+d*864e5+22*36e5; if(__sr.auroraNight(ms,false)) out.aur++; if(__sr.auroraNight(ms,true)) out.aurLong++; }
    const ph=__sr.moonPhase(t0), ph2=__sr.moonPhase(t0+29.530588853*864e5);
    return {kinds:Object.keys(out.kinds).sort(),clear:out.clear/out.n,snow:[...out.snowMonths].sort((a,b)=>a-b),aur:out.aur,aurLong:out.aurLong,moonLoop:Math.abs(ph-ph2),names:[0,.25,.5,.75].map(__sr.moonName)}; });
  assert.deepEqual(r.kinds,['clear','cloudy','fog','rain','snow','storm']);
  assert.ok(r.clear>.62 && r.clear<.8,'mostly clear, but not always: '+r.clear.toFixed(2));
  assert.ok(r.snow.every(m=>m===11||m<=1),'snow only in December to February: '+r.snow);
  assert.ok(r.aur>25 && r.aur<85,'the northern lights on about 1 night in 7: '+r.aur+' of 365');
  assert.ok(r.aurLong>r.aur*2.5,'much more often after a long night session: '+r.aurLong);
  assert.ok(r.moonLoop<.001,'the moon repeats every 29.5 days'); assert.deepEqual(r.names,['New moon','First quarter','Full moon','Last quarter']);
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['split screen: the mode tile uses an outline icon like the others, and each layout shows the device with its split', async(e,L)=>{
  const p=await L.open(e);
  await p.click('#openModes'); await p.waitForTimeout(300);
  assert.equal(await p.evaluate(()=>document.querySelector('[data-mode="split"] use').getAttribute('href')),'#i-split');
  assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('[data-mode="split"] i')).backgroundImage),'none','no coloured tile behind it');
  await p.click('[data-mode="split"]'); await p.waitForTimeout(400);
  assert.ok(await p.locator('.spo svg.mini.dev').count()>=1,'a device picture'); assert.match(await p.textContent('.spopts'),/P1[\s\S]*P2|P2[\s\S]*P1/);
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['seasons follow the real date: blossom in spring, bare snowy trees in winter, and the label says which', async(e,L)=>{
  const p=await L.open(e);
  const r=await p.evaluate(()=>{ __sr.seasonForce=null; const at=m=>{ __sr.setNow(new Date(2026,m,15,12).getTime()); return __sr.gSeason(); }; return [0,3,6,9,11].map(at); });
  assert.deepEqual(r,['winter','spring','summer','autumn','winter']);
  const cap=await p.evaluate(()=>{ const c=__sr.gSnowCap('house'); if(!c) return 0; const d=c.cv.getContext('2d').getImageData(0,0,c.cv.width,c.cv.height).data; let n=0; for(let i=3;i<d.length;i+=4) if(d[i]>200) n++; return n; });
  assert.ok(cap>300,'snow settles on the tea house roof: '+cap);
  await p.evaluate(()=>__sr.setNow(new Date(2026,9,15,12).getTime())); await openG(p);
  assert.match(await p.textContent('#gArea'),/Autumn/);
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['wild visitors: they come to what you built, a new one gives a small gift once, and the list fills in', async(e,L)=>{
  const p=await L.open(e);
  const t=await p.evaluate(()=>{ for(let d=0;d<90;d++){ const ms=new Date(2026,6,1+d,13).getTime(); if(__sr.wxNow(ms).k==='clear') return ms; } return 0; });
  await p.evaluate(t=>{ __sr.setNow(t); __sr.seasonForce='summer'; __sr.S.petals=100; const G=__sr.gState(); G.items=[{k:'pond',x:.5,y:.5}]; G.pets={}; G.gift=__sr.today(); },t);
  await openG(p);
  const spots=await p.evaluate(()=>{ const G=__sr.gState(); return Object.keys(__sr.VISITORS).filter(k=>__sr.gVisSpots(k,G,0,0,'summer','clear').length); });
  assert.deepEqual(spots.sort(),['dragonfly','frog'],'a pond brings frogs and dragonflies');
  assert.deepEqual(await p.evaluate(()=>__sr.gVisSpots('frog',__sr.gState(),0,0,'winter','clear').length),0,'frogs sleep in winter');
  await p.evaluate(()=>{ const G=__sr.gState(); __sr.gVis={k:'frog',a:G.items[0],t0:performance.now()/1000-3,dur:999,seed:1,col:0}; }); await p.waitForTimeout(300);
  const pos=await p.evaluate(()=>[__sr.gVis.sx,__sr.gVis.sy]); const b0=await p.evaluate(()=>__sr.S.petals);
  await p.evaluate(([x,y])=>__sr.gVisTap(x,y),pos); assert.equal(await p.evaluate(()=>__sr.S.petals),b0+3,'+3 petals for a new visitor');
  await p.evaluate(([x,y])=>__sr.gVisTap(x,y),pos); assert.equal(await p.evaluate(()=>__sr.S.petals),b0+3,'only the first time');
  await p.evaluate(()=>{ __sr.gVis=null; __sr.gSheet='friends'; }); await p.waitForTimeout(300);
  assert.match(await p.textContent('#gSheetBody'),/Visitors seen: 1 of 8/);
  assert.equal(await p.locator('#gSheetBody .gcard.vis.own').count(),1);
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['garden sounds are on by default (birds by day, crickets at night, rain in the rain) and can be turned off', async(e,L)=>{
  const p=await L.open(e);
  const at=await p.evaluate(()=>{ const f=(h,k)=>{ for(let d=0;d<120;d++){ const ms=new Date(2026,6,1+d,h,30).getTime(); if(__sr.wxNow(ms).k===k) return ms; } return 0; }; return {day:f(12,'clear'),night:f(23,'clear'),rain:f(12,'rain')}; });
  await p.evaluate(()=>{ __sr.seasonForce='summer'; }); await openG(p);
  for(const [k,want] of [['day','birds'],['night','night'],['rain','rain']]){ await p.evaluate(t=>__sr.setNow(t),at[k]); assert.equal(await p.evaluate(()=>__sr.gAmbKind()),want,k); }
  await p.evaluate(t=>__sr.setNow(t),at.day); await p.waitForTimeout(1700);
  assert.equal(await p.evaluate(()=>__sr.nat&&__sr.nat.kind),'birds','birdsong is playing');
  assert.equal(await p.getAttribute('#gSnd','aria-pressed'),'true');
  await p.click('#gSnd'); await p.waitForTimeout(300);
  assert.equal(await p.evaluate(()=>__sr.gState().sound),false); assert.equal(await p.evaluate(()=>__sr.nat),null,'quiet now'); assert.equal(await p.getAttribute('#gSnd','aria-pressed'),'false');
  assert.equal(await p.evaluate(()=>__sr.cleanSave(JSON.parse(JSON.stringify(__sr.S))).gd.sound),false,'the choice is saved');
  await p.click('#gSnd'); await p.waitForTimeout(300); assert.notEqual(await p.evaluate(()=>__sr.gState().sound),false);
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['names: give an animal a name; it is cleaned, shown on its card and saved', async(e,L)=>{
  const p=await L.open(e); await p.evaluate(()=>{ __sr.S.petals=500; }); await openG(p);
  await p.evaluate(()=>__sr.gBuy('cat')); await p.evaluate(()=>__sr.gSheet='pet:cat'); await p.waitForTimeout(300);
  await p.fill('#gPetName','<img src=x>Mochi   the   cat'); await p.press('#gPetName','Enter'); await p.waitForTimeout(300);
  const n=await p.evaluate(()=>__sr.gState().pets.cat.name); assert.equal(n,'img src=xMochi','no tags, 16 letters at most');
  await p.evaluate(()=>__sr.gRename('cat','Mochi')); await p.evaluate(()=>__sr.gSheet='pet:cat'); await p.waitForTimeout(200);
  assert.equal(await p.textContent('.petcard b'),'Mochi'); assert.equal(await p.evaluate(()=>__sr.cleanSave(JSON.parse(JSON.stringify(__sr.S))).gd.pets.cat.name),'Mochi');
  assert.equal(await p.evaluate(()=>__sr.cleanSave({gd:{areas:1,pets:{cat:{name:'<b>x</b>'}}}}).gd.pets.cat.name),'bx/b');
  await p.evaluate(()=>__sr.gRename('cat','  ')); assert.equal(await p.evaluate(()=>__sr.gState().pets.cat.name),undefined,'an empty name goes back to "Cat"');
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['photo mode hides the buttons and makes a picture to save or share', async(e,L)=>{
  const p=await L.open(e); await openG(p);
  await p.click('#gShot'); await p.waitForTimeout(300);
  assert.ok(await p.isHidden('#gBar') && await p.isHidden('#gTitle') && await p.isHidden('#gTools'),'buttons hidden');
  assert.ok(await p.isVisible('#gPhSave') && await p.isVisible('#gPhShare'));
  assert.ok(await p.evaluate(async()=>{ const b=await __sr.gPhotoBlob(); return b && b.size>5000; }),'a real picture');
  await p.click('#gPhX'); await p.waitForTimeout(300); assert.ok(await p.isVisible('#gBar'),'back to normal');
  await p.click('#gShot'); await p.waitForTimeout(200); await p.evaluate(()=>__sr.closeGarden()); await p.waitForTimeout(200);
  assert.equal(await p.evaluate(()=>__sr.gPhotoOn),false,'back leaves photo mode first');
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['a small daily gift: one a day, never piling up', async(e,L)=>{
  const p=await L.open(e); await p.evaluate(()=>{ __sr.S.petals=10; delete __sr.gState().gift; }); await openG(p);
  assert.ok(await p.evaluate(()=>!!__sr.gGift),'a gift is waiting'); await p.waitForTimeout(300);
  const g=await p.evaluate(()=>[__sr.gGift.sx,__sr.gGift.sy]); await tapAt(p,g[0],g[1]); await p.waitForTimeout(200);
  assert.equal(await p.evaluate(()=>__sr.S.petals),13); assert.equal(await p.evaluate(()=>__sr.gGift),null);
  await p.evaluate(()=>{ __sr.closeGarden(); __sr.openGarden(); }); assert.equal(await p.evaluate(()=>__sr.gGift),null,'only one a day');
  await p.evaluate(()=>{ __sr.closeGarden(); __sr.gState().gift='2020-01-01'; __sr.openGarden(); }); await p.waitForTimeout(300);
  const g2=await p.evaluate(()=>[__sr.gGift.sx,__sr.gGift.sy]); await tapAt(p,g2[0],g2[1]); await p.waitForTimeout(200);
  assert.equal(await p.evaluate(()=>__sr.S.petals),16,'days away do not pile up: still just one gift');
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

];
