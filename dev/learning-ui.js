/* Cookie Break 2.1: recall -> useful feedback -> another attempt -> later reuse.
   No provider credentials, speech scoring, or hidden claims of mastery. */
const L=window.CookieLearning;
L.ensure(state);
const learn={editing:false,ai:null,busy:false,error:'',job:null,attempts:[],targetUsed:false,hint:false,feedback:null};
const learnBase={begin:sessionBegin,start:flowStart,snapshot:flowSnapshot,lesson:voiceLesson,guide:flowGuide,scene:currentScene,html:flowHTML,progress:conversationProgress,details:conversationDetails,brief:conversationBrief,done:conversationDone,save:flowSaveAttempt,next:flowNext,reset:flowResetTake,action:flowAction,review:sttReviewHTML,today:todayHTML,progressPage:progressHTML,paint:paintModal,render,validate:validateBrowserBackup};
function recallRun(){return flow.learningRun?.active?flow.learningRun:null;}
function recallItem(){const r=recallRun();return r?.items?.[r.index]||null;}
function learningCancel(){if(learn.job)learn.job.controller.abort();learn.job=null;learn.busy=false;}
function learningToken(){return [flow.id,recallRun()?'r'+recallRun().index:'m'+flow.index].join(':');}
function learningDraft(){return {attempts:learn.attempts,targetUsed:learn.targetUsed,hint:learn.hint,ai:learn.ai};}
function resetLearningDraft(){learningCancel();learn.editing=false;learn.error='';learn.ai=null;learn.attempts=[];learn.targetUsed=false;learn.hint=false;learn.feedback=null;}
flowResetTake=function(){resetLearningDraft();return learnBase.reset();};
flowSnapshot=function(){learnBase.snapshot();if(flow.active&&flow.phase!=='done'&&state.practiceJourney){state.practiceJourney.learningRun=flow.learningRun?C.clone(flow.learningRun):null;state.practiceJourney.learningDraft=C.clone(learningDraft());persist();}};
flowStart=function(ids,kind='single',resume=false){const saved=resume?C.clone(state.practiceJourney):null;flow.learningRun=null;resetLearningDraft();learnBase.start(ids,kind,resume);if(saved&&saved.id===flow.id){flow.learningRun=saved.learningRun||null;Object.assign(learn,{...saved.learningDraft,editing:false,busy:false,error:'',job:null});learn.attempts=Array.isArray(learn.attempts)?learn.attempts:[];}flowSnapshot();render();};
voiceLesson=function(){return recallItem()?.lesson||learnBase.lesson();};
flowGuide=function(l){return recallItem()?{stress:[],pause:'',tip:'Recall the meaning first. Compare the wording after your attempt.'}:learnBase.guide(l);};
currentScene=function(){const item=recallItem();return item?{stage:'Recall',arrival:'Bring back a saved expression.',cue:item.prompt,cueLabel:'Your situation',position:'Before the meeting',responseLabel:'Your saved expression',talkTime:'15-30 seconds'}:learnBase.scene();};
sessionBegin=function(fresh=false){
 const resuming=!!state.practiceJourney&&!fresh,previousId=flow.id;
 learnBase.begin(fresh);
 if(resuming||!flow.active||flow.id===previousId)return;
 const items=state.settings.integratedReviews===false?[]:L.pick(state,D.lessons,sessionMinutes(),Date.now(),MP.meetingType(state.pack));
 for(const item of items)if(L.norm(item.prompt).includes(L.norm(item.lesson.phrase)))item.prompt='Recall an expression for '+(window.ManualExpressions.purposes[item.lesson.purpose]||'this communication skill')+'.';
 flow.learningRun={version:1,items,index:0,active:false,completed:[],skipped:0,started:false};
 if(flow.plan)flow.plan.tasks=L.matchTargets(flow.plan,items);
 flowSnapshot();render();
};
function learningBegin(){
 const r=flow.learningRun;if(r?.items.length&&!r.started){r.started=true;r.active=true;r.index=0;flowResetTake();vs.showModel=false;flowSetPhase('listen');return;}
 flowSetPhase('listen');
}
conversationBrief=function(){let html=learnBase.brief();const r=flow.learningRun;if(r?.items.length){html=html.replace('<div class="clean-route"',`<p class="learn-brief-line">${icon('repeat')} ${r.items.length} short recalls, then your meeting</p><div class="clean-route"`);}return html;};
conversationProgress=function(s){if(!recallItem())return learnBase.progress(s);const r=recallRun();return `<div class="flow-progress"><span>Recall ${r.index+1} of ${r.items.length}</span><div aria-label="Recall progress">${r.items.map((x,i)=>`<i class="${i<r.index?'done':i===r.index?'current':''}"></i>`).join('')}</div><button class="text-btn" data-flow="pause">Save &amp; leave</button></div><div class="flow-stage">${[['listen','Recall'],['speak','Speak'],['compare','Review']].map(([p,t])=>`<span class="${flow.phase===p?'active':''}">${t}</span>`).join('<span aria-hidden="true">&rsaquo;</span>')}</div>`;};
conversationDetails=function(){if(recallItem())return `<details class="clean-help"><summary>Practice help</summary><p>Try before revealing. Your recall rating sets the next review; it is a self-report, not an audio score.</p><p>Different wording can communicate well without proving you remembered this exact expression.</p></details>`;return learnBase.details();};
function rememberHint(){if(flow.phase==='compare')return;learn.hint=true;const r=recallItem();if(r)r.hint=true;flowSnapshot();}
function warmupListen(){const item=recallItem();return `<section class="flow-shell conversation-shell clean-session">${conversationProgress(currentScene())}<div class="flow-heading"><h2>Bring it back.</h2>${comicIllustration('cookie','Cookie','flow-mini-cookie')}</div><div class="learn-recall-context"><span class="section-label">Your situation</span><p>${E(item.prompt)}</p></div>${item.hint?`<div class="flow-phrase">${E(item.lesson.phrase)}</div><button class="btn full" data-flow="play">${icon('play')} Hear the example</button>${cleanAudioStatus()}`:'<p class="learn-single-note">Try saying it before seeing the words.</p>'}<div class="flow-primary"><button class="btn primary full" data-flow="speak">${icon('mic')} ${item.hint?'Try with the example':'Say it from memory'}</button></div><div class="between"><button class="text-btn" data-learn="reveal">${item.hint?'Example shown':'Show example'}</button><button class="text-btn" data-flow="skip">Skip</button></div><div class="clean-extras">${conversationDetails()}${flowOptionsHTML()}</div></section>`;}
function recallRating(){const i=recallItem();return `<section class="learn-rating"><span class="section-label">How did it come back?</span><div class="learn-rating-buttons" role="group" aria-label="Recall result">${[['forgot','Again'],['effort','With help'],['easy','Recalled']].map(([v,t])=>`<button class="btn ${i.rating===v?'selected':''}" data-learn="rate" data-rating="${v}" aria-pressed="${i.rating===v}" ${i.hint&&v==='easy'?'disabled':''}>${t}</button>`).join('')}</div><label class="check-row"><input type="checkbox" data-learn-paraphrase ${i.paraphrase?'checked':''}><span>I used different wording</span></label></section>`;}
function targetBox(){const t=flow.plan?.tasks?.[flow.index]?.learningTarget;if(!t||recallRun())return '';if(flow.phase==='speak')return `<details class="learn-target-hint"><summary>Use an expression you reviewed</summary><p>${E(t.phrase)}</p></details>`;if(flow.phase==='compare')return `<label class="check-row learn-used"><input type="checkbox" data-learn-used ${learn.targetUsed?'checked':''}><span>I used the reviewed expression naturally in this response.<small>${E(t.phrase)}</small></span></label>`;return '';}
flowHTML=function(){if(recallItem()&&flow.phase==='listen')return warmupListen();let html=learnBase.html();if(recallItem()&&flow.phase==='compare')html=html.replace('<div class="flow-actions">',recallRating()+'<div class="flow-actions">').replace(/>Finish /,'>Continue ');if(!recallRun()&&['speak','compare'].includes(flow.phase)){const box=targetBox();html=html.replace(flow.phase==='speak'?'<div class="speak-secondary">':'<div class="flow-actions">',box+(flow.phase==='speak'?'<div class="speak-secondary">':'<div class="flow-actions">'));}return html;};
function saveRecall(){
 const r=recallRun(),i=recallItem();if(!i)return false;
 if(!i.rating){toast('Choose Again, With help, or Recalled.');return false;}
 const res=L.recordRecall(state,i,{id:flow.id+':recall:'+r.index,sessionId:flow.id,at:Date.now(),rating:i.rating,paraphrase:i.paraphrase,text:vs.text,hasAudio:!!vs.audioUrl,lesson:lesson(i.id)},C);
 if(!res.applied){if(res.reason==='changed'){toast('This expression changed. It was not rescheduled.');return true;}if(res.reason==='duplicate')return true;toast('Record or type a short attempt first.');return false;}
 state=res.state;R.sync(state);r.completed.push(i.id);flowSnapshot();return true;
}
function advanceRecall(skip=false){const r=recallRun();if(!skip&&!saveRecall())return;if(skip)r.skipped++;sttCancel(true);stopVoiceCapture();stopSpeech();flowResetTake();if(r.index<r.items.length-1){r.index++;vs.showModel=false;flowSetPhase('listen');}else{r.active=false;vs.lessonId=flow.ids[flow.index];vs.showModel=true;flowSetPhase('listen');}flowSnapshot();}
flowSaveAttempt=function(){if(recallRun())return saveRecall();const ok=learnBase.save();if(!ok)return false;const rec=state.sessions.find(s=>s.id===flow.id),a=rec?.answers.find(a=>a.step.lessonId===voiceLesson().id);if(a){a.attemptHistory=C.clone(learn.attempts);a.wordingReview=C.clone(learn.ai?.text===vs.text?learn.ai:learn.feedback);a.hintUsed=learn.hint;const local=flow.answers.find(x=>x.step.lessonId===a.step.lessonId);if(local)Object.assign(local,C.clone(a));}
 const target=flow.plan?.tasks?.[flow.index]?.learningTarget,live=target&&lesson(target.id);
 if(learn.targetUsed&&live&&L.fingerprint(live)===target.fingerprint)L.recordUse(state,live,{id:flow.id+':use:'+flow.index,sessionId:flow.id,at:Date.now(),text:vs.text,context:currentScene().cue,hintUsed:learn.hint,hasAudio:!!vs.audioUrl});
 flowSnapshot();return true;};
