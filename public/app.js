import {validateReading,recoveryPlan} from './engine.js';
const $=id=>document.getElementById(id), day=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const themePicker=$('theme-picker');
function applyTheme(value){
  const theme=[...themePicker.options].some(option=>option.value===value)?value:'sage';
  document.documentElement.dataset.theme=theme;
  themePicker.value=theme;
}
applyTheme(localStorage.getItem('rw-theme'));
themePicker.addEventListener('change',()=>{
  applyTheme(themePicker.value);
  localStorage.setItem('rw-theme',themePicker.value);
});
let settings=JSON.parse(localStorage.getItem('rw-goals')||'{}'),token=sessionStorage.getItem('rw-token'),config={},readings=[],demo=true;
const toast=s=>{$('toast').textContent=s;$('toast').style.display='block';setTimeout(()=>$('toast').style.display='none',4500)};
const duration=n=>`${Math.floor(n/60)}h ${n%60}m`;
const sample=()=>[390,435,420,465,405,450,420].map((sleep,i)=>{let d=new Date();d.setDate(d.getDate()-6+i);return {date:day(d),sleep_minutes:sleep,screen_minutes:[270,210,240,180,300,200,245][i],late_screen_minutes:[45,20,40,10,70,15,50][i],source:'sample'}}).reverse();
async function api(method='GET',body){const res=await fetch('/api/readings',{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const data=await res.json();if(!res.ok)throw Object.assign(Error(data.error),{status:res.status});return data;}
let supportOwner, supportEntries=new Map(), dismissedSupport='';
function supportSession(){
  if(supportOwner!==token){
    supportOwner=token;supportEntries=new Map();dismissedSupport='';
  }
}
function renderSupport(plan){
  supportSession();
  const today=day(), cutoff=new Date(today+'T00:00:00Z');
  cutoff.setUTCDate(cutoff.getUTCDate()-6);
  const since=cutoff.toISOString().slice(0,10);
  const recent=readings.filter(r=>r.source!=='sample'&&r.date>=since&&r.date<=today);
  const feelings=[...supportEntries].filter(([date])=>date>=since&&date<=today);
  const latest=feelings.sort(([a],[b])=>b.localeCompare(a))[0]?.[1];
  const repeated=feelings.filter(([,e])=>e.stress>=4||e.worry>=4).length>=2;
  const rough=recent.filter(r=>r.sleep_minutes<plan.target*60||r.late_screen_minutes>30).length;
  let kind='',title='',message='';
  if(latest?.impact==='yes'||repeated){
    kind='reach';title='Reach out for support';message='You don’t have to handle this alone. Consider talking with a trusted adult, school counselor, or healthcare professional.';
  }else if(latest?.stress===5||latest?.worry===5){
    kind='now';title='Support check-in';message='Sounds like today was a lot. Want to take a quiet break or talk with someone you trust?';
  }else if(rough>=2&&!supportEntries.has(today)){
    kind='check';title='How have you been feeling?';message='You’ve logged a few shorter nights or evenings with more screen time. Want to check in on how you’re feeling?';
  }else if(rough){
    kind='reset';title='Evening reset';message='Want to try putting your phone away a little earlier tonight?';
  }
  const card=$('support-card'), key=today+kind;
  card.hidden=!kind||dismissedSupport===key;
  $('support-title').textContent=title;$('support-message').textContent=message;
  $('support-checkin').hidden=kind!=='check';
  $('support-dismiss').onclick=()=>{dismissedSupport=key;card.hidden=true};
}
let exploringDemo=false;
function syncWelcome(){
  document.body.classList.toggle('show-welcome',!token&&!exploringDemo);
}
$('welcome-signin').onclick=()=>$('account').click();
$('welcome-signup').onclick=()=>$('create-account').click();
$('welcome-demo').onclick=()=>{
  exploringDemo=true;syncWelcome();$('checkin').focus();
};
syncWelcome();
function render(){syncWelcome();const latest=readings[0],plan=recoveryPlan(readings,settings,day());renderSupport(plan);$('screen-time-total').textContent=latest?duration(latest.screen_minutes):'—';$('screen-time-late').textContent=latest?latest.late_screen_minutes+' min':'—';$('screen-time-date').textContent=latest?(latest.source==='sample'?'Sample reading · ':'Latest reading · ')+latest.date:'No screen time logged yet.';$('plan-goals').textContent=(settings.target?'Sleep goal: ':'Default sleep goal: ')+plan.target+' hours.';$('mode').textContent=demo?'Demo · sample / browser readings':'Private account · manual readings';$('account').textContent=token?'Sign out':'Sign in';$('create-account').hidden=Boolean(token);$('profile-open').hidden=!token;$('account').hidden=Boolean(token);$('sleep').textContent=latest?duration(latest.sleep_minutes):'No readings';$('screen').textContent=latest?duration(latest.screen_minutes):'—';$('late').textContent=latest?latest.late_screen_minutes+' min':'—';$('sleep-note').textContent=latest?`${latest.date} · Goal ${plan.target} hours`:'Log your first day';$('detox-time').textContent=plan.detoxStart??'—';$('detox-note').textContent=`Try ${plan.detox} minutes without screens before bed.`;$('wind-time').textContent=plan.windStart??'—';$('wind-routine').textContent=plan.windDown+' min before bed · '+plan.routine;$('bedtime').textContent=plan.bedtime??'—';$('bed-note').textContent=plan.wake?`A ${plan.target}-hour window before your ${plan.wake} wake-up.`:'Set your wake-up time in Goals & connections for exact times.';$('screen-plan').textContent=plan.screenBudget?`Up to ${plan.screenBudget} recreational screen minutes ${plan.wake?'between '+plan.screenStart+' and '+plan.detoxStart:'in the final two hours before bed, before your screen-free window'}. Then put recreational screens away.`:'Plan no recreational screen time in the final two hours before bed.';$('reason').textContent=plan.reason;
const chart=$('chart');
chart.replaceChildren();
const recent=readings.slice(0,7).reverse();
chart.setAttribute('aria-label',recent.length
  ? 'Sleep and screen time comparison. Horizontal axis: date. Vertical axis: hours. '+recent.map(r=>`${r.date}: sleep ${duration(r.sleep_minutes)}, screens ${duration(r.screen_minutes)}`).join('; ')
  : 'No readings yet');
if(recent.length){
  const largestHours=Math.max(10,...recent.flatMap(r=>[r.sleep_minutes/60,r.screen_minutes/60]));
  const tickStep=largestHours>12?4:2;
  const maxHours=Math.ceil(largestHours/tickStep)*tickStep;
  const yTitle=document.createElement('span');
  yTitle.className='chart-y-title';yTitle.textContent='Hours';
  const yAxis=document.createElement('div');yAxis.className='chart-y-axis';
  const viewport=document.createElement('div');viewport.className='chart-viewport';
  viewport.tabIndex=0;viewport.setAttribute('role','group');
  viewport.setAttribute('aria-label','Reading dates and bars; scroll horizontally to view all dates');
  const plot=document.createElement('div');plot.className='chart-plot';
  const grid=document.createElement('div');grid.className='chart-grid';grid.setAttribute('aria-hidden','true');
  for(let hours=0;hours<=maxHours;hours+=tickStep){
    const tick=document.createElement('span');tick.className='chart-tick';
    tick.textContent=String(hours);tick.style.bottom=`${hours/maxHours*100}%`;yAxis.append(tick);
    const line=document.createElement('span');line.className='chart-gridline';
    line.style.bottom=`${hours/maxHours*100}%`;grid.append(line);
  }
  plot.append(grid);
  for(const r of recent){
    const group=document.createElement('div');group.className='group';
    const bars=document.createElement('div');bars.className='bars';
    for(const [key,cl] of [['sleep_minutes',''],['screen_minutes','screen']]){
      const bar=document.createElement('div');bar.className='bar '+cl;
      bar.style.height=`${r[key]/(maxHours*60)*180}px`;
      bar.title=`${r.date}: ${key==='sleep_minutes'?'Sleep':'Screens'} ${duration(r[key])}`;
      const value=document.createElement('span');value.className='bar-value';
      value.textContent=`${Math.floor(r[key]/60)}:${String(r[key]%60).padStart(2,'0')}`;
      bar.append(value);bars.append(bar);
    }
    const date=document.createElement('small');date.className='chart-date';date.textContent=r.date.slice(5);date.title=r.date;
    group.append(bars,date);plot.append(group);
  }
  viewport.append(plot);
  const xTitle=document.createElement('span');xTitle.className='chart-x-title';xTitle.textContent='Date (MM-DD)';
  chart.append(yTitle,yAxis,viewport,xTitle);
}else chart.textContent='Your trends will appear after your first check-in.';
$('rows').replaceChildren();for(const r of readings){const tr=document.createElement('tr');[r.date,duration(r.sleep_minutes),duration(r.screen_minutes),r.late_screen_minutes+' min',r.source].forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.append(td)});$('rows').append(tr)}$('history-status').textContent=demo?'Demo mode: readings stay in this browser. Sample data is labeled.':'Your latest 90 readings. Only your account can access them.';const f=$('goals');f.elements.namedItem("target").value=plan.target;f.wake.value=settings.wake??'';f.elements.namedItem('screenBudget').value=settings.screenBudget??'';
}
async function load(){demo=!token;readings=demo?JSON.parse(localStorage.getItem('rw-demo')||'null')||sample():await api();readings.sort((a,b)=>b.date.localeCompare(a.date));render()}
$('today').textContent=new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{['dashboard','history','goals-connections','screen-time','settings'].forEach(id=>$(id).hidden=id!==b.dataset.page);document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x===b))});
const openLog=()=>{$('reading').reset();$('reading').elements.namedItem('date').value=day();$('log').showModal()};$('checkin').onclick=openLog;$('manual').onclick=openLog;$('screen-time-log').onclick=openLog;$('support-checkin').onclick=openLog;document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
$('reading').onsubmit=async e=>{
  e.preventDefault();
  const form=e.currentTarget,button=e.submitter||form.querySelector('button.primary');
  if(button.disabled)return;
  const fields=new FormData(form);
  button.disabled=true;
  try{
    const r=validateReading({date:String(fields.get('date')??''),sleep_minutes:Math.round(Number(fields.get('sleep'))*60),screen_minutes:Number(fields.get('screen')),late_screen_minutes:Number(fields.get('late'))});
    if(demo){
      const saved=JSON.parse(localStorage.getItem('rw-demo')||'[]');
      localStorage.setItem('rw-demo',JSON.stringify([...(saved||[]).filter(x=>x.date!==r.date),r]));
    }else await api('POST',r);
    supportSession();
    const rating=name=>{
      const value=Number(fields.get(name));
      return Number.isInteger(value)&&value>=1&&value<=5?value:null;
    };
    const stress=rating('stress'),worry=rating('worry'),impact=fields.get('impact');
    if(stress!==null||worry!==null||impact)supportEntries.set(r.date,{stress,worry,impact});
    else supportEntries.delete(r.date);
    $('log').close();
    try{await load();toast('Reading saved. Your evening plan is ready.')}
    catch{toast('Reading saved. Refresh to see the updated history.')}
  }catch(e){toast(e.message||'Could not save your reading. Try again.')}
  finally{button.disabled=false}
};
$('goals').onsubmit=e=>{e.preventDefault();settings={target:Number(e.target.elements.namedItem("target").value),wake:e.target.wake.value,screenBudget:e.target.elements.namedItem('screenBudget').valueAsNumber};localStorage.setItem('rw-goals',JSON.stringify(settings));render();toast('Goals saved.')};
$('account').onclick=async()=>{if(token){exploringDemo=false;token=null;sessionStorage.removeItem('rw-token');await load();toast('Signed out. Demo mode is active.')}else{$('login-status').textContent='';$('auth-info').textContent=config.configured?'Sign in to save readings securely.':'Cloud storage is not configured yet. Demo mode works without an account.';$('auth').showModal()}};
function authMessage(data,status,fallback){
  if(status===429)return 'Too many requests. Wait before trying again. If the email limit persists, contact Restwise support.';
  if(data.error_code==='email_not_confirmed')return 'Confirm your email before signing in. Check your inbox and spam folder.';
  if(data.error_code==='invalid_credentials')return 'Email or password is incorrect. Try again or reset your password.';
  return fallback;
}
async function submitCredentials(e,signup){
  e.preventDefault();
  const form=e.currentTarget,status=$(signup?'signup-status':'login-status');
  const button=form.querySelector('button.primary');
  if(button.disabled)return;
  if(!config.configured){status.textContent='Accounts are temporarily unavailable. Please try again later.';return}
  if(signup&&form.password.value!==form.confirmation.value){status.textContent='The passwords do not match.';return}
  const email=form.email.value.trim(),password=form.password.value;
  const name=signup?form.elements.namedItem('displayName').value.trim():'';
  if(signup&&!name){status.textContent='Enter your name.';return}
  button.disabled=true;
  status.textContent=signup?'Requesting a verification email…':'Signing in…';
  try{
    const endpoint=signup?'signup':'token?grant_type=password';
    const res=await fetch(config.url+'/auth/v1/'+endpoint,{method:'POST',headers:{apikey:config.key,'Content-Type':'application/json'},body:JSON.stringify({email,password,...(signup?{data:{display_name:name}}:{})})});
    const data=await res.json();
    if(!res.ok&&!signup&&data.error_code==='invalid_credentials'&&$('auth').open){
      openSignup(email,'We couldn’t sign you in. If you’re new, create an account below. Already registered? Go back to sign in or reset your password.');
      return;
    }
    if(!res.ok){status.textContent=authMessage(data,res.status,signup?'Unable to create the account. Check your details and try again.':'Unable to sign in. Try again.');return}
    if(signup){
      form.password.value='';form.confirmation.value='';
      $('login').email.value=email;
      status.textContent='Check your inbox and spam folder for a verification link. If you already have an account, sign in or reset your password.';
      return;
    }
    if(!data.access_token){status.textContent='Sign-in did not return a session. Please try again.';return}
    token=data.access_token;
    sessionStorage.setItem('rw-token',token);
    form.reset();status.textContent='';$('auth').close();
    await loadSignedIn();
  }catch{status.textContent='Could not reach the account service. Please try again.'}
  finally{button.disabled=false}
}
async function loadSignedIn(){
  try{await load();toast('Welcome to your private dashboard.')}
  catch(e){
    if(e.status===401){token=null;sessionStorage.removeItem('rw-token');await load();toast('Session expired. Sign in again.');return}
    demo=false;readings=[];render();toast('You are signed in, but your readings could not be loaded. Refresh to try again.');
  }
}
$('login').onsubmit=e=>submitCredentials(e,false);
$('signup-form').onsubmit=e=>submitCredentials(e,true);
function openSignup(email='',message=''){
  const form=$('signup-form');
  form.reset();form.email.value=email;
  $('signup-status').textContent=message;$('login').password.value='';
  if($('auth').open)$('auth').close();
  $('signup-dialog').showModal();
}
$('signup').onclick=()=>openSignup($('login').email.value);
$('create-account').onclick=()=>openSignup();
$('back-to-login').onclick=()=>{
  $('login').email.value=$('signup-form').email.value;
  $('signup-dialog').close();$('signup-form').reset();
  $('login-status').textContent='';$('auth').showModal();
};
$('clear').onclick=async()=>{if(!confirm('Delete all your readings? This cannot be undone.'))return;try{if(demo)localStorage.setItem('rw-demo','[]');else await api('DELETE');await load();toast('Readings deleted.')}catch(e){toast(e.message)}};
$('export').onclick=()=>{const csv=['date,sleep_minutes,screen_minutes,late_screen_minutes,source',...readings.map(r=>[r.date,r.sleep_minutes,r.screen_minutes,r.late_screen_minutes,r.source].join(','))].join('\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download='restwise-readings.csv';a.click();URL.revokeObjectURL(url)};
const recoveryParams=new URLSearchParams(location.hash.slice(1));
const isResetPage=new URLSearchParams(location.search).get('reset-password')==='1';
let recoveryToken=isResetPage&&recoveryParams.get('type')==='recovery'?recoveryParams.get('access_token'):null;
if(isResetPage)history.replaceState(history.state,'',location.pathname+location.search);

$('forgot-password').onclick=()=>{
  $('recover-form').reset();
  $('recover-form').email.value=$('login').email.value;
  $('recover-status').textContent='';
  $('auth').close();
  $('recover-dialog').showModal();
};
$('recover-form').onsubmit=async e=>{
  e.preventDefault();
  const form=e.currentTarget,status=$('recover-status'),button=form.querySelector('[type="submit"],button.primary');
  if(!config.configured){status.textContent='Password reset is unavailable until accounts are configured.';return}
  button.disabled=true;
  status.textContent='Requesting a reset link…';
  try{
    const redirect=new URL('/?reset-password=1',location.origin);
    const res=await fetch(config.url+'/auth/v1/recover?redirect_to='+encodeURIComponent(redirect.href),{
      method:'POST',headers:{apikey:config.key,'Content-Type':'application/json'},
      body:JSON.stringify({email:form.email.value.trim()})
    });
    if(!res.ok){status.textContent=authMessage({},res.status,'Could not request a reset link. Please try again later.');return}
    status.textContent='If an account exists for that email, check your inbox for a reset link.';
  }catch{status.textContent='Could not request a reset link. Please try again later.'}
  finally{button.disabled=false}
};

$('reset-dialog').addEventListener('close',()=>{
  recoveryToken=null;
  $('reset-form').reset();
  if(isResetPage)history.replaceState(history.state,'',location.pathname);
});
$('reset-form').onsubmit=async e=>{
  e.preventDefault();
  const form=e.currentTarget,status=$('reset-status'),button=form.querySelector('button.primary');
  if(!recoveryToken||!config.configured){status.textContent='Request a new reset link and try again.';return}
  if(form.password.value!==form.confirmation.value){status.textContent='The passwords do not match.';return}
  button.disabled=true;
  try{
    const res=await fetch(config.url+'/auth/v1/user',{
      method:'PUT',headers:{apikey:config.key,Authorization:'Bearer '+recoveryToken,'Content-Type':'application/json'},
      body:JSON.stringify({password:form.password.value})
    });
    if(!res.ok){
      status.textContent=res.status===401||res.status===403?'This link is no longer valid. Request a new one.':'Could not save this password. Try a different password or request a new link.';
      return;
    }
    recoveryToken=null;
    token=null;
    sessionStorage.removeItem('rw-token');
    await load();
    $('reset-dialog').close();
    $('login').reset();
    $('auth-info').textContent='Password updated. Sign in with your new password.';
    $('auth').showModal();
  }catch{status.textContent='Unable to complete the request. Please try again.'}
  finally{button.disabled=false}
};
const sayings=["Rest is part of the plan.","One small reset can change the rest of your evening.","You don’t have to finish everything today.","Give tomorrow-you a little head start.","Small habits count, even on messy days.","It’s okay to log off and slow down.","A fresh start can be as simple as putting your phone down.","Take a minute that belongs just to you.","You can start fresh without starting over.","Leave a little room for quiet tonight.","What went well today, even if it was small?","You can care about your goals and still call it a night.","Tomorrow can wait while you rest.","Pick one thing to do for yourself tonight.","A hard day can still end gently.","Your evening doesn’t need a perfect ending.","You’re allowed to pause before the next thing.","Make time for something that helps you feel like yourself.","Some things can wait until morning.","Notice one thing you’re proud of today.","Let tonight be a little simpler.","Small steps are still steps.","Rest doesn’t have to be earned.","A few quiet minutes are yours to keep.","You can be proud of showing up, even on a slow day.","Give yourself the kindness you’d give a friend.","Let one good moment from today come with you into tomorrow.","Today’s pace doesn’t have to be tomorrow’s.","You can pick up where you left off in the morning.","A pause can be the most useful thing you do tonight.","There’s room for a fresh try tomorrow."];
function refreshDailySaying(){
  // Use the local calendar date, so daylight saving changes don't skip a quote.
  const index=Date.parse(day()+'T00:00:00Z')/86400000;
  $('daily-saying').textContent=sayings[((index%sayings.length)+sayings.length)%sayings.length];
}
refreshDailySaying();
setInterval(refreshDailySaying, 60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDailySaying()});
async function profileRequest(path,method='GET',body,access=token){
  const response=await fetch(config.url+'/auth/v1/'+path,{method,headers:{apikey:config.key,'Content-Type':'application/json',...(access?{Authorization:'Bearer '+access}:{})},...(body?{body:JSON.stringify(body)}:{})});
  if(!response.ok)throw Error(response.status===401?'Session expired. Sign in again.':'Could not complete this request. Check your details and try again.');
  return response.json();
}
$('profile-open').onclick=async()=>{
  const form=$('profile-name-form');
  form.reset();form.hidden=true;$('profile-edit').hidden=false;$('profile-edit').disabled=true;$('profile-name').textContent='—';
  $('profile-email').textContent='—';$('profile-status').textContent='Loading your profile…';
  $('profile-password-details').open=false;
  $('profile').showModal();
  try{
    const user=await profileRequest('user');
    $('profile-email').textContent=user.email||'Not available';
    form.elements.namedItem('displayName').value=user.user_metadata?.display_name??user.user_metadata?.full_name??'';
    form.elements.namedItem('displayName').defaultValue=form.elements.namedItem('displayName').value;
    $('profile-name').textContent=form.elements.namedItem('displayName').value||'Not set';
    $('profile-edit').disabled=false;
    $('profile-status').textContent='';
  }catch(e){$('profile-status').textContent=e.message}
};
$('profile-edit').onclick=()=>{
  $('profile-name-form').hidden=false;
  $('profile-edit').hidden=true;
  $('profile-name-form').elements.namedItem('displayName').focus();
};
$('profile-edit-cancel').onclick=()=>{
  const form=$('profile-name-form');
  form.elements.namedItem('displayName').value=form.elements.namedItem('displayName').defaultValue;
  form.hidden=true;$('profile-edit').hidden=false;$('profile-status').textContent='';
};
$('profile-name-form').onsubmit=async e=>{
  e.preventDefault();
  const form=e.currentTarget,button=form.querySelector('button');
  button.disabled=true;
  try{
    const input=form.elements.namedItem('displayName'),name=input.value.trim();
    if(!name){$('profile-status').textContent='Enter your name.';return}
    await profileRequest('user','PUT',{data:{display_name:name}});
    input.defaultValue=name;input.value=name;
    $('profile-name').textContent=name;form.hidden=true;$('profile-edit').hidden=false;
    $('profile-status').textContent='Name saved.';
  }catch(e){$('profile-status').textContent=e.message}
  finally{button.disabled=false}
};
$('profile-password').onsubmit=async e=>{
  e.preventDefault();
  const form=e.currentTarget,status=$('profile-password-status'),button=form.querySelector('button');
  const fields=new FormData(form);
  if(fields.get('password')!==fields.get('confirmation')){status.textContent='The passwords do not match.';return}
  button.disabled=true;
  try{
    const user=await profileRequest('user');
    const verified=await profileRequest('token?grant_type=password','POST',{email:user.email,password:fields.get('current')},null);
    if(!verified.access_token||verified.user?.id!==user.id)throw Error('Could not verify your current password.');
    await profileRequest('user','PUT',{password:fields.get('password')},verified.access_token);
    token=verified.access_token;sessionStorage.setItem('rw-token',token);
    form.reset();status.textContent='Password updated.';
  }catch(e){status.textContent=e.message}
  finally{button.disabled=false}
};
$('profile').addEventListener('close',()=>{$('profile-password').reset();$('profile-password-status').textContent=''});
$('profile-signout').onclick=()=>{$('profile').close();$('account').click()};
try{config=await fetch('/api/config').then(r=>r.json())}catch{}if(token)await loadSignedIn();else await load();

if(isResetPage){
  if(recoveryToken&&config.configured)$('reset-dialog').showModal();
  else{
    history.replaceState(history.state,'',location.pathname);
    $('recover-status').textContent='This reset link is unavailable or expired. Request a new link.';
    $('recover-dialog').showModal();
  }
}

