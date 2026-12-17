/* Grounded transcript review. Offline rules are deliberately conservative.
   No audio assessment, hidden model, or claim of comprehensive error detection. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TranscriptCoach=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const MAX_TURNS=600;
function hash(text){let n=2166136261;for(let i=0;i<text.length;i++){n^=text.charCodeAt(i);n=Math.imul(n,16777619);}return (n>>>0).toString(36);}
const compact=t=>String(t||'').replace(/\s+/g,' ').trim();
function parseTurns(units){
 const out=[];
 for(const u of units){let current=null;
  const emit=()=>{if(current&&current.text.trim()){current.text=current.text.trim();current.id='turn-'+(out.length+1);current.index=out.length;out.push(current);}current=null;};
  for(const raw of String(u.text||'').replace(/\r\n?/g,'\n').split('\n')){
   let line=raw.trim();if(!line)continue;
   const stamp=line.match(/^\[?((?:\d{1,2}:)?\d{2}:\d{2}(?:[.,]\d{1,3})?)\]?\s*(?:[-\u2013]\s*)?/);
   if(stamp)line=line.slice(stamp[0].length).trim();
   const label=line.match(/^([^:\n]{1,55}):\s*(.*)$/);
   const hasLabel=!!label&&!/^https?$|^\d+$/i.test(label[1].trim());
   if(hasLabel||stamp){emit();current={speaker:hasLabel?label[1].trim():'Unlabeled',text:hasLabel?label[2]:line,ref:stamp?stamp[1]:u.ref,unitKey:u.key};}
   else if(current){current.text+=(current.text?'\n':'')+line;}
   else current={speaker:'Unlabeled',text:line,ref:u.ref,unitKey:u.key};
  }emit();
 }
 if(out.length>MAX_TURNS)throw Error('Use a shorter transcript section (600 speaking turns maximum).');
 return out;
}
function speakers(turns){return [...new Set(turns.map(t=>t.speaker))];}
function sentences(text){
 if(typeof Intl!=='undefined'&&Intl.Segmenter)return Array.from(new Intl.Segmenter('en',{granularity:'sentence'}).segment(text),s=>s.segment.trim()).filter(Boolean);
 return (text.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g)||[text]).map(s=>s.trim()).filter(Boolean);
}
const rules=[
 {id:'need-infinitive',category:'Grammar',re:/\b(need|needs|needed)\s+(discuss|explain|consider|compare|clarify|understand|review|confirm|validate|evaluate|check|decide|know|look|test|ask)\b/gi,replace:'$1 to $2',reason:'Use "need to" before the base verb: "need to discuss."'},
 {id:'discuss-about',category:'Grammar',re:/\b(discuss|discusses|discussed|discussing)\s+about\s+/gi,replace:'$1 ',reason:'"Discuss" takes the topic directly. Use "discuss the assumptions," not "discuss about the assumptions."'},
 {id:'more-better',category:'Grammar',re:/\bmore better\b/gi,replace:'better',reason:'"Better" is already comparative; it does not need "more."'},
 {id:'information-plural',category:'Grammar',re:/\binformations\b/gi,replace:'information',reason:'"Information" is normally uncountable in this use.'},
 {id:'feedback-plural',category:'Grammar',re:/\bfeedbacks\b/gi,replace:'feedback',reason:'For comments from a bank, "feedback" is normally uncountable.'},
 {id:'in-order',category:'Style',re:/\bin order to\b/gi,replace:'to',reason:'"To" is a shorter alternative here. The original "in order to" is also correct.'},
 {id:'point-time',category:'Style',re:/\bat this point in time\b/gi,replace:'at this point',reason:'"At this point" keeps the time qualification with fewer words. This is an optional edit, not a grammar error.'},
 {id:'due-fact',category:'Style',re:/\bdue to the fact that\b/gi,replace:'because',reason:'"Because" is a more direct way to express the same stated reason. The original wording is not automatically wrong.'}
];
function repair(sentence){let suggestion=sentence;const matches=[];
 for(const rule of rules){rule.re.lastIndex=0;if(rule.re.test(suggestion)){rule.re.lastIndex=0;suggestion=suggestion.replace(rule.re,rule.replace);matches.push(rule);}}
 if(suggestion!==sentence&&/^[A-Z]/.test(sentence))suggestion=suggestion.charAt(0).toUpperCase()+suggestion.slice(1);
 return {suggestion,matches};
}
const functions=[
 {re:/\b(?:thanks|thank you)\b.*\b(?:time|joining|meeting)\b/i,category:'Opening',title:'Open with appreciation',reason:'Acknowledges the other person before introducing the purpose.',pattern:'Thanks for [making time / joining us].',prompt:'Start a meeting with a brief acknowledgement.'},
 {re:/\b(?:we(?:'|\u2019)d like to|we would like to)\b.*\b(?:understand|explore|learn|discuss)\b/i,category:'Opening',title:'State what you want to learn',reason:'Makes the purpose of the discussion explicit.',pattern:'We would like to understand [question or uncertainty].',prompt:'State what you hope to learn from the conversation.'},
 {re:/\b(?:evaluating|considering|exploring)\b.*\b(?:option|direction|model|whether)\b|\b(?:option|direction)\b.*\b(?:evaluating|considering|exploring)\b/i,category:'Clarifying',title:'Keep an option exploratory',reason:'Labels an option as under consideration rather than a settled decision.',pattern:'One option we are evaluating is [option].',prompt:'Describe an option without implying it has been selected.'},
 {re:/\b(?:could|can) (?:we|you) separate\b.*\bfrom\b/i,category:'Comparing',title:'Separate the factors',reason:'Asks the listener to distinguish two factors instead of treating them as one.',pattern:'Could we separate [factor A] from [factor B]?',prompt:'Ask the other person to distinguish two assumptions.'},
 {re:/\b(?:is|was) that based on\b|\b(?:what|which)\b.*\b(?:assumptions?|evidence|support|supports|basis|based on)\b/i,category:'Evidence',title:'Ask what supports the view',reason:'Requests a basis for the assessment rather than treating it as verified.',pattern:'Which assumptions support [assessment]?',prompt:'Ask what supports the assessment you have just heard.'},
 {re:/\b(?:could|can) you clarify\b|\b(?:let me check|am I right in understanding|do you mean|when you say)\b/i,category:'Clarifying',title:'Check your understanding',reason:'Makes room to clarify a meaning before responding to it.',pattern:'When you say [term], do you mean [interpretation]?',prompt:'Check what the other person means without assuming agreement.'},
 {re:/\b(?:let(?:'|\u2019)s|let us) (?:turn|move|come back)|\b(?:with that context|that brings us to|coming back to|that covers)\b/i,category:'Transitions',title:'Connect the next topic',reason:'Signals where the discussion is going and helps the listener follow.',pattern:'With that context, let\'s turn to [next topic].',prompt:'Close the current topic and introduce the next one.'},
 {re:/\b(?:could|can|would) you (?:share|send|circulate)\b|\b(?:to confirm|next steps?|follow.up|let(?:'|\u2019)s recap)\b/i,category:'Closing',title:'Make the follow-up concrete',reason:'Requests a next step or checks what should happen after the discussion.',pattern:'Could you share [material] by [agreed time]?',prompt:'Close the discussion with a clear request for follow-up.'},
 {re:/\b(?:I see|I understand)\b.*\b(?:but|however|concern)\b/i,category:'Tone',title:'Acknowledge, then raise a concern',reason:'Acknowledges the other view before introducing a different consideration.',pattern:'I see [benefit], but my concern is [concern].',prompt:'Raise a concern while acknowledging the other person\'s point.'},
 {re:/\b(?:what|how much)\b.*\b(?:capital|funding|resources)\b.*\b(?:require|need)\b/i,category:'Capital',title:'Ask about the resources required',reason:'Connects the proposed path to its resource requirements.',pattern:'What capital would [option] require?',prompt:'Ask what funding or resources would be needed.'}
];
function templateFor(category){return ({Opening:'frame-1',Clarifying:'frame-2',Comparing:'compare-2',Evidence:'evidence-2',Transitions:'risk-2',Closing:'close-3',Tone:'compare-3',Capital:'risk-2'})[category]||'evidence-2';}
function flagsFor(original,revised){const flags=[];
 const numbers=s=>Array.from(s.matchAll(/\d+(?:[.,]\d+)*(?:%|[kmb]\b)?/gi),m=>m[0]).sort().join('|');
 if(numbers(original)!==numbers(revised))flags.push('Numbers changed. Verify this before approval.');
 const certainty=s=>Array.from(s.matchAll(/\b(?:may|might|could|would|will|must|not|never|definitely|guarantee|considering|evaluating|exploring)\b|n['\u2019]t\b/gi),m=>m[0].toLowerCase()).sort().join('|');
 if(certainty(original)!==certainty(revised))flags.push('The uncertainty or commitment language changed. Check that this is intended.');
 if(/["\u201c\u201d]/.test(original))flags.push('This passage may contain quoted speech. Check who originally said it.');
 return flags;
}
function candidate(docId,turn,all,item){const before=all[turn.index-1],after=all[turn.index+1];
 return {id:'src-'+docId+'-'+hash([turn.speaker,item.kind,item.original,item.category].join('|')),
 templateId:templateFor(item.category),type:item.kind==='keep'?'Useful expression':'Wording improvement',learningKind:item.kind,
 title:item.title,refs:[turn.ref],quotes:[turn.text],original:item.original,phrase:item.phrase,
 goal:item.prompt,question:item.prompt+' Keep the original intent and degree of certainty.',skill:({Transitions:'transition',Comparing:'compare',Closing:'close',Capital:'risk',Opening:'frame'})[item.category]||'evidence',
 selected:false,speaker:turn.speaker,turnId:turn.id,turnIndex:turn.index,categoryLabel:item.category,reason:item.reason,pattern:item.pattern||'',
 contextBefore:before?{speaker:before.speaker,text:before.text,ref:before.ref}:null,
 contextAfter:after?{speaker:after.speaker,text:after.text,ref:after.ref}:null,
 method:item.method||'local',flags:item.kind==='rewrite'?flagsFor(item.original,item.phrase):[]};
}
function review(units,docId,options={}){
 const turns=parseTurns(units),labels=speakers(turns);if(!turns.length)throw Error('No speaking turns found. Check the transcript text.');
 const target=options.target||'';if(!target||target!=='__all__'&&!labels.includes(target))throw Error('Choose your speaker label, or explicitly review all turns.');
 const allExpressions=options.allExpressions!==false;const candidates=[];const seen=new Set();let eligible=0;let usefulFound=0,rewritesFound=0;
 for(const turn of turns){const mine=target==='__all__'||turn.speaker===target;if(mine)eligible++;
  for(const original of sentences(turn.text)){
   if(original.length<8||original.length>700)continue;
   const fixed=repair(original);
   if(mine&&fixed.matches.length){rewritesFound++;if(candidates.filter(c=>c.learningKind==='rewrite').length<12){const key=turn.speaker+'|rewrite|'+original;if(!seen.has(key)){seen.add(key);candidates.push(candidate(docId,turn,turns,{kind:'rewrite',original,phrase:fixed.suggestion,title:fixed.matches.some(m=>m.category==='Grammar')?'A grammar adjustment':'A more concise version',category:fixed.matches.some(m=>m.category==='Grammar')?'Grammar':'Style',reason:fixed.matches.map(m=>m.reason).join(' '),prompt:'Say this point again using the revised wording. Do not change the underlying claim.'}));}}}
   if((mine||allExpressions)&&!fixed.matches.some(m=>m.category==='Grammar')&&original.length<=420){const f=functions.find(f=>f.re.test(original));if(f){usefulFound++;const key=turn.speaker+'|keep|'+original;if(!seen.has(key)&&candidates.filter(c=>c.learningKind==='keep').length<12){seen.add(key);candidates.push(candidate(docId,turn,turns,{kind:'keep',original,phrase:original,title:f.title,category:f.category,reason:f.reason,pattern:f.pattern,prompt:f.prompt}));}}}
  }
 }
 candidates.sort((a,b)=>a.turnIndex-b.turnIndex||a.learningKind.localeCompare(b.learningKind));
 return {candidates,meta:{version:1,method:'local',target,allExpressions,turnCount:turns.length,eligibleTurns:eligible,generatedAt:Date.now(),speakers:labels,limited:usefulFound>12||rewritesFound>12,notes:['Suggestions use a small set of language patterns. No result is not proof that a transcript has no mistakes.','Transcription errors may look like language errors. Check the source before accepting a correction.']}};
}
function validateAI(payload,units,docId,options){
 if(!payload||!Array.isArray(payload.items))throw Error('The review service returned an unexpected format.');
 const turns=parseTurns(units),byId=new Map(turns.map(t=>[t.id,t]));const candidates=[],seen=new Set();let rejected=0;
 for(const item of payload.items.slice(0,24)){
  const t=byId.get(item.turnId);const q=item.quote;
  if(!t||typeof q!=='string'||!q.trim()||q.length>700||!t.text.includes(q)||!['keep','rewrite'].includes(item.kind)){rejected++;continue;}
  if((item.kind==='rewrite'||!options.allExpressions)&&options.target!=='__all__'&&t.speaker!==options.target){rejected++;continue;}
  if(typeof item.suggestion!=='string'||!item.suggestion.trim()||item.suggestion.length>1600||item.kind==='keep'&&item.suggestion!==q||item.kind==='rewrite'&&item.suggestion===q){rejected++;continue;}
  const c=candidate(docId,t,turns,{kind:item.kind,original:q,phrase:item.suggestion,title:String(item.title||'Review this expression').slice(0,100),category:String(item.category||'Clarity').slice(0,40),reason:String(item.reason||'Review this suggestion in context.').slice(0,1600),prompt:String(item.practicePrompt||'Practice this communication purpose in your own words.').slice(0,600),pattern:'',method:'ai'});
  if(c.flags.some(f=>f.startsWith('Numbers changed'))){rejected++;continue;}
  if(!seen.has(c.id)){seen.add(c.id);candidates.push(c);}
 }
 candidates.sort((a,b)=>a.turnIndex-b.turnIndex);
 return {candidates,meta:{version:1,method:'ai',target:options.target,allExpressions:options.allExpressions,turnCount:turns.length,eligibleTurns:turns.filter(t=>options.target==='__all__'||t.speaker===options.target).length,generatedAt:Date.now(),speakers:speakers(turns),rejected,notes:['AI suggestions can be wrong. Check the original passage, intended meaning, and speaker attribution.','Only exact source quotes are accepted. This does not guarantee that a proposed rewrite preserves every nuance.']}};
}
const sample='[00:05] Banker: Thanks for setting this up. What would you like to cover today?\n\n[00:12] Me: Thanks for making time today. We would like to understand how investors might assess the options we are considering.\n\n[01:10] Banker: The growth assumptions matter when comparing those options.\n\n[01:22] Me: We need discuss about the assumptions behind that valuation. Could we separate the effect of the business model from the effect of the growth assumptions?\n\n[02:05] Banker: Is that based on direct investor feedback or your current assessment?\n\n[02:18] Me: At this point in time, we are still evaluating the options. We are collecting feedbacks in order to understand the trade-offs.\n\n[03:14] Me: With that context, let\'s turn to capital requirements.\n\n[04:08] Me: Could you share the comparable companies and assumptions behind that assessment?';
return {parseTurns,speakers,sentences,repair,review,validateAI,flagsFor,sample,hash,MAX_TURNS};
});
