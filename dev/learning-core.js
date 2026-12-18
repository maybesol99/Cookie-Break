/* Local learning evidence. Self-reports are never re-labelled as verified proficiency. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CookieLearning=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const VERSION='2.1.1',DAY=86400000;
const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\u2018\u2019]/g,"'").replace(/\s+/g,' ').trim();
const fingerprint=l=>norm(l.phrase);
const day=at=>{const d=new Date(at);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
function ensure(state){
 if(!state.learning||typeof state.learning!=='object'||Array.isArray(state.learning))state.learning={version:1,events:[]};
 if(!Array.isArray(state.learning.events))state.learning.events=[];
 const seen=new Set();state.learning.events=state.learning.events.filter(e=>e&&typeof e.id==='string'&&!seen.has(e.id)&&seen.add(e.id)&&typeof e.lessonId==='string'&&typeof e.fingerprint==='string'&&Number.isFinite(e.at)&&['recall','use'].includes(e.kind));
 return state.learning;
}
function pick(state,lessons,minutes=10,now=Date.now(),type='general'){
 const due=state.saved.map(id=>lessons.find(l=>l.id===id&&!l.archived)).filter(Boolean).filter(l=>(state.reviews[l.id]?.dueAt||0)<=now);
 // Never inject investor/valuation prompts into an internal or client rehearsal.
 const eligible=l=>type==='bank'||type==='investor'||! /banker|investment bank|investor|valuation|series c|financing/i.test([l.phrase,l.context,...(l.prompts||[]).map(p=>p.prompt)].join(' '));
 const chosen=due.filter(eligible).sort((a,b)=>{
  const ar=state.reviews[a.id]||{},br=state.reviews[b.id]||{};
  return Number(!!br.repetitions)-Number(!!ar.repetitions)||(ar.dueAt||0)-(br.dueAt||0)||Number(!!b.manual)-Number(!!a.manual);
 }).slice(0,minutes===30?4:2);
 return chosen.map(l=>({id:l.id,fingerprint:fingerprint(l),lesson:JSON.parse(JSON.stringify(l)),prompt:l.prompts?.[(state.reviews[l.id]?.repetitions||0)%(l.prompts?.length||1)]?.prompt||l.goal||l.context||'Use the expression you saved.',hint:false,rating:null,paraphrase:false,attempts:[]}));
}
function recordRecall(state,item,result,Core){
 const live=result.lesson;
 if(!live||live.archived||fingerprint(live)!==item.fingerprint||!state.saved.includes(item.id))return {applied:false,reason:'changed',state};
 if(!['forgot','effort','easy'].includes(result.rating))return {applied:false,reason:'rating',state};
 if(!result.hasAudio&&String(result.text||'').trim().length<8)return {applied:false,reason:'attempt',state};
 const hint=!!item.hint,paraphrase=!!result.paraphrase;
 const rating=hint&&result.rating==='easy'||paraphrase&&result.rating==='easy'?'effort':result.rating;
 const next=Core.applyReview(state,{id:result.id,lessonId:item.id,at:result.at,rating,source:'session-recall',hintUsed:hint,paraphrase});
 if(!next.applied)return {applied:false,reason:'duplicate',state};
 ensure(next.state).events.push({id:result.id,lessonId:item.id,fingerprint:item.fingerprint,kind:'recall',rating,independent:rating==='easy'&&!hint&&!paraphrase,hintUsed:hint,paraphrase,at:result.at,text:String(result.text||'').slice(0,4000),hasAudio:!!result.hasAudio,input:result.hasAudio?'spoken':'typed',sessionId:result.sessionId,context:item.prompt,evidence:'self-reported recall; audio not assessed'});
 return {applied:true,state:next.state};
}
function recordUse(state,l,data){
 const list=ensure(state).events;if(list.some(e=>e.id===data.id))return false;
 if(!l||l.archived||!state.saved.includes(l.id)||String(data.text||'').trim().length<8)return false;
 list.push({id:data.id,lessonId:l.id,fingerprint:fingerprint(l),kind:'use',at:data.at,text:String(data.text).slice(0,4000),context:String(data.context||'').slice(0,1000),independent:!data.hintUsed,evidence:'self-confirmed use; appropriateness not automatically verified',sessionId:data.sessionId,input:data.hasAudio?'spoken':'typed'});return true;
}
function stats(state,l){
 const events=ensure(state).events.filter(e=>e.lessonId===l.id&&e.fingerprint===fingerprint(l)),recalls=events.filter(e=>e.kind==='recall'),independent=recalls.filter(e=>e.independent),days=[...new Set(independent.map(e=>day(e.at)))];
 const spaced=days.length>=3&&independent.length>0&&Math.max(...independent.map(e=>e.at))-Math.min(...independent.map(e=>e.at))>=7*DAY;
 const uses=events.filter(e=>e.kind==='use'),contexts=new Set(uses.filter(e=>e.independent).map(e=>norm(e.context)));
 const needsReview=recalls.length&&recalls[recalls.length-1].rating==='forgot';
 const stage=needsReview?'Revisit':spaced?'Retained':independent.length?'Recalled':events.length?'Practicing':'New';
 return {stage,events,recallCount:recalls.length,independentDays:days.length,spaced:!!spaced,useCount:uses.length,contexts:contexts.size,needsReview:!!needsReview};
}
function growth(state,lessons){const rows=state.saved.map(id=>lessons.find(l=>l.id===id&&!l.archived)).filter(Boolean).map(l=>({lesson:l,...stats(state,l)}));return {rows,practiced:rows.filter(r=>r.events.length).length,recalled:rows.filter(r=>r.independentDays).length,retained:rows.filter(r=>r.spaced).length,used:rows.filter(r=>r.useCount).length,days:new Set(ensure(state).events.map(e=>day(e.at))).size};}
function skill(l){if(l.manual)return l.purpose||'general';if(l.tags?.includes('transition'))return 'transition';return ({framing:'frame',frame:'frame',opening:'frame',value:'present',compare:'compare',valuation:'evidence',evidence:'evidence',risk:'risk',milestones:'evidence',close:'close'})[l.category]||l.skill||'general';}
function matchTargets(plan,items){
 const used=new Set();return plan.tasks.map(task=>{
  const stage=String(task.scene?.stage||'').toLowerCase();
  const intended=/open/.test(stage)?'frame':/clos/.test(stage)?'close':/transition/.test(stage)?'transition':/clarif/.test(stage)?'clarify':/context/.test(stage)?'present':'evidence';
  const item=items.find(i=>!used.has(i.id)&&skill(i.lesson)===intended);
  if(item)used.add(item.id);
  return {...task,learningTarget:item?{id:item.id,phrase:item.lesson.phrase,title:item.lesson.title,context:item.prompt,fingerprint:item.fingerprint}:null};
 });
}
function localFeedback(text,Coach){
 const original=String(text||'').trim();if(original.length<8)return null;
 // Correct full wording conservatively; preserve numbers and uncertainty tokens.
 const fixes=Coach.repair(original),flags=Coach.flagsFor(original,fixes.suggestion);
 const grammar=fixes.matches.some(m=>m.category==='Grammar');
 return {original,suggestion:fixes.suggestion,changed:fixes.suggestion!==original,kind:grammar?'Grammar':'Optional wording',reason:fixes.matches.slice(0,2).map(m=>({'need-infinitive':'Use "need to" before the verb.','discuss-about':'Use "discuss the topic," without "about."','more-better':'Use "better," not "more better."','information-plural':'Use "information," without a plural -s.','feedback-plural':'For comments, use "feedback," without a plural -s.','in-order':'"To" is shorter; "in order to" is also correct.','point-time':'"At this point" is a shorter, optional alternative.','due-fact':'"Because" is a more direct, optional alternative.'})[m.id]||m.reason).join(' '),flags,source:'On-device checks',hasIssue:fixes.matches.length>0};
}
return {VERSION,DAY,day,norm,fingerprint,ensure,pick,recordRecall,recordUse,stats,growth,skill,matchTargets,localFeedback};
});
