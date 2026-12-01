/* Calm garden: petals are earned only by building in Calm (never bought, never coins), spent on a Japanese garden and its animals.
   Pets can be fed once a day for a happy moment; nothing bad ever happens if a day is missed. */
const assert=require('assert');
const go=async(p,n)=>{ for(let i=0;i<n;i++){ await p.evaluate(()=>{ const s=__sr; if(s.state==='playing' && s.cur){ s.cur.x=s.topX+2; document.getElementById('c').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); } }); await p.waitForTimeout(60); } };

module.exports=[

['garden: building in Calm earns petals (2 for a perfect landing, a bonus at milestones); coins are untouched', async(e,L)=>{
  const p=await L.open(e);
  await p.evaluate(()=>{ __sr.S.tips.calm=1; __sr.calmSetOn(true); });
  const coins=await p.evaluate(()=>__sr.S.coins);
  await p.click('#play'); await p.waitForTimeout(300); await p.click('#cmGo'); await p.waitForTimeout(500);
  await go(p,10);
  const pet=await p.evaluate(()=>__sr.S.petals);
  assert.equal(pet,10*2+10,'ten perfect landings (2 each) plus the 10-high milestone bonus');
  assert.match(await p.textContent('#calmT'),/30 petals/);
  assert.equal(await p.evaluate(()=>__sr.S.coins),coins,'no coins');
  await p.click('#endCalm'); await p.waitForTimeout(1500);
  assert.match(await p.textContent('#ceSub'),/\+30 petals/);
  assert.equal(await p.isVisible('#ceGarden'),true,'a My garden button on the end screen');
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['garden: items cost petals, need what they stand on, and animals can be fed once a day with no penalty for missed days', async(e,L)=>{
  const p=await L.open(e);
  await p.evaluate(()=>{ __sr.S.tips.calm=1; __sr.calmSetOn(true); __sr.S.petals=20; });
  await p.waitForTimeout(300);
  assert.equal(await p.isVisible('#gardenBtn'),true,'My garden on the Calm menu');
  await p.click('#gardenBtn'); await p.waitForTimeout(500);
  assert.equal(await p.isVisible('#garden'),true);
  assert.equal(await p.evaluate(()=>{ const c=document.getElementById('gcv').getBoundingClientRect(); return c.width>200 && c.height>150 && c.top>40; }),true,'the scene is a picture at the top, not stretched behind the page');
  assert.equal(await p.evaluate(()=>__sr.gBuild('pond')),false,'not enough petals'); assert.equal(await p.evaluate(()=>__sr.S.petals),20);
  await p.click('[data-g="build"][data-id="moss"]'); await p.waitForTimeout(200);
  assert.deepEqual(await p.evaluate(()=>[__sr.S.petals,__sr.S.garden.own]),[5,['moss']]);
  await p.evaluate(()=>{ __sr.S.petals=2000; });
  assert.equal(await p.evaluate(()=>__sr.gBuild('bridge')),false,'the bridge needs the pond'); assert.equal(await p.evaluate(()=>__sr.gBuild('koi')),false,'koi need the pond');
  assert.equal(await p.evaluate(()=>__sr.gBuild('pond') && __sr.gBuild('bridge') && __sr.gBuild('koi') && __sr.gBuild('rabbit')),true);
  assert.equal(await p.evaluate(()=>__sr.gBuild('pond')),false,'no buying twice');
  // feeding
  await p.evaluate(()=>__sr.renderGarden&&0);
  assert.equal(await p.evaluate(()=>__sr.gFeed('rabbit')),true,'fed');
  assert.equal(await p.evaluate(()=>__sr.gFeed('rabbit')),false,'once a day (a second tap still shows hearts)');
  assert.equal(await p.evaluate(()=>__sr.gFeed('fox')),false,'cannot feed an animal you do not have');
  // a week away: the bunny is still there and still happy to see you
  await p.evaluate(()=>{ __sr.S.garden.fed.rabbit='2026-01-01'; });
  assert.ok(await p.evaluate(()=>__sr.S.garden.own.includes('rabbit')),'pets never leave');
  assert.equal(await p.evaluate(()=>__sr.gFeed('rabbit')),true,'and can be fed again');
  // Back closes it
  await p.evaluate(()=>history.back()); await p.waitForTimeout(400);
  assert.equal(await p.isVisible('#garden'),false);
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['garden: a hand-edited save cannot add unknown items or break it', async(e,L)=>{
  const p=await L.open(e,{init:()=>{ localStorage.setItem('stackrush.v2',JSON.stringify({petals:-5,garden:{own:['tree','spaceship','tree'],fed:{tree:'nope',cat:'2026-01-01'}}})); }});
  assert.deepEqual(await p.evaluate(()=>[__sr.S.petals,__sr.S.garden.own,__sr.S.garden.fed]),[0,['tree'],{cat:'2026-01-01'}]);
  await p.evaluate(()=>{ __sr.calmSetOn(true); __sr.openGarden('menu'); }); await p.waitForTimeout(400);
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

];
