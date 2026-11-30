/* Reward Packs: once a day, three cosmetics you can see BEFORE paying; pick one for 25% off. No chance in what is bought, nothing to re-roll. */
const assert=require('assert');
const toBoxes=async p=>{ await p.click('#openThemes'); await p.waitForTimeout(250); await p.click('[data-tab="boxes"]'); await p.waitForTimeout(250); };

module.exports=[

['packs: opening is free and shows all three items first; choosing one costs 25% less and the other two go away', async(e,L)=>{
  const p=await L.open(e);
  await p.evaluate(()=>{ __sr.S.coins=5000; __sr.S.tutSeen=true; });
  await toBoxes(p);
  const P=await p.evaluate(()=>__sr.packToday());
  assert.equal(P.ids.length,3); assert.equal(new Set(P.ids).size,3,'three different items');
  assert.equal(new Set(P.ids.map(k=>k.split(':')[0])).size,3,'three different kinds of item');
  assert.equal(await p.isVisible('[data-act="packtake"]'),false,'nothing can be bought before it is opened');
  await p.click('[data-act="packflip"]'); await p.waitForTimeout(1400);
  assert.equal(await p.evaluate(()=>__sr.S.coins),5000,'opening is free');
  assert.equal(await p.locator('[data-act="packtake"]').count(),3,'all three are shown, each with its price');
  const k=P.ids[1], [sl,id]=k.split(':');
  const price=await p.evaluate(([sl,id])=>__sr.packPrice(sl,id),[sl,id]); const full=await p.evaluate(([sl,id])=>__sr.SHOP[sl][id].coins,[sl,id]);
  assert.equal(price,Math.round(full*.75/10)*10,'25% off');
  await p.click(`[data-act="packtake"][data-id="${k}"]`); await p.waitForTimeout(300);
  assert.equal(await p.evaluate(()=>__sr.S.coins),5000-price);
  assert.ok(await p.evaluate(k=>__sr.S.shop.owned.includes(k),k),'the chosen item is owned');
  assert.equal(await p.locator('[data-act="packtake"]').count(),0,'one per day');
  assert.equal(await p.locator('.pcard.gone').count(),2);
  assert.equal(await p.evaluate(k=>__sr.packTake(k),P.ids[0]),false,'a second pick is refused');
  // the same day, the lineup does not change (nothing to re-roll), even after a reload
  await p.reload(); await p.waitForFunction(()=>document.body.classList.contains('ready')); await p.waitForTimeout(300);
  assert.deepEqual(await p.evaluate(()=>__sr.packToday().ids),P.ids);
  assert.equal(await p.evaluate(()=>__sr.packToday().took),k);
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['packs: a new day brings a new lineup of items you do not own; too few coins just says how many more you need', async(e,L)=>{
  const p=await L.open(e);
  await p.evaluate(()=>{ __sr.S.coins=10; });
  const a=await p.evaluate(()=>__sr.packToday().ids);
  const b=await p.evaluate(()=>{ __sr.S.pack.day='2000-01-01'; return __sr.packToday().ids; });
  assert.equal(b.length,3);
  assert.ok(await p.evaluate(ids=>ids.every(k=>{ const [s,i]=k.split(':'); return !__sr.S.shop.owned.includes(k) && __sr.SHOP[s][i].coins<=1100; }),b),'only items you do not own, and only ordinary priced ones');
  await p.evaluate(()=>__sr.packFlip());
  assert.equal(await p.evaluate(k=>__sr.packTake(k),b[0]),false); assert.equal(await p.evaluate(()=>__sr.S.coins),10,'nothing taken without enough coins');
  // a hand-edited save cannot inject a fake item
  const r=await p.evaluate(()=>{ __sr.S.pack={day:__sr.packToday().day,ids:['topper:nope'],seen:true,took:null}; return __sr.packTake('topper:nope'); });
  assert.equal(r,false);
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

];
