import {CONFIG} from "./config.js";
import {DEMO} from "./demo.js";
import {grade,publicTest,summarize,validateTest,categoryBreakdown} from "./core.js";
export const cloud=Boolean(CONFIG.supabaseUrl.trim()&&CONFIG.supabaseAnonKey.trim());
const prefix=CONFIG.storageNamespace||"cent-s-studio:";
export const storage={
  read(key,fallback){try{return JSON.parse(localStorage.getItem(prefix+key))??fallback}catch{return fallback}},
  write(key,data){localStorage.setItem(prefix+key,JSON.stringify(data))},
  remove(key){localStorage.removeItem(prefix+key)}
};
let session=storage.read("auth",null);
function tests(){return [DEMO,...storage.read("tests",[])]}
async function request(path,body,token){
  const res=await fetch(CONFIG.supabaseUrl.replace(/\/$/,"")+path,{
    method:"POST",headers:{"Content-Type":"application/json","apikey":CONFIG.supabaseAnonKey,...(token?{Authorization:"Bearer "+token}:{} )},body:JSON.stringify(body)
  });
  const result=await res.json().catch(()=>null);
  if(!res.ok) throw Error(result?.message||result?.msg||result?.error_description||("Request failed ("+res.status+")."));
  return result;
}
async function rpc(name,args={},teacher=false){
  if(teacher){
    if(!session) throw Error("Sign in as the instructor.");
    if(session.expires_at && session.expires_at*1000 < Date.now()+60000){
      try{session=await request("/auth/v1/token?grant_type=refresh_token",{refresh_token:session.refresh_token}); storage.write("auth",session)}
      catch(e){signOut();throw Error("Your session expired. Please sign in again.")}
    }
  }
  return request("/rest/v1/rpc/"+name,args,teacher?session.access_token:CONFIG.supabaseAnonKey.startsWith("eyJ")?CONFIG.supabaseAnonKey:null);
}
export function signOut(){session=null;storage.remove("auth")}
export function signedIn(){return !cloud||Boolean(session)}
export async function signIn(email,password){
  session=await request("/auth/v1/token?grant_type=password",{email,password});
  storage.write("auth",session);
  try{await rpc("studio_teacher_tests",{},true)}catch(e){signOut();throw e}
}
export async function listTests(){return cloud?rpc("studio_list_tests"):tests().map(summarize)}
export async function startAttempt(testId,name,studentId,code){
  if(cloud)return rpc("studio_start_attempt",{p_test_id:testId,p_name:name,p_student_id:studentId,p_access_code:code});
  const t=tests().find(t=>t.id===testId);if(!t)throw Error("Test not found.");
  const uuid=()=>globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2);
  return {attemptId:uuid(),token:uuid(),test:publicTest(t),localSnapshot:t};
}
export function withoutQuestions(result){return {...result,sections:result.sections.map(({questions,...s})=>({...s,categories:s.categories||categoryBreakdown(s.id,questions)}))}}
export async function submitAttempt(attempt){
  if(cloud)return rpc("studio_submit_attempt",{p_attempt_id:attempt.attemptId,p_token:attempt.token,p_answers:attempt.answers,p_flags:Object.keys(attempt.flags).filter(id=>attempt.flags[id]),p_timings:attempt.timings});
  const rows=storage.read("attempts",[]),prior=rows.find(a=>a.id===attempt.attemptId);
  if(prior)return withoutQuestions(prior.result);
  const snapshot=attempt.localSnapshot||tests().find(t=>t.id===attempt.test.id);
  if(!snapshot)throw Error("The original test is unavailable.");
  const result=grade(snapshot,attempt.answers);
  rows.unshift({id:attempt.attemptId,testId:snapshot.id,testTitle:snapshot.title,name:attempt.name,studentId:attempt.studentId,startedAt:attempt.startedAt,submittedAt:new Date().toISOString(),flags:Object.keys(attempt.flags).filter(id=>attempt.flags[id]),timings:attempt.timings,result});
  storage.write("attempts",rows);
  return withoutQuestions(result);
}
export async function listAttempts(){return cloud?rpc("studio_teacher_attempts",{},true):storage.read("attempts",[])}
export async function teacherTests(){return cloud?rpc("studio_teacher_tests",{},true):tests().map(t=>({...summarize(t),published:true,reserved:t.id===DEMO.id}))}
export async function publishTest(test,code){
  validateTest(test);
  if(cloud)return rpc("studio_teacher_publish",{p_test:test,p_access_code:code},true);
  if(test.id===DEMO.id)throw Error("Choose a different ID; the built-in preview test is reserved.");
  const current=storage.read("tests",[]).filter(t=>t.id!==test.id);
  current.push(test);storage.write("tests",current);
  return true;
}
export async function archiveTest(id){
  if(cloud)return rpc("studio_teacher_archive",{p_test_id:id},true);
  if(id===DEMO.id)throw Error("The built-in preview test cannot be archived.");
  storage.write("tests",storage.read("tests",[]).filter(t=>t.id!==id));
}
