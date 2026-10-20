export const DAYS = ['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
export const SUBJECTS = [
  {name:'עברית',color:'violet', aliases:['עברית','לשון','הבעה','דקדוק','כתיבה','הבנת הנקרא']},
  {name:'מתמטיקה',color:'blue',aliases:['מתמטיקה','חשבון','אלגברה','גיאומטריה','הנדסה','טריגונומטריה']},
  {name:'אנגלית',color:'green',aliases:['אנגלית','english','engl','vocabulary','grammar']},
  {name:'מדעים',color:'orange',aliases:['מדעים','מדע','ביולוגיה','כימיה','פיזיקה']},
  {name:'היסטוריה',color:'rose',aliases:['היסטוריה']},
  {name:'ספרות',color:'pink',aliases:['ספרות']},
  {name:'תנ״ך',color:'amber',aliases:['תנך','תנ״ך','תנ"ך','מקרא']},
  {name:'גאוגרפיה',color:'teal',aliases:['גאוגרפיה','גיאוגרפיה','גאוגרפייה']},
  {name:'אזרחות',color:'sky',aliases:['אזרחות']},
  {name:'ערבית',color:'indigo',aliases:['ערבית','عربية']},
  {name:'חינוך גופני',color:'lime',aliases:['חינוך גופני','ספורט','חנג']},
  {name:'מחשבים',color:'cyan',aliases:['מחשבים','מדעי המחשב','תכנות','סייבר']},
  {name:'אמנות',color:'pink',aliases:['אמנות','אומנות','ציור']},
  {name:'מוזיקה',color:'violet',aliases:['מוזיקה','מוסיקה']},
  {name:'חינוך',color:'slate',aliases:['חינוך','שעת מחנך','כישורי חיים']}
];
export const normalize = value => String(value || '').toLowerCase().normalize('NFKC').replace(/[\u0591-\u05C7]/g,'').replace(/["׳״'`.,:;!(){}\[\]?\-_/\\]/g,' ').replace(/\s+/g,' ').trim();
export function resolveSubject(input){
  const s=normalize(input);
  if(!s) return null;
  return SUBJECTS.find(sub=> normalize(sub.name)===s || sub.aliases.some(a=>normalize(a)===s))?.name || null;
}
export function identifySubject(text, schedule={}){
  const input=normalize(text);
  const known=[...new Set(Object.values(schedule).flat().map(resolveSubject).filter(Boolean))];
  let ranked=[];
  for(const subject of SUBJECTS){
    const candidates=subject.aliases.map(normalize);
    const matches=candidates.filter(alias=> alias.length>=3 && input.includes(alias));
    if(matches.length){
      const exact=matches.some(alias=> input.startsWith(alias+' ') || input===alias || input.includes('מקצוע '+alias) || input.includes('שיעורי בית ב'+alias));
      let score=Math.max(...matches.map(a=>a.length))*2 + (exact?30:0) + (known.includes(subject.name)?2:0);
      ranked.push({subject:subject.name,score,confidence: exact?'גבוהה':'בינונית'});
    }
  }
  ranked.sort((a,b)=>b.score-a.score);
  if(ranked.length) return ranked[0];
  const hints=[[/\b(equation|fractions?|multiplication|geometry)\b|משווא|שברים|מספרים|פתרו את התרגיל|חשב[וו]/i,'מתמטיקה'],[/כתבו חיבור|שורש ומשקל|נושא ונשוא|שם עצם|פועל|סימני פיסוק/i,'עברית'],[/translate|complete the sentences|fill in the blanks|past simple/i,'אנגלית']];
  for(const [re,subject] of hints){if(re.test(text))return {subject,score:2,confidence:'נמוכה'};}
  return {subject:'',score:0,confidence:'לא זוהה'};
}
export function nextClassDate(schedule,subject,from=new Date()){
  const canonical=resolveSubject(subject) || subject;
  const days=Object.keys(schedule).filter(d=>(schedule[d]||[]).some(s=>(resolveSubject(s)||s)===canonical)).map(Number);
  if(!days.length) return null;
  const d=new Date(from.getFullYear(),from.getMonth(),from.getDate(),12,0,0,0);
  for(let offset=1;offset<=7;offset++){
    const day=new Date(d);day.setDate(d.getDate()+offset);
    if(days.includes(day.getDay())) return localISODate(day);
  }
  return null;
}
export function localISODate(date){const y=date.getFullYear();const m=String(date.getMonth()+1).padStart(2,'0');const d=String(date.getDate()).padStart(2,'0');return `${y}-${m}-${d}`;}
export function dateFromISO(iso){if(!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso))return null;const [y,m,d]=iso.split('-').map(Number);let v=new Date(y,m-1,d,12);return v.getFullYear()===y&&v.getMonth()===m-1&&v.getDate()===d?v:null;}
export function daysUntil(iso,now=new Date()){const date=dateFromISO(iso);if(!date)return null;const a=new Date(now.getFullYear(),now.getMonth(),now.getDate(),12);return Math.round((date-a)/86400000);}
export function humanDate(iso){const d=dateFromISO(iso);return d ? `יום ${DAYS[d.getDay()]}, ${d.toLocaleDateString('he-IL',{day:'numeric',month:'numeric'})}` : 'ללא תאריך';}
export function parseTSV(tsv){if(!tsv)return[];const lines=tsv.split(/\r?\n/);const header=lines[0].split('\t');return lines.slice(1).map(line=>{let fields=line.split('\t');let o={};header.forEach((h,i)=>o[h]=fields[i]);return {text:o.text||'',left:+o.left,top:+o.top,width:+o.width,height:+o.height,confidence:+o.conf};}).filter(w=>w.text.trim() && Number.isFinite(w.left) && Number.isFinite(w.top));}
const DAY_ALIASES=[['ראשון','א'],['שני','ב'],['שלישי','ג'],['רביעי','ד'],['חמישי','ה'],['שישי','ו'],['שבת','ש']];
function detectDay(word){const n=normalize(word);if(!n)return -1;return DAY_ALIASES.findIndex(a=>a.includes(n)|| a.some(part=> n===`יום ${part}`));}
export function inferScheduleFromOCR(text,tsv){
  const words=parseTSV(tsv);
  const potential=words.filter(w=>detectDay(w.text)>=0);
  const topLimit=words.length? Math.min(...words.map(w=>w.top))+Math.max(...words.map(w=>w.top+w.height))*0.43 : Infinity;
  let headers=potential.filter(w=>w.top<=topLimit).map(w=>({day:detectDay(w.text),x:w.left+w.width/2,y:w.top+w.height}));
  // Select a header row with the most recognizable weekday labels.
  if(headers.length>=2){const rows=headers.map(h=>({h,count:headers.filter(b=>Math.abs(b.y-h.y)<33).length}));rows.sort((a,b)=>b.count-a.count);headers=headers.filter(h=>Math.abs(h.y-rows[0].h.y)<33);}
  const schedule=Object.fromEntries(DAYS.map((_,i)=>[i,[]]));
  if(headers.length>=2){
    for(const w of words){
      if(w.top<=Math.max(...headers.map(h=>h.y))+6) continue;
      const name=resolveSubject(w.text);
      if(!name)continue;
      const cx=w.left+w.width/2;
      const nearest=[...headers].sort((a,b)=>Math.abs(a.x-cx)-Math.abs(b.x-cx))[0];
      if(nearest && !schedule[nearest.day].includes(name)) schedule[nearest.day].push(name);
    }
  }
  // A line such as 'יום רביעי: עברית' is also supported.
  for(const line of String(text||'').split('\n')){
    const n=normalize(line);
    const match=n.match(/(?:^|\s)יום\s*(ראשון|שני|שלישי|רביעי|חמישי|שישי|שבת|א|ב|ג|ד|ה|ו)(?:\s|$)/);
    if(!match)continue;
    const day=detectDay(match[1]);
    if(day<0)continue;
    const suffix=n.slice((match.index||0)+match[0].length);
    for(const s of SUBJECTS) if(s.aliases.some(a=>normalize(a).length>2 && suffix.includes(normalize(a))) && !schedule[day].includes(s.name))schedule[day].push(s.name);
  }
  return {schedule,daysWithMatches:Object.values(schedule).filter(a=>a.length).length,headersFound:headers.length};
}
