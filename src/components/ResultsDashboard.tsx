import { Fragment } from "react";
import { ArrowUpRight, CalendarDays, Dumbbell, Repeat2 } from "lucide-react";
import type { Exercise, LeadData, PlanResult, QuizAnswers } from "../types";
import { getExerciseIllustration } from "../lib/exerciseIllustrations";
import { BrandMark } from "./BrandMark";
import { ResultHeroCard } from "./ResultHeroCard";
import { buildApplyUrl, trackEvent } from "../lib/analytics";
import { bodyweightPullNotice, exerciseCues, exerciseSummary, isResistanceDay, programCopy, programGuidance, weekDetail, weekLabel, sessionLabel, reportAlternatives, reportNotice } from "../lib/programPresentation";

type Props = {lead:LeadData;answers:QuizAnswers;result:PlanResult;onReset:()=>void;onEdit:()=>void;captureMessage:string;onRetryCapture:()=>void;retrying:boolean;storageNotice:boolean};

function WorkoutTable({exercises,title}:{exercises:Exercise[];title:string}) {
  return <table className="program-table" aria-label={title}><thead><tr><th scope="col">Exercise</th><th scope="col">Sets</th><th scope="col">Reps / time</th><th scope="col">Rest</th></tr></thead><tbody>{exercises.map(e=>{
    const illustration=getExerciseIllustration(e.name);
    const cues = <>{exerciseCues(e).map(cue=><p key={cue}>{cue}</p>)}{e.notes?<p className="exercise-specific-note">{e.notes}</p>:null}</>;
    return <Fragment key={e.name}><tr className="exercise-main-row"><th scope="row"><div className="exercise-identity"><div className="exercise-text">{e.name}<span className="exercise-summary">{exerciseSummary(e)}</span></div>{illustration?<figure className="exercise-visual"><img className="exercise-illustration" src={illustration.src} alt={illustration.alt} width={illustration.width} height={illustration.height} data-exercise-art={illustration.id}/>{illustration.viewLabel?<figcaption>{illustration.viewLabel}</figcaption>:null}</figure>:null}</div></th><td>{e.sets??"-"}</td><td>{e.reps??e.time}</td><td>{e.rest??"As needed"}</td></tr><tr className="exercise-cue-row"><td colSpan={4}><details className="exercise-cue"><summary aria-label={"How to do " + e.name}>How to do it</summary><div className="exercise-cue-content">{cues}</div></details><div className="exercise-print-cues">{cues}</div></td></tr></Fragment>;
  })}</tbody></table>;
}

