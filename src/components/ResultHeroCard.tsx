import { useState } from "react";
import { Download, RefreshCcw } from "lucide-react";
import type { LeadData, PlanResult, QuizAnswers } from "../types";
import { downloadPlanPdf } from "../lib/pdf";
import { trackEvent } from "../lib/analytics";
import { labelsForAnswers } from "./Quiz";

export function ResultHeroCard({lead,answers,result,onEdit,onReset}: {lead:LeadData;answers:QuizAnswers;result:PlanResult;onEdit:()=>void;onReset:()=>void}) {
  const labels = labelsForAnswers(answers);
  const [preparing,setPreparing]=useState(false);
  const [downloadError,setDownloadError]=useState("");
  async function download(){if(preparing)return;setPreparing(true);setDownloadError("");try{await downloadPlanPdf(lead,answers,result);trackEvent("pdf_download_clicked");}catch{setDownloadError("Your PDF could not be prepared. Check your connection, then select Download workout PDF to retry.");}finally{setPreparing(false);}}

  return <section className="program-hero" aria-labelledby="program-title">
    <div className="hero-copy">
      <p className="eyebrow">Your personalised training program</p>
      <h1 id="program-title">{lead.firstName}, your training week is ready.</h1>
      <p>A simple program built around your time and equipment.</p>
      <div className="hero-actions no-print">
        <button className="btn-primary" onClick={download} disabled={preparing} aria-busy={preparing}><Download size={18}/>{preparing?"Preparing your PDF...":"Download workout PDF"}</button>
        <button className="plan-reset" onClick={onEdit}><RefreshCcw size={16}/>Change answers</button>
        <button className="plan-reset" onClick={onReset}>Start over</button>
      </div>
      {downloadError && <p role="alert">{downloadError}</p>}
      <p className="hero-download-note no-print">Save it, screenshot it, or print the workout sheets.</p>
    </div>
    <aside className="program-summary" aria-label="Your program summary">
      <p className="summary-label">Your plan at a glance</p>
      <div className="summary-metrics">
        <div><strong>{answers.trainingDays}</strong><span>sessions / week</span></div>
        <div><strong>{result.recommendedSessionTime}<small> min</small></strong><span>time budget / session</span></div>
      </div>
      <p className="summary-equipment">{labels.equipment}</p>
    </aside>
  </section>;
}

