import {validateReading} from '../public/engine.js';
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export default {async fetch(req,env) {
 const url=new URL(req.url);
 if(!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
 if(url.pathname==='/api/config' && req.method==='GET') return json({configured:Boolean(env.SUPABASE_URL&&env.SUPABASE_PUBLISHABLE_KEY),url:env.SUPABASE_URL||'',key:env.SUPABASE_PUBLISHABLE_KEY||''});
 if(!env.SUPABASE_URL||!env.SUPABASE_PUBLISHABLE_KEY) return json({error:'Supabase is not configured. Use demo mode.'},503);
 const auth=req.headers.get('Authorization')||'';
 if(!auth.startsWith('Bearer ')) return json({error:'Sign in first.'},401);
 const headers={apikey:env.SUPABASE_PUBLISHABLE_KEY,Authorization:auth,'Content-Type':'application/json'};
 try {
 const check=await fetch(env.SUPABASE_URL+'/auth/v1/user',{headers});
 if(!check.ok) return json({error:'Session expired. Sign in again.'},401);
 const user=await check.json();
 if(url.pathname!='/api/readings') return json({error:'Not found'},404);
 if(req.method==='GET') {
 const res=await fetch(env.SUPABASE_URL+'/rest/v1/daily_readings?select=date,sleep_minutes,screen_minutes,late_screen_minutes,source&order=date.desc&limit=90',{headers});
 return res.ok?json(await res.json()):json({error:'Unable to load readings.'},502);
 }
 if(req.method==='POST') {
 if(Number(req.headers.get('content-length')||0)>4096) return json({error:'Request too large'},413);
 const body=await req.text(); if(body.length>4096) return json({error:'Request too large'},413);
 let reading; try {reading=validateReading(JSON.parse(body));} catch(e){return json({error:e.message},400);}
 const res=await fetch(env.SUPABASE_URL+'/rest/v1/daily_readings?on_conflict=user_id,date',{method:'POST',headers:{...headers,Prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify({...reading,user_id:user.id})});
 return res.ok?json(await res.json(),201):json({error:'Unable to save reading.'},502);
 }
 if(req.method==='DELETE') {
 const res=await fetch(env.SUPABASE_URL+'/rest/v1/daily_readings?user_id=eq.'+encodeURIComponent(user.id),{method:'DELETE',headers});
 return res.ok?json({deleted:true}):json({error:'Unable to delete readings.'},502);
 }
 return json({error:'Method not allowed'},405);
 } catch {return json({error:'Service unavailable. Try again.'},503);}
}};
