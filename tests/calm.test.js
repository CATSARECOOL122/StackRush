/* Calm mode: a free whole-app toggle (serif type, a soft sky, a quiet menu) and a quiet round: slow blocks that gently snap in, no score or game over, a tower that is saved between visits,
   an optional session timer, calm music and nature sounds. Nothing in it earns coins, XP, streaks or awards. */
const assert=require('assert');

const go=async(p,n)=>{ for(let i=0;i<n;i++){ await p.evaluate(()=>{ const s=__sr; if(s.state==='playing' && s.cur){ s.cur.x=s.topX+3; document.getElementById('c').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); } }); await p.waitForTimeout(60); } };
const quiet=p=>p.evaluate(()=>{ const s=__sr; s.S.tutSeen=true; s.S.seenTip=true; s.S.tips.calm=1; });

module.exports=[

['calm: a free toggle turns the whole menu quiet (serif, no coins, levels or events) and is remembered', async(e,L)=>{
  const p=await L.open(e); await quiet(p);
  assert.equal(await p.evaluate(()=>document.body.classList.contains('calmmode')),false,'off at first');
  const before=await p.evaluate(()=>[__sr.S.coins,getComputedStyle(document.body).fontFamily]);
  assert.ok(await p.isVisible('#calmCard'),'the Calm card is on the menu');
  await p.click('#calmCard'); await p.waitForTimeout(400);
  assert.equal(await p.evaluate(()=>document.body.classList.contains('calmmode')),true);
  assert.match(await p.evaluate(()=>getComputedStyle(document.body).fontFamily),/Newsreader/,'serif type');
  for(const id of ['#openCampaign','#openAwards','#openSeason','#openThemes','#openModes','#dailyCard']) assert.equal(await p.isVisible(id),false,id+' is hidden in Calm');
  assert.equal(await p.isVisible('.mhead .coinpill'),false,'no coin pill'); assert.equal(await p.isVisible('.mhead .lvl'),false,'no level pill');
  assert.equal(await p.isVisible('#openSettings'),true,'Settings stays');
  assert.match(await p.textContent('#play span'),/BEGIN/); assert.match(await p.textContent('#menu .logo'),/CALM/i);
  assert.equal(await p.evaluate(()=>__sr.S.coins),before[0],'turning it on costs nothing');
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('stackrush.v2')||'{}').calm),true,'saved');
  await p.reload(); await p.waitForFunction(()=>document.body.classList.contains('ready')); await p.waitForTimeout(300);
  assert.equal(await p.evaluate(()=>document.body.classList.contains('calmmode')),true,'still on after a reload');
  await p.click('#calmCard'); await p.waitForTimeout(300);
  assert.equal(await p.evaluate(()=>document.body.classList.contains('calmmode')),false,'off again'); assert.equal(await p.isVisible('#openCampaign'),true); assert.match(await p.textContent('#play span'),/PLAY/);
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['calm: a round is slow, forgiving, and cannot be lost; it earns nothing and counts nowhere', async(e,L)=>{
  const p=await L.open(e); await quiet(p);
  const base=await p.evaluate(()=>{ __sr.startMode('classic'); return __sr.speed(); }); await p.evaluate(()=>__sr.closeThemesNow());
  await p.evaluate(()=>{ __sr.S.calm=true; document.body.classList.add('calm'); }); await p.evaluate(()=>{ const s=__sr; s.calmSetOn(true); });
  await p.waitForTimeout(300);
  const stats=await p.evaluate(()=>{ const s=__sr; return JSON.stringify([s.S.coins,s.S.played,s.S.blocks,s.S.perfects,s.S.daily.perfects,s.S.bestCombo,s.S.maxHeight,Object.keys(s.S.ach).length,s.S.top.length]); });
  await p.click('#play'); await p.waitForTimeout(300); await p.click('#cmGo'); await p.waitForTimeout(600);
  assert.equal(await p.evaluate(()=>[__sr.state,__sr.mode].join()),'playing,calm');
  const sp=await p.evaluate(()=>__sr.speed()); assert.ok(sp<base*.7,`blocks are slower than the normal game (${sp.toFixed(0)} vs ${base.toFixed(0)})`);
  const vs={}; for(const k of ['slow','brisk','medium']){ await p.evaluate(k=>{ __sr.S.calmCfg.speed=k; },k); vs[k]=await p.evaluate(()=>__sr.speed()); }
  assert.ok(Math.abs(vs.slow/vs.medium-.7)<.01 && Math.abs(vs.brisk/vs.medium-.8/.6)<.01 && vs.brisk<base,'Slow < Medium < Brisk, all slower than the normal game '+JSON.stringify(vs));
  for(const id of ['#score']) assert.equal(await p.isVisible(id),true);
  for(const id of ['#coins','#combo','#aux','#speedB','#powerBtn']) assert.equal(await p.isVisible(id),false,id+' hidden');
  assert.equal(await p.isVisible('#endCalm'),true,'a Rest button');
  await go(p,8); assert.equal(await p.evaluate(()=>__sr.score),8,'the number is the height, not a score');
  assert.ok(await p.evaluate(()=>__sr.top.w)>0);
  // a block that is nearly aligned snaps onto the tower (a gentle nudge)
  const pre=await p.evaluate(()=>{ const s=__sr, t=s.top; const o={x:t.x,w:t.w}; s.cur.x=s.topX+s.cur.w*.15; document.getElementById('c').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); return o; });
  await p.waitForTimeout(80); assert.equal(await p.evaluate(()=>__sr.score),9);
  const post=await p.evaluate(()=>({x:__sr.top.x,w:__sr.top.w})); assert.ok(Math.abs(post.x-pre.x)<1 && post.w>=pre.w-1,'a near drop snapped on: nothing was cut off ('+JSON.stringify([pre,post])+')');
  // a full miss never ends it, never costs a life
  for(let i=0;i<4;i++){ await p.evaluate(()=>{ const s=__sr; if(s.cur){ s.cur.x=s.topX>innerWidth/2?2:innerWidth-s.cur.w-2; document.getElementById('c').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); } }); await p.waitForTimeout(150); }
  assert.equal(await p.evaluate(()=>__sr.state),'playing','still going after misses');
  await p.click('#endCalm'); await p.waitForTimeout(1600);
  assert.equal(await p.isVisible('#calmEnd'),true); assert.equal(await p.isVisible('#over'),false,'no game-over screen');
  assert.match(await p.textContent('#ceBig'),/^\d+$/);
  assert.equal(await p.evaluate(()=>{ const s=__sr; return JSON.stringify([s.S.coins,s.S.played,s.S.blocks,s.S.perfects,s.S.daily.perfects,s.S.bestCombo,s.S.maxHeight,Object.keys(s.S.ach).length,s.S.top.length]); }),stats,'no coins, XP, stats, awards or leaderboard entries from Calm');
  assert.equal(await p.evaluate(()=>__sr.S.lastMode),'classic','Calm does not change your normal mode');
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['calm: the tower is saved after every block and can be continued, or replaced after a second tap', async(e,L)=>{
  const p=await L.open(e); await quiet(p);
  await p.evaluate(()=>{ __sr.calmSetOn(true); }); await p.click('#play'); await p.waitForTimeout(300);
  assert.equal(await p.isVisible('[data-cm="start:cont"]'),false,'nothing to continue yet');
  await p.click('#cmGo'); await p.waitForTimeout(500); await go(p,12);
  const tw=await p.evaluate(()=>__sr.calmTowerInfo()); assert.equal(tw.n,12);
  await p.reload(); await p.waitForFunction(()=>document.body.classList.contains('ready')); await p.waitForTimeout(300);
  assert.equal(await p.evaluate(()=>__sr.calmTowerInfo().n),12,'it survives a reload');
  assert.match(await p.textContent('#playSub'),/12/);
  await p.click('#play'); await p.waitForTimeout(300);
  assert.equal(await p.isVisible('[data-cm="start:cont"]'),true); assert.equal(await p.isVisible('[data-cm="start:new"]'),true);
  await p.click('#cmGo'); await p.waitForTimeout(700);
  assert.equal(await p.evaluate(()=>__sr.score),12,'continues where it stopped'); await go(p,2); assert.equal(await p.evaluate(()=>__sr.score),14);
  await p.click('#endCalm'); await p.waitForTimeout(1500);
  const slide=v=>p.evaluate(v=>{ const r=document.getElementById('crSlide'); r.value=v; r.dispatchEvent(new Event('input',{bubbles:true})); if(v<98) r.dispatchEvent(new Event('change',{bubbles:true})); },v);
  await p.click('#ceNew'); await p.waitForTimeout(200);
  assert.equal(await p.isVisible('#calmReset'),true,'starting over asks first'); assert.match(await p.textContent('#crText'),/14 blocks/);
  await p.click('#crCancel'); await p.waitForTimeout(200);
  assert.equal(await p.isVisible('#calmReset'),false); assert.equal(await p.evaluate(()=>__sr.calmTowerInfo().n),14,'Cancel keeps the tower');
  await p.click('#ceNew'); await p.waitForTimeout(200); await slide(60); await p.waitForTimeout(400);
  assert.equal(await p.evaluate(()=>[__sr.calmTowerInfo().n,+document.getElementById('crSlide').value]).then(a=>a.join()),'14,0','a half slide springs back and changes nothing');
  await slide(100); await p.waitForTimeout(700);
  assert.equal(await p.evaluate(()=>[__sr.state,__sr.score].join()),'playing,0','sliding all the way starts a fresh tower');
  await p.click('#endCalm'); await p.waitForTimeout(1500); await p.evaluate(()=>__sr.closeThemesNow()); await p.waitForTimeout(200);
  await p.evaluate(()=>{ __sr.S.calmTower={r:[[.3,.4,6]],n:6,secs:60}; }); await p.click('#play'); await p.waitForTimeout(300);
  await p.click('[data-cm="start:new"]'); await p.click('#cmGo'); await p.waitForTimeout(200);
  assert.equal(await p.isVisible('#calmReset'),true,'choosing Start a new one and BEGIN asks too');
  await p.evaluate(()=>history.back()); await p.waitForTimeout(300); assert.equal(await p.isVisible('#calmReset'),false,'Back cancels'); assert.equal(await p.evaluate(()=>__sr.calmTowerInfo().n),5);
  await p.click('#cmGo'); await p.waitForTimeout(200); await slide(100); await p.waitForTimeout(700); assert.equal(await p.evaluate(()=>__sr.score),0);
  assert.equal(await p.evaluate(()=>__sr.calmTowerInfo()),null);
  // a hand-edited save cannot break it
  const bad=await p.evaluate(()=>{ const s=__sr; s.S.calmTower={b:[[5,5],'x',[.2,.4],[.2,.4]],secs:-4}; return 1; });
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['calm: the session timer ends the round gently after the next block, with a quiet note about stretching after a long one', async(e,L)=>{
  const p=await L.open(e); await quiet(p);
  await p.evaluate(()=>{ __sr.calmSetOn(true); }); await p.click('#play'); await p.waitForTimeout(300);
  await p.click('[data-cm="timer:5"]'); assert.equal(await p.evaluate(()=>__sr.S.calmCfg.timer),5);
  await p.click('#cmGo'); await p.waitForTimeout(500);
  assert.match(await p.textContent('#calmT'),/4:5\d left|5:00 left/);
  await go(p,3);
  await p.evaluate(()=>{ __sr.calmSt.sec=__sr.calmSt.s0+5*60+1; }); await p.waitForTimeout(300);
  assert.equal(await p.evaluate(()=>__sr.calmSt.ending),true,'time is up: waiting for the block');
  assert.equal(await p.evaluate(()=>__sr.state),'playing','it does not cut a block in half');
  await go(p,1); await p.waitForTimeout(2200);
  assert.equal(await p.isVisible('#calmEnd'),true); assert.match(await p.textContent('#ceTitle'),/quiet while/);
  await p.evaluate(()=>{ __sr.S.calmCfg.timer=0; }); await p.click('#ceKeep'); await p.waitForTimeout(500);
  await p.evaluate(()=>{ __sr.calmSt.sec=__sr.calmSt.s0+30*60; }); await p.click('#endCalm'); await p.waitForTimeout(1500);
  assert.match(await p.textContent('#ceSub'),/stretch/i);
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['calm: music tracks, nature sounds and the sky (dawn, day, dusk, night) all work', async(e,L)=>{
  const p=await L.open(e); await quiet(p);
  await p.evaluate(()=>{ __sr.calmSetOn(true); }); await p.click('#play'); await p.waitForTimeout(300);
  await p.click('[data-cm="track:moonlit"]'); assert.deepEqual(await p.evaluate(()=>[__sr.S.music,__sr.S.calmCfg.track]),[true,'moonlit']);
  await p.click('[data-cm="track:off"]'); assert.equal(await p.evaluate(()=>__sr.S.music),false);
  await p.click('[data-cm="track:drift"]'); assert.equal(await p.evaluate(()=>__sr.S.music),true);
  for(const k of ['rain','ocean','wind','night','off']){
    await p.click(`[data-cm="nature:${k}"]`); await p.waitForTimeout(250);
    assert.equal(await p.evaluate(()=>__sr.nat?__sr.nat.kind:'off'),k,'nature sound '+k);
  }
  await p.click('[data-cm="nature:ocean"]'); await p.waitForTimeout(200);
  await p.evaluate(()=>{ __sr.S.mute=true; __sr.calmAudioSync(); }); assert.equal(await p.evaluate(()=>__sr.nat),null,'muting silences it');
  await p.evaluate(()=>{ __sr.S.mute=false; __sr.calmAudioSync(); });
  assert.deepEqual(await p.evaluate(()=>[0,5,8,9,12,17,19,20,22,23,4.5].map(h=>+__sr.hourToPhase(h).toFixed(2))),[3.44,0,.75,1,1.38,2,2.67,3,3.22,3.33,3.94],'hours map to a place in the cycle');
  // draw the sky at each time of day
  for(const h of [6,12,18,23]){
    await p.evaluate(h=>{ const d=new Date(2026,10,30,h,0,0); __sr.setNow(d.getTime()); },h); await p.waitForTimeout(250);
    const c=await p.evaluate(()=>__sr.calmSky.c); assert.ok(c>=0 && c<4,'phase '+c);
  }
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

['calm: the sheet and the end screen fit small phones and long languages', async(e,L)=>{
  for(const [w,h,lang] of [[320,568,'de'],[360,640,'ru'],[390,844,'id'],[412,915,'tr']]){
    const p=await L.open(e,{ctx:{viewport:{width:w,height:h},locale:lang}}); await quiet(p);
    await p.evaluate(l=>{ __sr.S.lang=l; },lang);
    await p.evaluate(()=>{ __sr.calmSetOn(true); __sr.S.calmTower={r:[[.3,.4,3]],n:3,secs:600}; }); await p.waitForTimeout(300);
    const fit=async(name)=>{ const r=await p.evaluate(()=>{ const bad=[]; for(const el of document.querySelectorAll('.screen:not(.hidden) *, #menu *')){ if(el.closest('.hidden')) continue; const b=el.getBoundingClientRect(); if(b.width===0||b.height===0) continue; if(b.right>innerWidth+1||b.left<-1) bad.push((el.id||el.className||el.tagName)+':'+Math.round(b.left)+'-'+Math.round(b.right)); } return bad.slice(0,5); }); assert.deepEqual(r,[],`${name} at ${w}x${h} ${lang}: ${JSON.stringify(r)}`); };
    await fit('menu'); await p.click('#play'); await p.waitForTimeout(300); await fit('sheet');
    await p.click('#cmGo'); await p.waitForTimeout(400); await go(p,3); await p.click('#endCalm'); await p.waitForTimeout(1500); await fit('end');
    assert.deepEqual(p.errs,[]); await L.close(p);
  }
}],

['calm: a tower taller than 2,000 blocks is saved and reloaded at its real height (it used to snap back to 1,999), and towers that were cut are restored', async(e,L)=>{
  const p=await L.open(e);
  await p.evaluate(()=>{ __sr.S.tips.calm=1; __sr.calmSetOn(true); });
  await p.click('#play'); await p.waitForTimeout(300); await p.click('#cmGo'); await p.waitForTimeout(500);
  await p.evaluate(()=>{ __sr.fillTower(2369); });
  await p.evaluate(()=>{ const s=__sr; s.cur.x=s.topX+1; document.getElementById('c').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); }); await p.waitForTimeout(200);
  assert.equal(await p.evaluate(()=>__sr.calmTowerInfo().n),2370,'saved at full height');
  assert.ok(await p.evaluate(()=>localStorage.getItem('stackrush.v2').length)<200000,'and compactly');
  await p.reload(); await p.waitForFunction(()=>document.body.classList.contains('ready')); await p.waitForTimeout(300);
  assert.equal(await p.evaluate(()=>__sr.calmTowerInfo().n),2370,'still 2,370 after a reload (not 1,999)');
  await p.click('#play'); await p.waitForTimeout(300); await p.click('#cmGo'); await p.waitForTimeout(700);
  assert.equal(await p.evaluate(()=>__sr.score),2370,'continues from 2,370');
  await L.close(p);
  // a save that was already cut to 2,000 blocks gets the player's real best height back, once
  const cut=Array.from({length:2000},()=>[.3,.4]);
  const q=await L.open(e);
  await q.evaluate(c=>{ localStorage.setItem('stackrush.v2',JSON.stringify({calm:true,calmBest:2370,calmTower:{b:c,secs:9000}})); },cut);
  await q.reload(); await q.waitForFunction(()=>document.body.classList.contains('ready')); await q.waitForTimeout(300);
  assert.deepEqual(await q.evaluate(()=>[__sr.calmTowerInfo().n,__sr.S.calmBest,__sr.S.calmFix]),[2370,2370,1],'restored to the recorded best of 2,370');
  await q.reload(); await q.waitForFunction(()=>document.body.classList.contains('ready')); await q.waitForTimeout(300);
  assert.equal(await q.evaluate(()=>__sr.calmTowerInfo().n),2370,'and it stays there');
  assert.deepEqual(q.errs,[]); await L.close(q);
}],

['Calm on or off stays as you left it after a reload or closing the app', async(e,L)=>{
  const p=await L.open(e); await p.evaluate(()=>{ __sr.S.tips.calm=1; });
  await p.click('#calmCard'); await p.waitForTimeout(200); assert.equal(await p.evaluate(()=>__sr.S.calm),true);
  const reopen=async()=>{ await p.reload(); await p.waitForFunction(()=>window.__sr); await p.waitForTimeout(300); return p.evaluate(()=>[__sr.S.calm,document.body.classList.contains('calmmode')]); };
  assert.deepEqual(await reopen(),[true,true],'still on');
  await p.click('#calmCard'); await p.waitForTimeout(200);
  assert.deepEqual(await reopen(),[false,false],'still off');
  assert.deepEqual(p.errs,[]); await L.close(p);
}],

];
