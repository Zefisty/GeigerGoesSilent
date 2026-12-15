const assert=require('node:assert/strict');
const {runtime}=require('./runtime.cjs');
let passed=0;const test=(name,fn)=>{fn();console.log('PASS '+name);passed++;};
test('expansion adds weather, mutation and cloud-safe defaults without changing old save keys',()=>{const r=runtime(),s=r.S.fresh();assert.equal(r.S.VERSION,16);assert.equal(s.weather.id,'clear');assert.equal(s.mutation.stage,0);assert.equal(s.cloudSync.status,'offline');assert.equal(r.ctx.window.ZoneRPGSave.KEYS.manual,'zonerpg_manual_save');});
test('weather changes only after duration and persists through sanitize',()=>{const r=runtime(),s=r.S.fresh();s.worldClock=6;s.weather.endsAt=6;const changed=r.ctx.window.ZoneRPGExpansion.tick(s,0);assert.equal(changed,true);const restored=r.S.sanitize(s,r.I.items,r.W);assert.ok(r.ctx.window.ZoneRPGExpansion.WEATHER[restored.weather.id]);});
test('infection exposes staged choice and never transforms without acceptance',()=>{const r=runtime(),s=r.S.fresh();r.ctx.window.ZoneRPGExpansion.expose(s,70);assert.equal(s.mutation.stage,2);assert.notEqual(s.mutation.stage,3);assert.equal(r.ctx.window.ZoneRPGExpansion.choose(s,'accept'),true);assert.equal(s.mutation.stage,3);});
test('cloud adapter exposes offline state until real owner configuration',()=>{const r=runtime();assert.equal(r.ctx.window.GeigerCloud.state().status,'offline');assert.equal(typeof r.ctx.window.GeigerCloud.signIn,'function');});
test('kits and weapon modifications are data-driven and distinct',()=>{const r=runtime(),x=r.ctx.window.ZoneRPGExpansion;assert.ok(x.kitsFor('soldier').combat.items.ammo918);assert.ok(x.kitsFor('medic').rescue.items.medkit);assert.notDeepEqual(x.MODS.optic.effect,x.MODS.extended.effect);});
console.log(passed+' expansion checks passed.');
