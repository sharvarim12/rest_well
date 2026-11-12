export function validateReading(r) {
 if (!r || !/^\d{4}-\d{2}-\d{2}$/.test(r.date) || new Date(r.date+'T00:00:00Z').toISOString().slice(0,10)!==r.date) throw Error('Choose a valid date.');
 for (const [k,max] of [['sleep_minutes',1440],['screen_minutes',1440],['late_screen_minutes',120]]) if(!Number.isInteger(r[k]) || r[k]<0 || r[k]>max) throw Error('Readings must be whole minutes within a day; evening use is limited to 120 minutes.');
 if(r.late_screen_minutes>r.screen_minutes) throw Error('Evening screen time cannot exceed total screen time.');
 return {date:r.date,sleep_minutes:r.sleep_minutes,screen_minutes:r.screen_minutes,late_screen_minutes:r.late_screen_minutes,source:'manual'};
}
export function recommend(r, settings={}) {
 const target=Number(settings.target)||8, wake=settings.wake||'07:00';
 const [h,m]=wake.split(':').map(Number);
 const bedtime=((h*60+m-target*60)%1440+1440)%1440;
 const clock=n=>`${String(Math.floor(((n+1440)%1440)/60)).padStart(2,'0')}:${String(((n+1440)%1440)%60).padStart(2,'0')}`;
 if(!r) return {bedtime:clock(bedtime),detox:30,detoxStart:clock(bedtime-30),windDown:20,reason:'Log a reading to personalize your evening plan.'};
 const short=r.sleep_minutes<target*60;
 const detox=r.late_screen_minutes>30?60:30;
 return {bedtime:clock(bedtime),detox,detoxStart:clock(bedtime-detox),windDown:short?30:20,reason:`You logged ${(r.sleep_minutes/60).toFixed(1)} hours of sleep and ${r.late_screen_minutes} minutes of screens in the two hours before bed. ${short?'Protect your chosen sleep window and give yourself a gentler evening.':'Keep your sleep schedule consistent.'} ${detox===60?'Try a longer screen-free buffer tonight.':'Start with a 30-minute screen-free buffer.'}`};
}

export function recoveryPlan(readings, settings, today) {
 const cutoff=new Date(today+'T00:00:00Z');
 cutoff.setUTCDate(cutoff.getUTCDate()-6);
 const since=cutoff.toISOString().slice(0,10);
 const recent=[...new Map(readings.filter(r=>r.date>=since&&r.date<=today)
  .map(r=>[r.date,r])).values()].sort((a,b)=>b.date.localeCompare(a.date));
 const latest=recent[0];
 const base=recommend(latest,settings);
 const goal=(Number(settings.target)||8)*60;
 const shortNights=recent.filter(r=>r.sleep_minutes<goal).length;
 const [h,m]=base.bedtime.split(':').map(Number);
 const clock=minutes=>{
  const n=(minutes+1440)%1440;
  return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
 };
 const windDown=shortNights>=2?40:base.windDown;
 const detox=Math.max(base.detox,windDown);
 const reason=latest
  ? `Based on ${latest.source==='sample'?'sample readings (demo)':'your check-ins'} from the last 7 days: ${shortNights} of ${recent.length} logged nights were below your sleep goal. Latest: ${latest.date}. ${base.reason}`
  : 'No check-ins in the last 7 days. This is a starter routine; log a recent reading to personalize it.';
 return {...base,windDown,detox,reason,windStart:clock(h*60+m-windDown),detoxStart:clock(h*60+m-detox),
  routine:`5 min to set out tomorrow’s essentials · ${windDown-10} min to read or relax · 5 min to get ready for bed.`};
}
