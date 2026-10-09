import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';
const env={SUPABASE_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'public'};
test('readings require a bearer token',async()=>{const r=await worker.fetch(new Request('https://app.test/api/readings'),env);assert.equal(r.status,401)});
test('unconfigured service reports demo mode',async()=>{const r=await worker.fetch(new Request('https://app.test/api/config'),{});assert.equal((await r.json()).configured,false)});
test('invalid token cannot access database',async()=>{const original=globalThis.fetch;globalThis.fetch=async()=>new Response('{}',{status:401});try{const r=await worker.fetch(new Request('https://app.test/api/readings',{headers:{Authorization:'Bearer bad'}}),env);assert.equal(r.status,401)}finally{globalThis.fetch=original}});
test('save binds identity to verified user and forwards user token',async()=>{const original=globalThis.fetch;let saved;globalThis.fetch=async(url,opts)=>{if(url.endsWith('/auth/v1/user'))return Response.json({id:'verified'});saved=opts;return Response.json([])};try{const r=await worker.fetch(new Request('https://app.test/api/readings',{method:'POST',headers:{Authorization:'Bearer good'},body:JSON.stringify({date:'2026-10-08',sleep_minutes:480,screen_minutes:100,late_screen_minutes:20,user_id:'attacker'})}),env);assert.equal(r.status,201);assert.equal(JSON.parse(saved.body).user_id,'verified');assert.equal(saved.headers.Authorization,'Bearer good')}finally{globalThis.fetch=original}});
