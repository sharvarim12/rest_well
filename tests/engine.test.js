import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateReading,recommend} from '../public/engine.js';
const valid={date:'2026-10-08',sleep_minutes:420,screen_minutes:240,late_screen_minutes:50};
test('rejects invalid calendar date, bounds, and inconsistent evening totals',()=>{for(const r of [{...valid,date:'2026-02-30'},{...valid,sleep_minutes:-1},{...valid,screen_minutes:2},{...valid,late_screen_minutes:121},{...valid,screen_minutes:1.5}])assert.throws(()=>validateReading(r));});
test('strips user identity and forces manual source',()=>{assert.deepEqual(validateReading({...valid,user_id:'attacker',source:'healthkit'}),{...valid,source:'manual'});});
test('bedtime wraps midnight and evening use extends detox',()=>{const p=recommend(valid,{wake:'06:00',target:8});assert.equal(p.bedtime,'22:00');assert.equal(p.detoxStart,'21:00');assert.equal(p.detox,60);assert.equal(p.windDown,30);});
test('missing readings produce a baseline, not a fabricated score',()=>{assert.match(recommend(null).reason,/Log a reading/);assert.equal(recommend(null).detox,30);});
