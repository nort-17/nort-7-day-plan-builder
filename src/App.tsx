import { useEffect, useMemo, useState } from "react";
import { LeadCapture } from "./components/LeadCapture";
import { isCompleteAnswers, Quiz } from "./components/Quiz";
import { ResultsDashboard } from "./components/ResultsDashboard";
import { submitLead } from "./lib/lead";
import { trackEvent } from "./lib/analytics";
import { generatePlan } from "./lib/planLogic";
import { storage } from "./lib/storage";
import { getWorkbookPass } from "./lib/workbookPass";
import type { LeadData, PlanResult, QuizAnswers } from "./types";
type View="quiz"|"lead"|"results";
function validLead(lead:LeadData|null){return Boolean(lead?.firstName?.trim()&&lead?.lastName?.trim()&&lead?.email);}
export function App(){
 const initialAnswers=useMemo(()=>storage.loadAnswers()??{},[]);
 const initialLead=useMemo(()=>storage.loadLead(),[]);
 const workbookPass=useMemo(()=>getWorkbookPass(),[]);
 const initialResult=useMemo(()=>isCompleteAnswers(initialAnswers)?generatePlan(initialAnswers):null,[initialAnswers]);
 const [view,setView]=useState<View>(()=>initialResult?validLead(initialLead)?"results":"lead":"quiz");
 const [answers,setAnswers]=useState<Partial<QuizAnswers>>(initialAnswers);
 const [lead,setLead]=useState<LeadData|null>(initialLead);
 const [leadDraft,setLeadDraft]=useState<LeadData>({firstName:"",lastName:"",email:""});
 const [editingFrom,setEditingFrom]=useState<"lead"|"results"|null>(null);
 const [result,setResult]=useState<PlanResult|null>(initialResult);
 const [captureMessage,setCaptureMessage]=useState(()=>storage.loadCapturePending()?"Your email details were not confirmed. Your plan is available; retry saving your details below.":"");
 const [retrying,setRetrying]=useState(false);
 const [storageNotice,setStorageNotice]=useState(false);
 const completeAnswers=useMemo(()=>isCompleteAnswers(answers)?answers:null,[answers]);
 useEffect(()=>{if(Object.keys(answers).length)storage.saveAnswers(answers);},[answers]);
 useEffect(()=>{try{const key="nort-workout-storage-check";localStorage.setItem(key,"1");localStorage.removeItem(key);}catch{setStorageNotice(true);}},[]);
 useEffect(()=>{trackEvent("page_view",{view,access:workbookPass.active?"workbook":undefined});},[view,workbookPass]);
 useEffect(()=>{window.scrollTo(0,0);},[view]);
 function completeQuiz(finalAnswers:QuizAnswers){
  const generated=generatePlan(finalAnswers);setAnswers(finalAnswers);storage.saveAnswers(finalAnswers);setResult(generated);storage.saveResult(generated);trackEvent("quiz_completed",{planType:generated.planType});
  if(editingFrom==="results" && validLead(lead)){setEditingFrom(null);setView("results");}
  else if(editingFrom==="lead"){setEditingFrom(null);setView("lead");}
  else if(workbookPass.active){const data={firstName:"Your",lastName:"Plan",email:"workbook-pass@nort.local"};setLead(data);storage.saveLead(data);setView("results");}else setView("lead");
 }
 async function handleLeadSubmit(data:LeadData){
  if(!completeAnswers||!result)return;
  const response=await submitLead(data,completeAnswers,result);storage.saveCapturePending(!response.ok);setCaptureMessage(response.ok?"":response.message??"Your plan is ready. Retry saving your email details below.");setLead(data);storage.saveLead(data);setView("results");trackEvent(response.ok?"lead_capture_confirmed":"lead_capture_failed");
 }
 async function retryCapture(){
  if(!lead||!result||!completeAnswers||retrying)return;setRetrying(true);
  const response=await submitLead(lead,completeAnswers,result);storage.saveCapturePending(!response.ok);setCaptureMessage(response.ok?"":response.message??"Unable to confirm your email details. Your plan remains available.");setRetrying(false);
 }
 function reset(){storage.clearAll();storage.saveCapturePending(false);setAnswers({});setLead(null);setLeadDraft({firstName:"",lastName:"",email:""});setEditingFrom(null);setResult(null);setCaptureMessage("");setView("quiz");}
 function edit(from:"lead"|"results"){setEditingFrom(from);setView("quiz");}
 if(view==="lead")return <LeadCapture onSubmit={handleLeadSubmit} draft={leadDraft} onDraftChange={setLeadDraft} onEditAnswers={()=>edit("lead")}/>;
 if(view==="results"&&completeAnswers&&lead&&result)return <ResultsDashboard lead={lead} answers={completeAnswers} result={result} onEdit={()=>edit("results")} onReset={reset} captureMessage={captureMessage} onRetryCapture={retryCapture} retrying={retrying} storageNotice={storageNotice}/>;
 return <Quiz answers={answers} onChange={setAnswers} onComplete={completeQuiz} editing={editingFrom!==null}/>;
}
