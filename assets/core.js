// Category labels from the supplied results report; reading is a practice taxonomy.
export const REPORT_CATEGORIES = Object.freeze({
  "reading": [
    "Vocabulary and meaning in context",
    "Reference and cohesion",
    "Explicit information and detail",
    "Figurative language and inference",
    "Main idea and global comprehension"
  ],
  "math": [
    "Numbers",
    "Combinatorics and probability",
    "Algebra",
    "Functions",
    "Geometry",
    "Exponentials and logarithms",
    "Basic Statistics"
  ],
  "reasoning": [
    "Problem solving and basic mathematical language",
    "Interpretation and manipulation of data",
    "Logic and deductive reasoning"
  ],
  "chemistry": [
    "Chemical Reactions and Stoichiometry",
    "Microscopic Properties of Matter and Composition of Substances",
    "Compounds and Solutions",
    "Oxidation and Reduction (Redox)",
    "Applied Chemistry",
    "Macroscopic Properties of Matter",
    "Periodic Trends and Atomic Structure",
    "Thermodynamics and Kinetics",
    "Acids and Bases",
    "Organic Chemistry"
  ],
  "physics": [
    "Point particle dynamics, energy and work",
    "Point particle kinematics",
    "Physical quantities and measurement",
    "Fluid mechanics and thermodynamics",
    "Electromagnetism principles"
  ]
});
export const UNCLASSIFIED_CATEGORY = "Unclassified";
export function categoryBreakdown(sectionId,questions) {
  const labels=REPORT_CATEGORIES[sectionId]||[];
  const byCategory=new Map(labels.map(subject=>[subject,{subject,correct:0,unanswered:0,incorrect:0,total:0}]));
  for(const q of questions||[]){
    if(!["correct","unanswered","incorrect"].includes(q.status))continue;
    const label=labels.includes(q.category)?q.category:UNCLASSIFIED_CATEGORY;
    if(!byCategory.has(label))byCategory.set(label,{subject:label,correct:0,unanswered:0,incorrect:0,total:0});
    const row=byCategory.get(label);row[q.status]++;row.total++;
  }
  return [...byCategory.values()];
}
export const SECTION_ORDER = ["reading","math","reasoning","chemistry","physics"];
export const LETTERS = "ABCDE";
export const scoreText = n => Number(n).toFixed(2).replace(/\.00$/,"").replace(/(\.\d)0$/,"$1");
export const asTime = sec => `${String(Math.floor(Math.max(0,sec)/60)).padStart(2,"0")}:${String(Math.max(0,sec)%60).padStart(2,"0")}`;
function validTable(t) {
  return t && Array.isArray(t.headers) && t.headers.length > 0 && t.headers.every(h=>typeof h==="string")
    && Array.isArray(t.rows) && t.rows.every(r=>Array.isArray(r)&&r.length===t.headers.length&&r.every(c=>typeof c==="string"||typeof c==="number"));
}
function validImage(img) {
  const src=typeof img==="string"?img:img?.src;
  return typeof src==="string" && /^(https:\/\/|data:image\/(png|jpeg|webp|gif);base64,|\.\/|assets\/)/i.test(src);
}
export function validateTest(test) {
  if (!test || !/^[a-z0-9][a-z0-9-]{1,79}$/.test(test.id || "") || typeof test.title !== "string" || !test.title.trim() || test.title.length>150) throw Error("Provide a test ID (lowercase letters, digits and hyphens) and a title.");
  if (!Array.isArray(test.sections) || !test.sections.length || test.sections.length > SECTION_ORDER.length) throw Error("A test needs one to five supported sections.");
  const ids = new Set(), sections = new Set();
  let last=-1;
  for (const s of test.sections) {
    const order=SECTION_ORDER.indexOf(s.id);
    if(order<0 || order<=last || sections.has(s.id)) throw Error("Sections must use reading, math, reasoning, chemistry, physics, in that order. Biology is not supported.");
    last=order; sections.add(s.id);
    if(typeof s.title!=="string" || !s.title.trim() || !Number.isInteger(s.minutes) || s.minutes<1 || s.minutes>180 || !Array.isArray(s.questions) || !s.questions.length || s.questions.length>100) throw Error("Each section must have a title, 1–180 minutes and 1–100 questions.");
    for(const q of s.questions){
      if(!q || typeof q.id!=="string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(q.id) || ids.has(q.id)) throw Error("Every question must have a unique ID.");
      ids.add(q.id);
      if(Object.hasOwn(q,"category") && !REPORT_CATEGORIES[s.id].includes(q.category))throw Error(`Question ${q.id} has an invalid report category for ${s.title}.`);
      if(typeof q.prompt!=="string" || !q.prompt.trim() || !Array.isArray(q.options) || q.options.length!==5 || q.options.some(x=>typeof x!=="string" || !x.trim()) || !Number.isInteger(q.correct)||q.correct<0||q.correct>4) throw Error(`Question ${q.id} requires a prompt, five answer strings and correct index 0–4.`);
      if(q.table && !validTable(q.table)) throw Error(`Invalid table in question ${q.id}.`);
      if(q.image && !validImage(q.image))throw Error(`Invalid image in question ${q.id}.`);
      if(q.content && (!Array.isArray(q.content) || !q.content.length || q.content.some(c=>!c || !(c.type==="text"&&typeof c.text==="string"&&c.text.trim() || c.type==="table"&&validTable(c.table) || c.type==="image"&&validImage(c.image)))))throw Error(`Invalid ordered content in question ${q.id}.`);
      if(q.optionImages && (typeof q.optionImages!=="object" || Object.entries(q.optionImages).some(([k,v])=>!["0","1","2","3","4"].includes(k)||!validImage(v))))throw Error(`Invalid option image in question ${q.id}.`);
    }
  }
  return test;
}
export function publicTest(test) {
  return {...test, sections:test.sections.map(s=>({...s,questions:s.questions.map(({id,prompt,options,passage,table,image,content,optionImages})=>({id,prompt,options,...(passage?{passage}:{}),...(table?{table}:{}),...(image?{image}:{}),...(content?{content}:{}),...(optionImages?{optionImages}:{})}))}))};
}
export function summarize(test) {
  return {id:test.id,title:test.title,description:test.description||"",sections:test.sections.map(s=>({id:s.id,title:s.title,minutes:s.minutes,count:s.questions.length}))};
}
export function grade(test,answers) {
  const sections = test.sections.map(s=>{
    let correct=0,incorrect=0,unanswered=0;
    const questions=s.questions.map((q,i)=>{
      const selected=Number.isInteger(answers[q.id]) && answers[q.id]>=0 && answers[q.id]<5 ? answers[q.id]:null;
      const status=selected===null?"unanswered":selected===q.correct?"correct":"incorrect";
      if(status==="correct") correct++; else if(status==="incorrect") incorrect++; else unanswered++;
      return {...q,number:i+1,section:s.title,sectionId:s.id,selected,status};
    });
    return {id:s.id,title:s.title,correct,incorrect,unanswered,score:correct-incorrect/4,total:s.questions.length,categories:categoryBreakdown(s.id,questions),questions};
  });
  const result={correct:0,incorrect:0,unanswered:0,score:0,total:0,sections};
  for(const s of sections) for(const k of ["correct","incorrect","unanswered","score","total"]) result[k]+=s[k];
  return result;
}
export function csvCell(v) {
  let s=String(v??"");
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s="'"+s;
  return '"'+s.replaceAll('"','""')+'"';
}