flowNext=function(skip=false){if(recallRun())return advanceRecall(skip);return learnBase.next(skip);};
flowAction=async function(a,b){
 if(['pause','next','skip','finish','retry','back'].includes(a))learningCancel();
 if(['play','slow','toggle-words'].includes(a)&&flow.phase!=='compare')rememberHint();
 if(a==='speak'&&!recallRun()&&flow.phase==='listen')learn.hint=true;
 if(a==='retry'){
  if(vs.text.trim()||vs.audioUrl){const last=learn.attempts.at(-1);if(!last||last.text!==vs.text)learn.attempts.push({text:vs.text,at:Date.now(),hasRecording:!!vs.audioUrl,review:learn.ai?.text===vs.text?C.clone(learn.ai):C.clone(learn.feedback)});}
  learn.editing=false;learn.ai=null;learn.feedback=null;learn.error='';learn.hint=true;if(recallItem())recallItem().hint=true;
 }
 return learnBase.action(a,b);
};
function wordingPanel(){
 const text=vs.text.trim();if(text.length<8)return '';
 const ai=learn.ai?.text===text?learn.ai:null;const f=ai?.feedback||L.localFeedback(text,T);learn.feedback=f;
 if(!f)return '';
 const output=f.changed?`<div class="learn-feedback-title"><span class="chip">${E(f.kind)}</span><span class="muted small">${E(f.source)}</span></div><p class="learn-rewrite">${E(f.suggestion)}</p><p class="learn-reason">${E(f.reason)}</p>${f.flags?.length?`<p class="notice warn">${E(f.flags.join(' '))}</p>`:''}<div class="learn-rewrite-actions"><button class="text-btn" data-learn="hear-rewrite">${icon('play')} Listen</button><button class="text-btn" data-learn="save-wording">${icon('bookmark')} Save wording</button></div>`:`<p class="learn-neutral">${ai?'No specific wording change was returned.':'No specific correction from the local checks.'}</p>`;
 return `<section class="learn-coach" aria-label="Wording feedback">${output}</section>`;
}
function attemptsHTML(){if(!learn.attempts.length)return '';return `<details class="learn-attempts"><summary>Compare my attempts</summary>${learn.attempts.map((a,i)=>`<div><span class="section-label">Attempt ${i+1}</span><p>${E(a.text||'Audio-only attempt (temporary)')}</p></div>`).join('')}<div><span class="section-label">Latest attempt</span><p>${E(vs.text||'Audio-only attempt')}</p></div></details>`;}
function optionalCoach(){return `<details class="learn-ai"><summary>More contextual feedback</summary><p>Optional AI text review. Your recording is not sent.</p><label class="check-row"><input type="checkbox" id="learn-ai-consent"><span>Send this response and practice context to the configured AI service.</span></label><label class="label" for="learn-review-access">Review passphrase</label><input id="learn-review-access" type="password" autocomplete="off" placeholder="Only needed if contextual review is set up"><p class="help">Separate from the ElevenLabs voice connection. See setup in Settings.</p><button class="btn" data-learn="ai" ${learn.busy?'disabled':''}>${learn.busy?'Reviewing...':'Review my wording'}</button>${learn.error?`<p role="alert" class="notice warn">${E(learn.error)}</p>`:''}</details>`;}
sttReviewHTML=function(){
 if(stt.status==='busy'||!vs.text.trim()||learn.editing)return learnBase.review()+(!stt.job&&vs.text.trim()?'<button class="text-btn" data-learn="assess">Update feedback</button>':'');
 return `<section class="flow-wording stt-panel learn-transcript"><div class="between"><span class="section-label">What you said</span><button class="text-btn" data-learn="edit">Edit</button></div><blockquote>${E(vs.text)}</blockquote>${wordingPanel()}${attemptsHTML()}${optionalCoach()}</section>`;
};
async function requestWordingReview(){
 if(learn.busy||!flow.active)return;
 if(!$('#learn-ai-consent')?.checked){toast('Confirm that this exchange may be sent for AI review.');return;}
 const pass=$('#learn-review-access')?.value||'';if(pass.length<16||/^sk[-_]/.test(pass)){toast('Use the separate review passphrase, not a provider API key.');return;}
 const text=vs.text.trim(),context=currentScene(),units=[{key:'context',ref:'Practice context',text:'Partner: '+String(context.cue).replace(/\n/g,' ')},{key:'answer',ref:'Your attempt',text:'You: '+text.replace(/\n/g,' ')}];
 const token=learningToken(),controller=new AbortController(),job={token,text,controller};learningCancel();learn.job=job;learn.busy=true;learn.error='';render();
 const timer=setTimeout(()=>controller.abort(),55000);
 try{
  const response=await fetch('/.netlify/functions/transcript-review',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+pass},body:JSON.stringify({units,target:'You',allExpressions:false}),signal:controller.signal,cache:'no-store'});
  if(learn.job!==job||learningToken()!==token||vs.text.trim()!==text||!flow.active)return;
  let payload;try{payload=await response.json();}catch{throw Error('Contextual review is not configured here. Local checks still work.');}
  if(!response.ok)throw Error(payload.error||'The review service could not respond.');
  const verified=T.validateAI(payload,units,'practice',{target:'You',allExpressions:false});
  const item=verified.candidates.find(c=>c.learningKind==='rewrite');
  let feedback={original:text,suggestion:text,changed:false,source:'AI text review',flags:[]};
  if(item){const updated=text.replace(item.original,item.phrase);feedback={...feedback,suggestion:updated,changed:updated!==text,kind:item.categoryLabel,reason:item.reason,flags:T.flagsFor(text,updated)};}
  learn.ai={text,feedback};flowSnapshot();
 }catch(e){if(learn.job===job)learn.error=e.name==='AbortError'?'Review stopped or timed out. Your response is unchanged.':e.message;}
 finally{clearTimeout(timer);if(learn.job===job){learn.job=null;learn.busy=false;if(flow.active)render();}}
}
function growthCard(){const g=L.growth(state,D.lessons);return `<section class="learn-garden"><div class="between"><h2>Cookie's mango garden</h2>${icon('sun')}</div><p class="muted">A little practice, returning over time.</p><div class="garden-plots">${[['Practiced',g.practiced,'book'],['Recalled',g.recalled,'repeat'],['After a week',g.retained,'calendar'],['Used again',g.used,'mic']].map(([name,n,ic])=>`<div class="garden-plot ${n?'grown':''}"><div class="garden-sprout" aria-hidden="true">${n?mango():icon(ic)}</div><strong>${n}</strong><span>${name}</span></div>`).join('')}</div><details class="clean-help"><summary>What counts as growth?</summary><p>Recalled: you reported recall without help. After a week: independent recall on three separate days spanning at least seven days. Used again: you confirmed using a reviewed phrase in a meeting exercise.</p><p>These are practice milestones, not verified proficiency. Missed days never remove mangoes or garden milestones. A forgotten phrase is marked Revisit. Earlier milestones stay in your history.</p></details></section>`;}
const prevProgress=learnBase.progressPage;
progressHTML=function(){const g=L.growth(state,D.lessons);return `${heading('YOUR GROWTH','Words that stay with you.','',walletButton())}${growthCard()}<section class="card learn-library-progress"><div class="between"><h3>Your expressions</h3><button class="text-btn" data-act="review-start">Review due</button></div>${g.rows.length?g.rows.map(r=>`<button class="learn-progress-row" data-act="lesson" data-id="${E(r.lesson.id)}"><span><strong>${E(r.lesson.title)}</strong><small>${r.independentDays} recall day${r.independentDays===1?'':'s'} &middot; ${r.useCount} self-confirmed use${r.useCount===1?'':'s'}</small></span><span class="learn-stage ${r.needsReview?'revisit':''}">${E(r.stage)}</span></button>`).join(''):'<p>Save an expression to begin.</p>'}</section><details class="learn-history"><summary>Full practice history</summary>${prevProgress()}</details>`;};
todayHTML=function(){let h=learnBase.today();const items=state.settings.integratedReviews===false?[]:L.pick(state,D.lessons,sessionMinutes(),Date.now(),MP.meetingType(state.pack));if(items.length&&!state.practiceJourney)h=h.replace('Listen &middot; speak &middot; review',`${items.length} short recalls &middot; then your meeting`);return h;};
conversationDone=function(){let h=learnBase.done();const r=flow.learningRun;if(r?.completed.length)h=h.replace('<button class="btn primary full"',`<p class="learn-summary-line">${r.completed.length} expression${r.completed.length===1?'':'s'} reviewed and rescheduled.</p><button class="btn primary full"`);return h;};
paintModal=function(){learnBase.paint();if(ui.modal?.type==='settings'){const body=$('#modal-root .modal-body');if(body&&!body.querySelector('.learning-settings'))body.insertAdjacentHTML('afterbegin',`<section class="settings-group learning-settings"><div class="between"><h3>Learning &amp; updates</h3><span class="chip">v${L.VERSION}</span></div><label class="check-row"><input type="checkbox" data-learning-setting ${state.settings.integratedReviews!==false?'checked':''}><span>Start sessions with due expressions</span></label><p class="help">Up to 2 recalls in a 10-minute drill; up to 4 in a 30-minute session. Your meeting still starts with a greeting.</p><details><summary>Voice, coaching &amp; storage</summary><p>ElevenLabs playback and transcription use your existing setup. Optional AI wording review uses the existing transcript-review function and its separate OPENAI_API_KEY, COOKIE_REVIEW_ACCESS and COOKIE_REVIEW_MODEL server settings. No secrets belong in GitHub or this page.</p><p>Local checks work without that optional service. Pronunciation and intonation are not measured. This browser stores your progress; export/import transfers it between devices.</p></details><button class="btn" data-learn="update-check">Check for app update</button><p class="help" id="learn-version-status">Cookie Break ${L.VERSION} &middot; 18 Dec 2026</p></section>`);}}
validateBrowserBackup=function(raw){const result=learnBase.validate(raw);L.ensure(result);return result;};
const learningManualSaveBase=manualSave;
manualSave=function(){const returnToPractice=!!ui.modal?.returnToLearning;learningManualSaveBase();if(returnToPractice&&ui.modal?.type==='lesson'){closeModal(false);ui.tab='practice';ui.voiceOpen=true;render();toast('Saved to My expressions.');}};
const manualDeleteBefore=M.remove;M.remove=function(s,id){const n=manualDeleteBefore(s,id);if(n.learning)n.learning.events=L.ensure(n).events.filter(e=>e.lessonId!==id);if(n.practiceJourney?.learningRun?.items?.some(i=>i.id===id))n.practiceJourney=null;return n;};
const sourceRemoveBefore=S.remove;S.remove=function(s,content,id){const ids=new Set(content.lessons.filter(l=>l.sourceId===id).map(l=>l.id));const result=sourceRemoveBefore(s,content,id);if(s.learning)s.learning.events=L.ensure(s).events.filter(e=>!ids.has(e.lessonId));return result;};
render=function(){learnBase.render();document.documentElement.dataset.cookieVersion=L.VERSION;};
document.addEventListener('toggle',e=>{if(e.target.open&&e.target.matches('.response-reference,.learn-target-hint'))rememberHint();},true);
document.addEventListener('input',e=>{if(e.target.id==='voice-transcript'){learningCancel();learn.ai=null;learn.error='';}},true);
document.addEventListener('change',e=>{if(e.target.matches('[data-learning-setting]')){state.settings.integratedReviews=e.target.checked;persist();}if(e.target.matches('[data-learn-paraphrase]')){const i=recallItem();if(i){i.paraphrase=e.target.checked;flowSnapshot();}}if(e.target.matches('[data-learn-used]')){learn.targetUsed=e.target.checked;flowSnapshot();}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-learn]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();try{
 const a=b.dataset.learn;
 if(a==='reveal'){rememberHint();render();}
 if(a==='rate'){const i=recallItem();if(i){i.rating=b.dataset.rating;flowSnapshot();render();}}
 if(a==='edit'){learn.editing=true;vs.feedback=null;render();$('#voice-transcript')?.focus();}
 if(a==='assess'){learn.editing=false;vs.feedback=null;flowSnapshot();render();}
 if(a==='hear-rewrite'){const f=learn.ai?.text===vs.text.trim()?learn.ai.feedback:learn.feedback;if(f)await voicePlay(f.suggestion);}
 if(a==='save-wording'){
  const f=learn.ai?.text===vs.text.trim()?learn.ai.feedback:learn.feedback;if(!f?.suggestion)return;
  const exists=M.duplicate(D,f.suggestion);if(exists){openModal('lesson',{id:exists.id});return;}
  if(f.suggestion.length>600){toast('Choose a shorter expression in Add expression (600 characters maximum).');return;}
  manualOpen();ui.modal.draft={...ui.modal.draft,phrase:f.suggestion,context:currentScene().cue,purpose:'general',review:true,notes:'Saved from my wording practice.'};ui.modal.initial=JSON.stringify(ui.modal.draft);ui.modal.returnToLearning=true;paintModal();
 }
 if(a==='ai')await requestWordingReview();
 if(a==='update-check'){
  const el=$('#learn-version-status');if(!('serviceWorker' in navigator)){el.textContent='Version '+L.VERSION+'. Reopen your published website to load the latest build.';return;}
  const reg=await navigator.serviceWorker.getRegistration();if(!reg){el.textContent='Version '+L.VERSION+'. No offline worker is active. Reload your published website.';return;}
  await reg.update();el.textContent=reg.waiting?'Update downloaded. Finish practice, then close all Cookie Break tabs and reopen.':'Update checked. Current screen: '+L.VERSION+'. Close and reopen after a published deployment.';
 }
 }catch(error){toast(error.message||'Could not complete the action.',true);}},true);
window.addEventListener('pagehide',learningCancel);
window.LearningDebug={version:L.VERSION,core:L,run:()=>C.clone(flow.learningRun),stats:()=>L.growth(state,D.lessons),draft:()=>C.clone(learningDraft())};
