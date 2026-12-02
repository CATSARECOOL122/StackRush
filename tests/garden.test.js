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
  const p=await L.open(e); await p.evaluate(()=>{ __sr.S.petals=20; }); await openG(p);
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
  assert.equal(await p.evaluate(()=>__sr.S.gd.home.lvl),2,'the house is saved');
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

];