export function ResultsDashboard(p:Props) {
  const workouts = p.result.schedule.filter(isResistanceDay);
  const alternatives = reportAlternatives(p.answers,p.result);
  const notice = reportNotice(p.result);
  const pullNotice = bodyweightPullNotice(p.answers);
  const guidance = programGuidance(p.answers,p.result);
  return <main className="plan-page"><div className="program-shell">
    <header className="plan-brand"><BrandMark/><span className="eyebrow">Free 7-day program</span></header>
    <ResultHeroCard lead={p.lead} answers={p.answers} result={p.result} onReset={p.onReset} onEdit={p.onEdit}/>
    {p.captureMessage?<div className="capture-notice no-print" role="status"><p>{p.captureMessage}</p><button className="btn-secondary mt-3" disabled={p.retrying} onClick={p.onRetryCapture}>{p.retrying?"Retrying...":"Retry email details"}</button><p className="mt-2 text-xs text-muted">Your plan and PDF are available.</p></div>:null}

    <section id="plan" className="week-panel" aria-labelledby="week-heading">
      <div className="report-heading"><CalendarDays aria-hidden="true"/><div><p className="eyebrow">Your schedule</p><h2 id="week-heading">{programCopy.weekTitle}</h2></div></div>
      <p className="report-subtitle">{programCopy.weekNote}</p>
      <table className="week-table" aria-label="Seven-day schedule"><thead><tr><th scope="col">Day</th><th scope="col">Plan</th><th scope="col">Est. time</th></tr></thead><tbody>{p.result.schedule.map(day=><tr key={day.day} className={isResistanceDay(day)?"training-row":"recovery-row"}><th scope="row"><span className="day-label">Day {day.day}</span></th><td>{isResistanceDay(day)?<a href={"#workout-"+day.day}>{weekLabel(day)}<ArrowUpRight size={14} aria-hidden="true"/></a>:weekLabel(day)}{!isResistanceDay(day)?<span className="week-detail">{weekDetail(day)}</span>:null}</td><td>{isResistanceDay(day)?"~":""}{day.duration} min</td></tr>)}</tbody></table>
    </section>

    <section className="workouts-section" aria-labelledby="workouts-heading">
      <div className="report-heading"><Dumbbell aria-hidden="true"/><div><p className="eyebrow">Train from these sheets</p><h2 id="workouts-heading">{programCopy.workoutsTitle}</h2></div></div>
      <p className="report-subtitle">{programCopy.workoutsNote}</p>
      <div className="instruction-strip">{programCopy.instructions.map(i=><div key={i.title}><h3>{i.title}</h3><p>{i.text}</p></div>)}</div>
      {notice?<p className="coverage-notice" role="note">{notice}</p>:null}
      {pullNotice?<p className="coverage-notice" role="note">{pullNotice}</p>:null}
      {p.answers.limitations.some(v=>v!=="none")?<p className="program-note">{programCopy.caution}</p>:null}
      <div className="workout-stack">{workouts.map(day=><article id={"workout-"+day.day} key={day.day} className="workout-card"><div className="workout-heading"><div><span className="day-badge">Day {day.day}</span><h3>{sessionLabel(day)}</h3></div><span className="workout-time">~{day.duration} min</span></div>{day.lightPractice?<p className="practice-note">Light practice: use easy resistance and finish each set with 3-4 good reps left.</p>:null}<WorkoutTable title={"Day "+day.day+": "+sessionLabel(day)} exercises={day.exercises}/></article>)}</div>
      {alternatives.length?<section className="alternatives-section" aria-labelledby="alternatives-heading"><div className="report-heading"><Repeat2 aria-hidden="true"/><div><p className="eyebrow">Use when needed</p><h2 id="alternatives-heading">Exercise alternatives</h2></div></div><p className="report-subtitle">Replace the named exercise only on the indicated day. Use the sets, reps and rest shown for its alternative.</p><div className="workout-stack">{alternatives.map(a=><article className="workout-card alternative-card" key={a.insteadOf+":"+a.days.join(",")}><div className="alternative-heading"><h3>Instead of {a.insteadOf} · {a.days.length === 1 ? "Day" : "Days"} {a.days.join(", ")}</h3><p>{a.reason}</p></div><WorkoutTable title={"Alternative to "+a.insteadOf} exercises={[a.exercise]}/></article>)}</div></section>:null}

    </section>

    <section className="guidance-section" aria-labelledby="guidance-heading"><div className="report-heading"><Repeat2 aria-hidden="true"/><div><p className="eyebrow">Repeat, then progress</p><h2 id="guidance-heading">{programCopy.guidanceTitle}</h2></div></div><div className="guidance-grid">{guidance.map(g=><article key={g.title}><h3>{g.title}</h3><p>{g.text}</p></article>)}</div></section>

    <section className="program-coaching no-print"><p className="eyebrow">Your next step</p><h2>{programCopy.coachingTitle}</h2><p>{programCopy.coachingBody}</p><a href={buildApplyUrl("workout-planner")} onClick={()=>trackEvent("coaching_cta_clicked",{obstacle:p.answers.obstacle})}>Apply for NORT coaching<ArrowUpRight size={18}/></a></section>
    <footer className="plan-footer"><p>{programCopy.footer}</p>{p.storageNotice?<p className="mt-2 no-print">Browser storage is unavailable. Download your PDF to keep the plan.</p>:null}<p className="mt-2">Copyright 2026 NORT. All rights reserved.</p></footer>
  </div></main>;
}

