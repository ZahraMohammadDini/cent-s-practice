import {CONFIG} from "./config.js";
import {LETTERS,asTime,scoreText,validateTest,csvCell,categoryBreakdown} from "./core.js";
import * as API from "./api.js";

const $=s=>document.querySelector(s), main=$("#main"), modal=$("#modal");
const esc=x=>String(x??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const accents={reading:["#7655a4","#f1edf9"],math:["#14738a","#e9f6f9"],reasoning:["#3b627b","#edf4f8"],chemistry:["#a15e2c","#fdf1e8"],physics:["#8b741a","#f9f5e5"]};
const css=s=>{const [a,b]=accents[s]||accents.math;return `--section:${a};--section-bg:${b}`};
const btn=(label,action,style="ghost",extra="")=>`<button type="button" class="btn ${style}" data-action="${action}" ${extra}>${label}</button>`;
const icon=(name)=>({flag:"⚑",check:"✓",lock:"▣",prev:"‹",next:"›"}[name]||"");
let view="loading", tests=[], attempt=API.storage.read("active",null), result=API.storage.read("lastResult",null);
let timer, toastTimer, selectedTest="", dashboard={attempts:[],tests:[],tab:"attempts",exam:"",query:"",detail:null,filter:"missed",section:"",upload:null};
let busy=false;
const initialSize=API.storage.read("textSize","standard");
document.documentElement.dataset.textSize=["standard","large","extra"].includes(initialSize)?initialSize:"standard";
function toast(message){const t=$("#toast");t.textContent=message;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),4000)}
function typeset(){
  const math=window.MathJax;
  if(math?.typesetPromise) math.typesetPromise([main]).catch(()=>{});
}
$("#mathjax")?.addEventListener("load",()=>typeset());
function closeModal(){if(modal.open)modal.close();modal.innerHTML="";modal.classList.remove("image-dialog")}
function confirmDialog(title,message,action,label="Continue",danger=false){
  closeModal();
  modal.innerHTML=`<div class="modal-inner"><h2 id="modal-title">${esc(title)}</h2><p>${esc(message)}</p><div class="modal-actions">${btn("Cancel","close-modal")}${btn(esc(label),action,danger?"danger":"primary")}</div></div>`;
  modal.showModal();
}
function help(){
  closeModal();
  modal.innerHTML=`<div class="modal-inner"><h2 id="modal-title">Practice controls</h2><ul class="help-list"><li>Choose one answer (A–E). Select Clear answer to leave it unanswered.</li><li>Jump to any question in the current section, or use the arrows beside the question.</li><li>Flag questions to find them quickly in the navigator.</li><li>Use A–E, arrow keys and F if you prefer the keyboard. Enlarge figures when available.</li><li>A section is locked once finished or its timer reaches zero. The next section starts when you choose to begin.</li><li>Correct +1, incorrect −0.25, unanswered 0.</li></ul><div class="modal-actions">${btn("Got it","close-modal","primary")}</div></div>`;
  modal.showModal()
}
function displaySettings(){
  closeModal();
  modal.innerHTML=`<div class="modal-inner"><h2 id="modal-title">Display settings</h2><p>Change the question and answer text size. Your section timer continues while these settings are open.</p><div class="size-options">${["standard","large","extra"].map((size,i)=>btn(["Standard","Large","Extra large"][i],"text-size",document.documentElement.dataset.textSize===size?"primary":"ghost",`data-size="${size}"`)).join("")}</div><div class="modal-actions">${btn("Done","close-modal","primary")}</div></div>`;
  modal.showModal();
}
function persist(){API.storage.write("active",attempt)}
function setView(next){view=next;render();window.scrollTo(0,0)}
function renderHeader(){
  const inExam=["exam","transition","submitting"].includes(view);
  $("#header").innerHTML=`<div class="brand"><div class="brand-mark" aria-hidden="true">CS</div><div><div class="brand-name">${esc(CONFIG.studioName)}</div><div class="brand-sub">Independent exam preparation</div></div></div><div class="top-actions"><span class="mode">${API.cloud?"Connected":"Local demo"}</span>${inExam?`<span class="student-name">${esc(attempt?.name)}</span>${btn("Help","help","ghost")}`:`${btn(view==="dashboard"||view==="login"?"Student area":"Instructor area",view==="dashboard"||view==="login"?"home":"teacher","ghost")}`}</div>`;
}
function render(){
  renderHeader();
  if(view==="loading")main.innerHTML='<div class="load">Loading practice tests…</div>';
  if(view==="home")renderHome();
  if(view==="exam")renderExam();
  if(view==="transition")renderTransition();
  if(view==="submitting")renderSubmitting();
  if(view==="results")renderResults();
  if(view==="login")renderLogin();
  if(view==="dashboard")renderDashboard();
  typeset();
}
function renderHome(){
  const t=tests.find(t=>t.id===selectedTest)||tests[0];selectedTest=t?.id||"";
  const sections=t?.sections||[],total=sections.reduce((x,s)=>x+s.count,0),minutes=sections.reduce((x,s)=>x+s.minutes,0);
  main.innerHTML=`<div class="welcome"><section class="panel intro"><div><div class="eyebrow">Timed exam practice</div><h1>Prepare under exam conditions.</h1><p class="intro-lead">Work through your practice test one section at a time, with timed questions, answer review flags, and a final score.</p></div><div><div class="section-preview">${sections.map(s=>`<div class="preview-row" style="${css(s.id)}"><span class="section-dot"></span><strong>${esc(s.title)}</strong><span class="muted">${s.count} questions · ${s.minutes} min</span></div>`).join("")}</div>${t?`<p class="form-note" style="margin-top:13px">${total} questions · ${minutes} minutes · +1 correct / −0.25 incorrect / 0 unanswered</p>`:""}</div></section><section class="panel form-panel"><div><h2>Start a practice test</h2><p class="muted small">Enter your details to record your attempt.</p></div>${!API.cloud?`<div class="notice warning">${esc(CONFIG.localNotice||"Preview mode: results stay on this browser. This local version is not connected to shared classroom tracking.")}</div>`:""}${tests.length? `<form id="start-form" class="form-grid"><div class="form-group"><label for="test">Practice test</label><select class="input" id="test" name="test">${tests.map(x=>`<option value="${esc(x.id)}" ${x.id===selectedTest?"selected":""}>${esc(x.title)}</option>`).join("")}</select><p class="form-note">${esc(t?.description)}</p></div><div class="form-group"><label for="name">Student name</label><input id="name" name="name" class="input" autocomplete="name" maxlength="120" required placeholder="First and last name"></div><div class="form-group"><label for="studentId">Student ID <span class="muted">(optional)</span></label><input id="studentId" name="studentId" class="input" maxlength="100" placeholder="Class or roster ID"></div>${API.cloud?'<div class="form-group"><label for="accessCode">Test access code</label><input id="accessCode" name="accessCode" class="input" maxlength="120" autocomplete="off" placeholder="If provided by your instructor"></div>':""}<button class="btn primary wide" type="submit">Begin practice <span aria-hidden="true">→</span></button><div id="form-error" aria-live="polite"></div></form>`: '<div class="notice">No tests are available yet. Ask your instructor to publish one.</div>'}${result?btn("View last result","last-result","ghost"):""}${CONFIG.sampleReport?btn("View example detailed report","sample-report","ghost"):""}<p class="form-note">Your name, answers and score will be saved ${API.cloud?"for your instructor after submission":"in the demonstration browser only"}. This is independent practice, not the official CISIA exam.</p></section></div>`;
}
async function loadHome(){
  if(result?.example)result=API.storage.read("lastResult",null);
  setView("loading");
  try{tests=await API.listTests();setView("home")}catch(e){main.innerHTML=`<section class="panel center-screen"><h2>Could not load tests</h2><p>${esc(e.message)}</p>${btn("Retry","home","primary")}</section>`}
}
async function start(form){
  if(busy)return;busy=true;
  const data=new FormData(form),name=String(data.get("name")||"").trim(),studentId=String(data.get("studentId")||"").trim();
  if(!name){$("#form-error").textContent="Please enter your name.";busy=false;return}
  const submit=form.querySelector('button[type="submit"]');submit.disabled=true;submit.textContent="Starting…";
  try{
    const initial=await API.startAttempt(String(data.get("test")),name,studentId,String(data.get("accessCode")||"").trim());
    attempt={...initial,name,studentId,startedAt:new Date().toISOString(),sectionIndex:0,questionIndex:0,answers:{},flags:{},timings:{},deadline:0,phase:"transition",sectionStarted:null};
    persist();setView("transition");
  }catch(e){$("#form-error").innerHTML=`<div class="notice error">${esc(e.message)}</div>`;submit.disabled=false;submit.textContent="Begin practice →"}
  finally{busy=false}
}
const section=()=>attempt.test.sections[attempt.sectionIndex];
const question=()=>section().questions[attempt.questionIndex];
function counts(s){const answered=s.questions.filter(q=>Number.isInteger(attempt.answers[q.id])).length, flagged=s.questions.filter(q=>attempt.flags[q.id]).length;return {answered,flagged,unanswered:s.questions.length-answered}}
function beginSection(){
  const s=section();attempt.phase="exam";attempt.questionIndex=0;attempt.sectionStarted=Date.now();attempt.deadline=Date.now()+s.minutes*60000;persist();setView("exam");updateTimer();
}
function renderTransition(){
  const s=section(),i=attempt.sectionIndex;
  main.innerHTML=`<section class="panel center-screen" style="${css(s.id)}"><div class="eyebrow">Section ${i+1} of ${attempt.test.sections.length}</div><h1>${esc(s.title)}</h1><div class="preview-row"><span class="section-dot"></span><strong>${s.questions.length} questions</strong><span class="muted">${s.minutes} minutes</span></div><p class="muted">The timer starts when you press Begin section. You may navigate freely within this section. When you finish it or time runs out, it will be locked and cannot be reopened.</p>${i?'<div class="notice">Your previous section has been recorded and locked.</div>':""}<div class="actions">${btn("Begin section","begin-section","primary")}${btn("Instructions","help","ghost")}</div></section>`;
}
function safeImage(img){
  const src=typeof img==="string"?img:img?.src;
  return typeof src==="string"&&/^(https:\/\/|data:image\/(png|jpeg|webp|gif);base64,|\.\/|assets\/)/i.test(src)?src:null;
}
function imageMarkup(img,{option=false}={}){
  const src=safeImage(img);
  if(!src)return esc(img?.alt||"");
  const width=Number.isFinite(img.width)?Math.max(12,Math.min(1400,img.width)):null;
  const formula=img.kind==="formula"||option;
  const picture=`<img class="${formula?"formula-image":"question-image"}" src="${esc(src)}" alt="${esc(img.alt||"Question figure")}" ${width?`style="width:${width}px"`:""}>`;
  if(formula)return picture;
  return `<button class="figure-zoom" type="button" data-action="zoom" aria-label="Enlarge ${esc(img.alt||"question figure")}">${picture}<span class="zoom-label">Enlarge figure ↗</span></button>`;
}
function tableMarkup(t){
  return `<div class="table-wrap"><table class="data-table">${t.caption?`<caption>${esc(t.caption)}</caption>`:""}<thead><tr>${t.headers.map(h=>`<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${t.rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function media(q){
  let out="";
  if(q.passage)out+=`<div class="passage">${esc(q.passage)}</div>`;
  if(q.image)out+=imageMarkup(q.image);
  if(q.table)out+=tableMarkup(q.table);
  return out;
}
function renderQuestionContent(q){
  if(Array.isArray(q.content)&&q.content.length){
    return q.content.map(c=>c.type==="text"?`<div class="question-text">${esc(c.text)}</div>`:c.type==="image"?`<div class="question-media">${imageMarkup(c.image)}</div>`:c.type==="table"?tableMarkup(c.table):"").join("");
  }
  return media(q)+`<div class="question-text">${esc(q.prompt)}</div>`;
}
function optionMarkup(q,k){
  return q.optionImages?.[k]?imageMarkup(q.optionImages[k],{option:true}):esc(q.options[k]);
}
function zoomFigure(button){
  const img=button.querySelector("img");
  if(!img)return;
  closeModal();
  modal.classList.add("image-dialog");
  modal.innerHTML=`<div class="modal-inner"><div class="zoom-head"><h2 id="modal-title">Question figure</h2>${btn("Close","close-modal","ghost")}</div><img class="enlarged-image" src="${esc(img.getAttribute("src"))}" alt="${esc(img.alt)}"></div>`;
  modal.showModal();
}
function renderExam(keepScroll=false){
  const s=section(),q=question(),i=attempt.sectionIndex,j=attempt.questionIndex,c=counts(s),n=s.questions.length,selected=attempt.answers[q.id],last=i===attempt.test.sections.length-1,oldScroll=keepScroll?$(".question-body")?.scrollTop||0:0;
  main.innerHTML=`<div class="exam-heading"><div><div class="eyebrow">Practice session · Section ${i+1} of ${attempt.test.sections.length}</div><h1>${esc(attempt.test.title)}</h1></div><p class="muted small">+1 correct · −0.25 incorrect · 0 unanswered</p></div><div class="exam" style="${css(s.id)}"><aside class="panel left-panel" aria-label="Section and question navigation"><div class="left-title">Your test</div><div class="section-stack">${attempt.test.sections.map((x,k)=>`<div class="section-card ${k===i?"active":k<i?"done":"next"}" style="${css(x.id)}" ${k===i?'aria-current="step"':""}><span class="sec-n">${k<i?icon("check"):String(k+1).padStart(2,"0")}</span><div class="sec-text"><strong>${esc(x.title)}</strong><span>${k<i?"Completed":k===i?`${x.questions.length} questions · ${x.minutes} min`:"Locked"}</span></div>${k>i?'<span class="lock" aria-label="Locked">▣</span>':""}</div>`).join("")}</div><div class="divider"></div><div class="left-title">Question navigator</div><div class="question-grid">${s.questions.map((x,k)=>`<button type="button" class="q-nav ${Number.isInteger(attempt.answers[x.id])?"answered":""} ${k===j?"current":""} ${attempt.flags[x.id]?"flagged":""}" data-action="jump" data-index="${k}" aria-label="Question ${k+1}${Number.isInteger(attempt.answers[x.id])?", answered":", unanswered"}${attempt.flags[x.id]?", flagged":""}" ${k===j?'aria-current="true"':""}>${k+1}</button>`).join("")}</div><div class="legend"><span><i class="key now"></i> Current</span><span><i class="key answered"></i> Answered</span><span><i class="key"></i> Unanswered</span><span><i class="key flagged"></i> Flagged</span></div>${btn(last?"Submit test":"Finish section","finish","accent wide finish-button")}</aside>
  <article class="panel question-panel" aria-label="Current question"><div class="question-toolbar"><span class="question-id">${esc(s.title)} / Question ${String(j+1).padStart(2,"0")} of ${n}</span>${btn(`<span aria-hidden="true">${icon("flag")}</span> ${attempt.flags[q.id]?"Flagged":"Flag for review"}`,"flag",`flag ${attempt.flags[q.id]?"active":""}`,`aria-pressed="${Boolean(attempt.flags[q.id])}"`)}</div><div class="question-stage">${btn("‹","prev","side-nav side-prev",`aria-label="Previous question" ${j===0?"disabled":""}`)}<div class="question-body" tabindex="0">${renderQuestionContent(q)}<div class="options" role="group" aria-label="Answer choices">${q.options.map((x,k)=>`<button type="button" class="option ${selected===k?"selected":""}" data-action="answer" data-index="${k}" aria-pressed="${selected===k}"><span class="option-letter">${LETTERS[k]}</span><span class="option-copy">${optionMarkup(q,k)}</span>${selected===k?'<span class="option-check" aria-hidden="true">✓</span>':""}</button>`).join("")}</div></div>${btn("›","next","side-nav side-next",`aria-label="${j===n-1?"End of section, open confirmation":"Next question"}"`)}</div><div class="question-footer">${btn("‹ Previous","prev","ghost mobile-nav",j===0?"disabled":"")}<span class="selection-status ${Number.isInteger(selected)?"has-answer":""}">${Number.isInteger(selected)?"Answer "+LETTERS[selected]+" selected":"Unanswered"}</span>${btn("Clear answer","clear","plain clear",!Number.isInteger(selected)?"disabled":"")}${btn(j===n-1?"Section end →":"Next →","next","primary next-btn mobile-nav")}</div></article>
  <aside class="panel right-panel" aria-label="Section status"><div class="status-dial" id="status-dial" style="--time-pct:100;--answer-pct:${100*c.answered/n}"><div class="dial-inner"><div class="dial-content"><div class="timer-group"><div class="clock-label">Time remaining</div><div class="clock" id="clock" role="timer" aria-label="Time remaining">--:--</div></div><div class="dial-divider"></div><div class="answer-group"><div class="clock-label">Answers given</div><div class="answers-count">${c.answered}<span> / ${n}</span></div></div></div></div></div><div class="dial-legend"><span><i class="ring-key time-key"></i> Section time</span><span><i class="ring-key answer-key"></i> Answers given</span></div><div class="divider"></div><div class="status-rows"><div class="status-row"><span>Unanswered</span><strong>${c.unanswered}</strong></div><div class="status-row"><span>Flagged</span><strong>${c.flagged}</strong></div></div><div class="divider"></div><div class="tools">${btn("Display settings","settings","ghost wide")}${btn("Controls & help","help","ghost wide")}</div><p class="hint">Only the current section is available. The next section starts after you finish this one.</p></aside></div>`;
  if(keepScroll&&$(".question-body"))$(".question-body").scrollTop=oldScroll;
  updateClock();
}
function updateClock(){
  if(view!=="exam")return;
  const seconds=Math.max(0,Math.ceil((attempt.deadline-Date.now())/1000)),node=$("#clock");
  if(node){node.textContent=asTime(seconds);node.classList.toggle("urgent",seconds<=60)}
  const dial=$("#status-dial");if(dial)dial.style.setProperty("--time-pct",Math.max(0,Math.min(100,100*seconds/(section().minutes*60))));
}
function updateTimer(){
  if(view!=="exam"||!attempt)return;
  updateClock();
  if(Date.now()>=attempt.deadline){closeModal();finishSection(true)}
}
function examAction(action,index){
  if(view!=="exam"||!attempt)return;
  if(Date.now()>=attempt.deadline){updateTimer();return}
  const q=question(),s=section();let keep=false;
  switch(action){
    case "answer":if(index>=0&&index<q.options.length){attempt.answers[q.id]=index;keep=true}break;
    case "clear":delete attempt.answers[q.id];keep=true;break;
    case "flag":attempt.flags[q.id]=!attempt.flags[q.id];keep=true;break;
    case "jump":if(index>=0&&index<s.questions.length)attempt.questionIndex=index;break;
    case "prev":attempt.questionIndex=Math.max(0,attempt.questionIndex-1);break;
    case "next":if(attempt.questionIndex===s.questions.length-1){askFinish();return}else attempt.questionIndex++;break;
  }
  persist();renderExam(keep);typeset();
}
function askFinish(){
  const c=counts(section()),last=attempt.sectionIndex===attempt.test.sections.length-1;
  confirmDialog(last?"Submit your test?":"Finish this section?",`${c.answered} answered · ${c.unanswered} unanswered · ${c.flagged} flagged.\n\nYou cannot return to this section once it is closed.`, "confirm-finish",last?"Submit test":"Finish section");
}
function finishSection(expired=false){
  if(view!=="exam")return;
  closeModal();
  const s=section(),elapsed=Math.min(s.minutes*60,Math.max(0,Math.round((Date.now()-attempt.sectionStarted)/1000)));
  attempt.timings[s.id]={elapsedSeconds:elapsed,expired};
  if(attempt.sectionIndex===attempt.test.sections.length-1){attempt.phase="submitting";persist();setView("submitting");sendAttempt();return}
  attempt.sectionIndex++;attempt.questionIndex=0;attempt.deadline=0;attempt.phase="transition";persist();setView("transition");
  if(expired)toast("Time expired. The previous section has been locked.");
}
function renderSubmitting(error=""){
  main.innerHTML=`<section class="panel center-screen"><div class="eyebrow">Final submission</div><h2>${error?"Your answers are saved locally":"Submitting your answers…"}</h2><p class="muted">${error?"The shared result has not been confirmed. Retry when your connection is available. Do not clear browser data.":"Please wait while your score is calculated."}</p>${error?`<div class="notice error">${esc(error)}</div>${btn("Retry submission","retry","primary")}`:""}</section>`;
}
async function sendAttempt(){
  if(busy)return;busy=true;
  try{
    const grade=await API.submitAttempt(attempt);
    result={name:attempt.name,studentId:attempt.studentId,attemptId:attempt.attemptId,testTitle:attempt.test.title,submittedAt:new Date().toISOString(),grade,cloud:API.cloud};
    API.storage.write("lastResult",result);API.storage.remove("active");attempt=null;setView("results");
  }catch(e){renderSubmitting(e.message)}
  finally{busy=false}
}
function stat(label,value,cls,small=""){return `<div class="panel stat ${cls}"><div class="small ${cls==="score"?"":"muted"}">${label}</div><div class="value">${value}${small?` <small>${small}</small>`:""}</div></div>`}
function resultStats(g){return `<div class="result-score">${stat("Net score",scoreText(g.score),"score","/ "+g.total)}${stat("Correct",g.correct,"correct")}${stat("Incorrect",g.incorrect,"incorrect")}${stat("Unanswered",g.unanswered,"unanswered")}</div>`}
function sectionReport(g){return `<div class="panel report-panel"><h2>Results by section</h2><div class="table-wrap"><table class="report-table"><thead><tr><th>Section</th><th class="num">Correct</th><th class="num">Incorrect</th><th class="num">Unanswered</th><th class="num">Net score</th></tr></thead><tbody>${g.sections.map(s=>`<tr><td><strong>${esc(s.title)}</strong></td><td class="num">${s.correct}</td><td class="num">${s.incorrect}</td><td class="num">${s.unanswered}</td><td class="num"><strong>${scoreText(s.score)}</strong> / ${s.total}</td></tr>`).join("")}</tbody></table></div></div>`}
function detailedSubjectReport(g){
  return `<section class="panel report-panel subject-report"><div class="subject-report-heading"><div><h2>Detailed subject results</h2><p class="muted small">Correct, unanswered and incorrect answers for every assessed subject.</p></div></div><div class="subject-sections">${g.sections.map(s=>{
    const rows=s.categories|| (s.questions?categoryBreakdown(s.id,s.questions):null);
    if(!rows)return `<section class="subject-section" style="${css(s.id)}"><h3>${esc(s.title)}</h3><div class="notice warning">Subject details are unavailable for this older attempt. Complete a categorized test to receive a detailed report.</div></section>`;
    return `<section class="subject-section" style="${css(s.id)}" aria-label="${esc(s.title)} subject results"><div class="subject-section-head"><div class="subject-title"><span class="section-dot"></span><h3>${esc(s.title)}</h3>${s.id==="reading"?'<span class="reading-tag">Practice skills</span>':""}</div><span class="subject-section-score"><strong>${scoreText(s.score)}</strong> / ${s.total} points</span></div><div class="table-wrap subject-table-wrap"><table class="subject-table"><colgroup><col class="subject-col"><col class="count-col"><col class="count-col"><col class="count-col"></colgroup><thead><tr><th scope="col">Subject</th><th scope="col" class="count correct-head">Correct answers</th><th scope="col" class="count blank-head">Answers not given</th><th scope="col" class="count incorrect-head">Incorrect answers</th></tr></thead><tbody>${rows.map(r=>`<tr class="${r.total===0?"not-assessed":""}"><th scope="row">${esc(r.subject)}${r.total===0?'<span class="not-assessed-label"> (not assessed)</span>':""}</th><td class="count correct-count">${r.correct}</td><td class="count blank-count">${r.unanswered}</td><td class="count incorrect-count">${r.incorrect}</td></tr>`).join("")}</tbody><tfoot><tr><th scope="row">Section total</th><td class="count">${s.correct}</td><td class="count">${s.unanswered}</td><td class="count">${s.incorrect}</td></tr></tfoot></table></div></section>`;
  }).join("")}</div><p class="report-footnote">Reading categories are practice skills, not categories supplied by the sample results report. Subjects with no questions are marked “not assessed.” Biology is excluded.</p></section>`;
}
function renderResults(){
  if(!result){loadHome();return}
  const g=result.grade;
  main.innerHTML=`<div class="results student-report"><div class="result-head student-report-head"><div><div class="eyebrow">${result.example?"Illustrative report":"Completed practice"} · ${esc(CONFIG.studioName)}</div><h1>Your results</h1><p class="muted"><strong>${esc(result.name)}</strong> · ${esc(result.testTitle)}</p><p class="muted small">Submitted ${esc(dateLabel(result.submittedAt))}${result.studentId?" · Student ID "+esc(result.studentId):""}</p>${result.attemptId?`<p class="muted tiny attempt-reference">Attempt reference: ${esc(result.attemptId)}</p>`:""}</div><div class="result-actions no-print">${btn("Print / Save PDF","print-report","primary")}${btn("Back to tests","home","ghost")}</div></div><div class="notice success no-print">${result.example?"Example report only. No student submission has been created.":result.cloud?"Submission confirmed. Your instructor can review your answers.":"Preview submission saved on this browser. Open Instructor area to review it."}</div>${resultStats(g)}<div class="panel report-panel score-calc"><h2>Score calculation</h2><p class="muted small">${g.correct} × 1 − ${g.incorrect} × 0.25 + ${g.unanswered} × 0 = <strong>${scoreText(g.score)}</strong>. This is the raw practice score, not a normalized CISIA score.</p></div>${sectionReport(g)}${detailedSubjectReport(g)}<p class="report-print-footer">Independent practice examination · This is not an official CISIA results report.</p></div>`;
}
function renderLogin(){
  main.innerHTML=`<section class="panel center-screen"><h1>Instructor sign in</h1><p class="muted">Sign in with the instructor account configured for this practice site.</p><form id="login-form" class="form-grid"><div class="form-group"><label for="email">Email</label><input class="input" name="email" id="email" type="email" autocomplete="username" required></div><div class="form-group"><label for="password">Password</label><input class="input" name="password" id="password" type="password" autocomplete="current-password" required></div><button class="btn primary" type="submit">Sign in</button><div id="login-error"></div></form>${btn("Back to student area","home","ghost")}</section>`;
}
async function teacher(){
  if(!API.signedIn()){setView("login");return}
  setView("loading");
  try{[dashboard.attempts,dashboard.tests]=await Promise.all([API.listAttempts(),API.teacherTests()]);dashboard.detail=null;setView("dashboard")}
  catch(e){if(API.cloud){API.signOut();setView("login");$("#login-error").innerHTML=`<div class="notice error">${esc(e.message)}</div>`}else{toast(e.message);loadHome()}}
}
async function login(form){
  if(busy)return;busy=true;const data=new FormData(form);const b=form.querySelector("button");b.disabled=true;b.textContent="Signing in…";
  try{await API.signIn(String(data.get("email")),String(data.get("password")));await teacher()}catch(e){$("#login-error").innerHTML=`<div class="notice error">${esc(e.message)}</div>`;b.disabled=false;b.textContent="Sign in"}
  finally{busy=false}
}
function filteredAttempts(){
  const q=dashboard.query.toLowerCase().trim();
  return dashboard.attempts.filter(a=>(!dashboard.exam||a.testId===dashboard.exam)&&(!q||[a.name,a.studentId,a.testTitle].join(" ").toLowerCase().includes(q)));
}
function dateLabel(s){try{return new Date(s).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"})}catch{return s}}
function attemptRows(rows){
  return rows.length?`<div class="table-wrap"><table class="report-table"><thead><tr><th>Student</th><th>Test / submitted</th><th class="num">Score</th><th class="num">Correct</th><th class="num">Wrong</th><th class="num">Blank</th><th></th></tr></thead><tbody>${rows.map(a=>`<tr><td><strong>${esc(a.name)}</strong><div class="muted tiny">${esc(a.studentId||"No student ID")}</div></td><td>${esc(a.testTitle)}<div class="muted tiny">${esc(dateLabel(a.submittedAt))}</div></td><td class="num"><strong>${scoreText(a.result.score)}</strong> / ${a.result.total}</td><td class="num">${a.result.correct}</td><td class="num">${a.result.incorrect}</td><td class="num">${a.result.unanswered}</td><td><button class="link-button" data-action="view-attempt" data-id="${esc(a.id)}">Review</button></td></tr>`).join("")}</tbody></table></div>`:'<div class="empty">No matching completed attempts yet.</div>';
}
function difficulty(rows){
  const map=new Map();
  for(const a of rows){for(const s of a.result.sections){for(const q of s.questions||[]){
    const k=a.testId+"|"+q.id+"|"+q.prompt+"|"+q.correct+"|"+JSON.stringify(q.options);
    if(!map.has(k))map.set(k,{test:a.testTitle,section:s.title,number:q.number,topic:q.topic||"",prompt:q.prompt,wrong:0,blank:0,total:0});
    const v=map.get(k);v.total++;if(q.status==="incorrect")v.wrong++;if(q.status==="unanswered")v.blank++;
  }}}
  const hardest=[...map.values()].filter(q=>q.wrong+q.blank>0).sort((a,b)=>(b.wrong+b.blank)/b.total-(a.wrong+a.blank)/a.total||b.total-a.total).slice(0,15);
  return hardest.length?`<div class="panel report-panel"><h2>Most missed questions</h2><p class="muted small">Based on the filtered attempts, counted across all submissions (including retakes).</p><div class="table-wrap"><table class="report-table"><thead><tr><th>Question / topic</th><th class="num">Wrong</th><th class="num">Blank</th><th class="num">Missed</th></tr></thead><tbody>${hardest.map(q=>`<tr><td><strong>${esc(q.test)} · ${esc(q.section)} Q${q.number}</strong><div class="muted tiny">${esc(q.topic||q.prompt.slice(0,120))}</div></td><td class="num">${q.wrong}</td><td class="num">${q.blank}</td><td class="num">${q.wrong+q.blank}/${q.total} (${Math.round(100*(q.wrong+q.blank)/q.total)}%)</td></tr>`).join("")}</tbody></table></div></div>`:"";
}
function renderDashboard(){
  if(dashboard.detail){renderDetail(dashboard.detail);return}
  const rows=filteredAttempts(),avg=rows.length?rows.reduce((s,a)=>s+a.result.score,0)/rows.length:0;
  main.innerHTML=`<div class="dashboard"><div class="result-head"><div><div class="eyebrow">Instructor workspace</div><h1>Student progress</h1><p class="muted">${API.cloud?"Shared submissions across student devices":"Local demonstration · submissions on this browser"}</p></div><div class="filters">${btn("Refresh","refresh","ghost")}${API.cloud?btn("Sign out","signout","ghost"):""}</div></div>${!API.cloud?'<div class="notice warning">Local demo only. Connect Supabase before sharing the tool with your class.</div>':""}<div class="dash-tabs">${btn("Student attempts","tab-attempts",dashboard.tab==="attempts"?"active":"")}${btn("Manage tests","tab-tests",dashboard.tab==="tests"?"active":"")}</div>${dashboard.tab==="attempts"?`<div class="dash-grid">${stat("Completed attempts",rows.length,"")}${stat("Students",new Set(rows.map(a=>a.studentId||a.name.toLowerCase())).size,"")}${stat("Average raw score",rows.length?scoreText(avg):"—","")}</div><div class="panel report-panel"><div class="result-head"><h2>Submitted attempts</h2>${btn("Export question-level CSV","export","ghost",!rows.length?"disabled":"")}</div><div class="filters"><input class="input search" id="dash-search" placeholder="Search student name or ID" aria-label="Search student name or ID" value="${esc(dashboard.query)}"><select id="dash-test" class="input" aria-label="Filter by test"><option value="">All tests</option>${[...new Map([...dashboard.tests.map(t=>[t.id,t.title]),...dashboard.attempts.map(a=>[a.testId,a.testTitle])])].map(([id,title])=>`<option value="${esc(id)}" ${dashboard.exam===id?"selected":""}>${esc(title)}</option>`).join("")}</select></div><div id="attempt-rows">${attemptRows(rows)}</div></div><div id="difficulty">${difficulty(rows)}</div>`:renderTestsTab()}</div>`;
}
function renderTestsTab(){
  return `<div class="admin-upload"><div class="panel report-panel"><h2>Import a practice test</h2><p class="muted small">Upload a JSON test file containing sections, questions and the answer key. Publishing the same ID replaces the available version; existing submitted attempts retain their original question snapshot.</p><form id="upload-form" class="upload-box"><label for="test-file" class="small"><strong>Test JSON</strong></label><input type="file" id="test-file" accept=".json,application/json" required>${API.cloud?'<div class="form-group"><label for="publish-code">Class access code</label><input id="publish-code" class="input" name="code" maxlength="120" placeholder="Optional shared code"></div>':""}<div id="upload-preview" class="form-note">Select a valid test file.</div><button type="submit" class="btn primary" id="publish-btn" disabled>Publish test</button></form><a class="small" href="./test-template.json" download>Download the JSON template</a></div><div class="panel report-panel"><h2>Available tests</h2><div class="review-list">${dashboard.tests.length?dashboard.tests.map(t=>`<div class="review-item"><div class="result-head"><div><strong>${esc(t.title)}</strong><p class="muted tiny">${esc(t.id)} · ${t.sections.reduce((sum,s)=>sum+s.count,0)} questions · ${t.published?"Published":"Archived"}</p></div>${t.published&&!t.reserved?`<button type="button" data-action="archive" data-id="${esc(t.id)}" class="btn ghost">Archive</button>`:""}</div></div>`).join(""):'<div class="empty">No tests published yet.</div>'}</div></div></div>`;
}
function renderDetail(a){
  const g=a.result;
  const filtered=g.sections.flatMap(s=>s.questions||[]).filter(q=>(dashboard.filter==="all"||dashboard.filter==="missed"&&q.status!=="correct"||dashboard.filter===q.status)&&(!dashboard.section||q.sectionId===dashboard.section));
  main.innerHTML=`<div class="results"><div class="result-head"><div><div class="eyebrow">Attempt review</div><h1>${esc(a.name)}</h1><p class="muted">${esc(a.testTitle)} · ${esc(dateLabel(a.submittedAt))} ${a.studentId?"· ID "+esc(a.studentId):""}</p></div>${btn("Back to attempts","back-attempts","ghost")}</div>${resultStats(g)}${sectionReport(g)}${detailedSubjectReport(g)}<div class="panel report-panel"><h2>Question-by-question review</h2><div class="filters"><select class="input" id="review-filter" aria-label="Filter answer status">${[["missed","Missed (wrong + blank)"],["all","All questions"],["incorrect","Incorrect"],["unanswered","Unanswered"],["correct","Correct"]].map(([v,l])=>`<option value="${v}" ${dashboard.filter===v?"selected":""}>${l}</option>`).join("")}</select><select id="review-section" class="input" aria-label="Filter section"><option value="">All sections</option>${g.sections.map(s=>`<option value="${esc(s.id)}" ${dashboard.section===s.id?"selected":""}>${esc(s.title)}</option>`).join("")}</select><span class="small muted">${filtered.length} questions</span></div><div class="review-list">${filtered.length?filtered.map(q=>`<details class="review-item"><summary><span class="summary-title">${esc(q.section)} · Q${q.number}${q.category?" · "+esc(q.category):""}${q.topic?" · "+esc(q.topic):""}${q.sourcePage?" · PDF p. "+esc(q.sourcePage):""}${a.flags?.includes(q.id)?" · ⚑":""}</span><span class="status-chip ${q.status}">${q.status}</span></summary><div class="review-content"><div class="review-body-media">${renderQuestionContent(q)}</div><div class="answer-detail ${q.status==="incorrect"?"bad":q.status==="correct"?"good":""}"><strong>Student answer:</strong> ${q.selected===null?"None":LETTERS[q.selected]+". "+optionMarkup(q,q.selected)}</div><div class="answer-detail good"><strong>Correct answer:</strong> ${LETTERS[q.correct]}. ${optionMarkup(q,q.correct)}</div>${q.explanation?`<p class="small"><strong>Explanation:</strong> ${esc(q.explanation)}</p>`:""}</div></details>`).join(""):'<div class="empty">No questions match this filter.</div>'}</div></div></div>`;
}
function exportCsv(){
  const lines=[["Attempt ID","Student","Student ID","Test","Submitted at","Section","Question","Question ID","Source PDF page","Report category","Topic","Status","Selected option","Correct option","Points","Prompt","Student answer","Correct answer"]];
  for(const a of filteredAttempts())for(const s of a.result.sections)for(const q of s.questions)lines.push([a.id,a.name,a.studentId,a.testTitle,a.submittedAt,s.title,q.number,q.id,q.sourcePage,q.category,q.topic,q.status,q.selected===null?"":LETTERS[q.selected],LETTERS[q.correct],q.status==="correct"?1:q.status==="incorrect"?-0.25:0,q.prompt,q.selected===null?"":q.options[q.selected],q.options[q.correct]]);
  const blob=new Blob(["\ufeff"+lines.map(r=>r.map(csvCell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="cent-s-question-results.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
let archiveId=null;
document.addEventListener("click",async e=>{
  const b=e.target.closest("[data-action]");if(!b||b.disabled)return;
  const action=b.dataset.action,idx=Number(b.dataset.index);
  if(["answer","clear","flag","jump","prev","next"].includes(action)){examAction(action,idx);return}
  switch(action){
    case "help":help();break;
    case "print-report":if(view==="results")window.print();break;
    case "sample-report":if(!API.cloud&&CONFIG.sampleReport){result={...CONFIG.sampleReport,example:true,cloud:false};setView("results")}break;
    case "settings":displaySettings();break;
    case "text-size":if(["standard","large","extra"].includes(b.dataset.size)){document.documentElement.dataset.textSize=b.dataset.size;API.storage.write("textSize",b.dataset.size);displaySettings()}break;
    case "zoom":zoomFigure(b);break;
    case "close-modal":closeModal();break;
    case "home":if(!attempt)loadHome();break;
    case "teacher":if(!attempt)teacher();break;
    case "begin-section":beginSection();break;
    case "finish":if(view==="exam")askFinish();break;
    case "confirm-finish":finishSection();break;
    case "retry":sendAttempt();break;
    case "last-result":setView("results");break;
    case "refresh":teacher();break;
    case "tab-attempts":dashboard.tab="attempts";renderDashboard();break;
    case "tab-tests":dashboard.tab="tests";dashboard.upload=null;renderDashboard();break;
    case "view-attempt":dashboard.detail=dashboard.attempts.find(a=>a.id===b.dataset.id);dashboard.filter="missed";dashboard.section="";render();window.scrollTo(0,0);break;
    case "back-attempts":dashboard.detail=null;render();break;
    case "signout":API.signOut();setView("login");break;
    case "export":exportCsv();break;
    case "archive":archiveId=b.dataset.id;confirmDialog("Archive this test?","It will not appear for new students. Existing attempts and their results are retained.","confirm-archive","Archive",true);break;
    case "confirm-archive":try{closeModal();await API.archiveTest(archiveId);await teacher();toast("Test archived.")}catch(e){toast(e.message)}break;
  }
});
document.addEventListener("submit",async e=>{
  if(e.target.id==="start-form"){e.preventDefault();start(e.target)}
  if(e.target.id==="login-form"){e.preventDefault();login(e.target)}
  if(e.target.id==="upload-form"){e.preventDefault();if(!dashboard.upload||busy)return;busy=true;const b=$("#publish-btn");b.disabled=true;b.textContent="Publishing…";try{await API.publishTest(dashboard.upload,String(new FormData(e.target).get("code")||"").trim());dashboard.upload=null;await teacher();toast("Test published.")}catch(err){toast(err.message);b.disabled=false;b.textContent="Publish test"}finally{busy=false}}
});
document.addEventListener("change",async e=>{
  if(e.target.id==="test"){
    const state=new FormData($("#start-form"));selectedTest=e.target.value;renderHome();for(const name of ["name","studentId","accessCode"]){const n=document.getElementsByName(name)[0];if(n)n.value=state.get(name)||""}
  }
  if(e.target.id==="dash-test"){dashboard.exam=e.target.value;renderDashboard()}
  if(e.target.id==="review-filter"){dashboard.filter=e.target.value;render();typeset()}
  if(e.target.id==="review-section"){dashboard.section=e.target.value;render();typeset()}
  if(e.target.id==="test-file"){
    dashboard.upload=null;$("#publish-btn").disabled=true;
    try{
      const file=e.target.files[0];if(!file)return;if(file.size>15*1024*1024)throw Error("Test file is larger than 15 MB.");
      dashboard.upload=validateTest(JSON.parse(await file.text()));
      $("#upload-preview").textContent=`${dashboard.upload.title} · ${dashboard.upload.sections.reduce((n,s)=>n+s.questions.length,0)} questions · Valid answer key`;$("#publish-btn").disabled=false;
    }catch(err){$("#upload-preview").textContent=err.message}
  }
});
document.addEventListener("input",e=>{
  if(e.target.id==="dash-search"){dashboard.query=e.target.value;const rows=filteredAttempts();$("#attempt-rows").innerHTML=attemptRows(rows);$("#difficulty").innerHTML=difficulty(rows);const stats=document.querySelectorAll(".dash-grid .value");stats[0].textContent=rows.length;stats[1].textContent=new Set(rows.map(a=>a.studentId||a.name.toLowerCase())).size;stats[2].textContent=rows.length?scoreText(rows.reduce((s,a)=>s+a.result.score,0)/rows.length):"—"}
});
document.addEventListener("keydown",e=>{
  if(view!=="exam"||modal.open||e.altKey||e.ctrlKey||e.metaKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.repeat)return;
  const k=e.key.toUpperCase();if(LETTERS.includes(k)&&k.length===1){e.preventDefault();examAction("answer",LETTERS.indexOf(k))}
  else if(k==="ARROWLEFT"){e.preventDefault();examAction("prev")}
  else if(k==="ARROWRIGHT"){e.preventDefault();examAction("next")}
  else if(k==="F"){e.preventDefault();examAction("flag")}
});
modal.addEventListener("close",()=>modal.classList.remove("image-dialog"));
timer=setInterval(updateTimer,250);
document.addEventListener("visibilitychange",updateTimer);
if(attempt?.phase==="exam"){setView("exam");updateTimer()}
else if(attempt?.phase==="transition")setView("transition");
else if(attempt?.phase==="submitting"){setView("submitting");sendAttempt()}
else{attempt=null;loadHome()}
