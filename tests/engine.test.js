import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateReading,recommend,recoveryPlan} from '../public/engine.js';
const valid={date:'2026-10-08',sleep_minutes:420,screen_minutes:240,late_screen_minutes:50};
test('rejects invalid calendar date, bounds, and inconsistent evening totals',()=>{for(const r of [{...valid,date:'2026-02-30'},{...valid,sleep_minutes:-1},{...valid,screen_minutes:2},{...valid,late_screen_minutes:121},{...valid,screen_minutes:1.5}])assert.throws(()=>validateReading(r));});
test('strips user identity and forces manual source',()=>{assert.deepEqual(validateReading({...valid,user_id:'attacker',source:'healthkit'}),{...valid,source:'manual'});});
test('bedtime wraps midnight and evening use extends detox',()=>{const p=recommend(valid,{wake:'06:00',target:8});assert.equal(p.bedtime,'22:00');assert.equal(p.detoxStart,'21:00');assert.equal(p.detox,60);assert.equal(p.windDown,30);});
test('missing readings produce a baseline, not a fabricated score',()=>{assert.match(recommend(null).reason,/Log a reading/);assert.equal(recommend(null).detox,30);});

test('recovery uses distinct recent nights and keeps screens off throughout the routine',()=>{
 const p=recoveryPlan([{...valid,date:'2026-10-08',late_screen_minutes:15},{...valid,date:'2026-10-07'}],{wake:'07:00',target:8},'2026-10-08');
 assert.equal(p.windDown,40);
 assert.equal(p.windStart,'22:20');
 assert.equal(p.detoxStart,'22:20');
 assert.match(p.reason,/2 of 2/);
});
test('stale readings do not personalize tonight’s recovery',()=>{
 const p=recoveryPlan([valid],{wake:'07:00',target:8},'2026-10-20');
 assert.equal(p.windDown,20);
 assert.match(p.reason,/No check-ins/);
});

test('default plan shows relative guidance without a wake time',()=>{
 const p=recoveryPlan([],{},'2026-11-12');
 assert.equal(p.target,9);assert.equal(p.bedtime,null);assert.equal(p.detoxStart,null);assert.equal(p.screenBudget,30);
});
test('screen budget is capped and only the three latest eligible nights count',()=>{
 const p=recoveryPlan([6,7,8,9,12,13].map((d,i)=>({...valid,date:'2026-11-'+String(d).padStart(2,'0'),sleep_minutes:[420,420,540,540,540,420][i]})),{wake:'07:00',screenBudget:90},'2026-11-12');
 assert.equal(p.windDown,20);assert.equal(p.screenBudget,60);assert.equal(p.screenStart,'20:00');assert.equal(p.detoxStart,'21:00');assert.equal(p.bedtime,'22:00');
});
