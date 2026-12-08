import { useEffect, useState } from "react";
import { CheckCircle2, Play } from "lucide-react";
import type { Exercise, ExerciseSwap, Workout, WorkoutDay } from "../types";
import { trackEvent } from "../lib/analytics";
import { stateDayKey, logKey, makeCalendarUrl, type TrainingState, type ExerciseLog, type CompletionMode } from "../lib/trainingState";
import { ExerciseGuide } from "./ExerciseGuide";
type Props = { schedule: WorkoutDay[]; selectedDay: number; training: TrainingState; fallback: Workout; swaps?: ExerciseSwap[]; onSelect: (day: number) => void; onComplete: (day: number, mode: CompletionMode) => void; onLog: (day: number, exercise: string, patch: Partial<ExerciseLog>) => void; onSlot: (day: number, slot: string) => void };
export function PlanSchedule({schedule,selectedDay,training,fallback,swaps=[],onSelect,onComplete,onLog,onSlot}: Props) {
  const selected = schedule.find(day => day.day === selectedDay) ?? schedule[0];
  const resistance = selected.title.startsWith("Full Body");
  const [short, setShort] = useState(false);
  const [started, setStarted] = useState(false);
  const [swapSelections, setSwapSelections] = useState<Record<string,string>>({});
  const [slotError, setSlotError] = useState("");
  useEffect(() => { setShort(false); setStarted(false); setSlotError(""); }, [training.week, selected.day]);
  const key = stateDayKey(training.week, selected.day);
  const mode = short && resistance ? "short" : "full";
  const done = training.completions[key];
  const exercises = mode === "short" ? fallback.exercises : selected.exercises;
  const minutes = mode === "short" ? 5 : selected.duration;
  const slot = training.slots[key] ?? "";
  const calendar = makeCalendarUrl(`NORT ${selected.title}${mode === "short" ? " (5-minute version)" : ""}`, minutes, slot);
  const trainingDays = schedule.filter(day=>day.title.startsWith("Full Body"));
  const fullCount = trainingDays.filter(day=>training.completions[stateDayKey(training.week,day.day)] === "full").length;
  const shortCount = trainingDays.filter(day=>training.completions[stateDayKey(training.week,day.day)] === "short").length;
  function select(day: number) { setShort(false); setStarted(false); setSlotError(""); onSelect(day); }
  function setSlot(value: string) {
    const proposed = new Date(value);
    if (value && (Number.isNaN(proposed.getTime()) || proposed.getTime() < Date.now())) { setSlotError("Choose a future time in your local timezone."); return; }
    if (resistance && value && trainingDays.some(day => day.day !== selected.day && training.slots[stateDayKey(training.week,day.day)]?.slice(0,10) === value.slice(0,10))) { setSlotError("Another resistance session is on that date. Choose a separate day rather than doubling up."); return; }
    setSlotError(""); onSlot(selected.day,value); trackEvent("session_time_chosen", {day:selected.day,week:training.week});
  }
  return <section id="plan" className="rounded-xl border border-lime/25 bg-surface p-4 sm:p-6">
    <p className="eyebrow">Your next action / Day {selected.day}</p>
    <div className="mt-2 flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-extrabold sm:text-3xl">{mode === "short" ? "Your 5-minute workout" : selected.title}</h1><span className="rounded-full bg-lime/10 px-3 py-1 text-sm font-bold text-lime">{minutes} min{mode === "short" ? " timer" : " estimate"}</span></div>
    <div className="mt-3 flex flex-wrap gap-2"><button className="btn-primary" onClick={()=>{setStarted(true); trackEvent("session_start_clicked",{day:selected.day,week:training.week,mode}); document.getElementById("first-exercise")?.scrollIntoView({block:"start",behavior:"smooth"});}}><Play size={16}/>{started ? "Workout started" : resistance ? "Start workout" : "Start today"}</button>{resistance ? <button className="btn-secondary" aria-pressed={short} onClick={()=>{setShort(!short); setStarted(false); trackEvent("fallback_toggled",{enabled:!short});}}>{short ? "Show full workout" : "Only have 5 minutes?"}</button> : null}</div>
    <p className="mt-3 text-sm leading-6 text-muted">{mode === "short" ? fallback.description : resistance ? "Start with 3-5 minutes of gentle movement and an easy practice set. Finish each set with another 1-2 good reps possible. Rest as needed." : selected.description}</p>
    {resistance && selected.description.includes("General adjustments") ? <p className="mt-2 text-xs text-muted">General adjustments cannot assess an injury. Use comfortable movements; stop if pain increases and ask a qualified clinician for persistent pain.</p> : null}
    <div id="first-exercise" className="mt-4 scroll-mt-4 space-y-3">
      {exercises.map((original,index)=>{
        const swapKey = `${key}:${mode}:${original.name}`;
        const name = swapSelections[swapKey] ?? original.name;
        const exercise = name === original.name ? original : {...original,name,notes:swaps.find(s=>s.insteadOf===original.name && s.useThis===name)?.reason};
        const entryKey = logKey(training.week,selected.day,`${mode}:${name}`);
        const log = training.logs[entryKey];
        const previous = Object.values(training.logs).filter(item=>item.exercise === `${mode}:${name}` && item !== log).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt))[0];
        const options = swaps.filter(s=>s.insteadOf===original.name);
        return <article key={swapKey} className="rounded-lg border border-border bg-void p-4"><div className="flex flex-wrap items-start justify-between gap-2"><h2 className="text-lg font-extrabold">{index+1}. {name}</h2><p className="font-bold text-lime">{[exercise.sets ? `${exercise.sets} sets` : "",exercise.reps,exercise.time].filter(Boolean).join(" | ")}</p></div>{exercise.rest ? <p className="mt-1 text-sm text-muted">Rest {exercise.rest} between sets.</p> : null}<ExerciseGuide name={name}/>{exercise.notes ? <p className="mt-2 text-xs leading-5 text-muted">{exercise.notes}</p> : null}
        {options.length ? <label className="mt-3 block text-sm font-bold">Need a swap?<select className="input mt-1" value={name} onChange={e=>{setSwapSelections(current=>({...current,[swapKey]:e.target.value})); trackEvent("exercise_swapped",{day:selected.day});}}><option value={original.name}>{original.name}</option>{options.map(s=><option key={s.useThis} value={s.useThis}>{s.useThis}</option>)}</select></label> : null}
        {resistance ? <><div className="mt-3 grid grid-cols-2 gap-2"><label className="text-xs font-bold">Resistance<input className="input mt-1" placeholder="e.g. 12 or light band" value={log?.load ?? ""} maxLength={40} onChange={e=>onLog(selected.day,`${mode}:${name}`,{load:e.target.value})}/></label><label className="text-xs font-bold">Reps each set<input className="input mt-1" placeholder="e.g. 10, 10, 8" value={log?.reps ?? ""} maxLength={60} onChange={e=>onLog(selected.day,`${mode}:${name}`,{reps:e.target.value})}/></label></div><label className="mt-2 block text-xs font-bold">Unit<select className="input mt-1" value={log?.unit ?? "kg"} onChange={e=>onLog(selected.day,`${mode}:${name}`,{unit:e.target.value as ExerciseLog["unit"]})}><option>kg</option><option>lb</option><option>band/bodyweight</option></select></label>{previous ? <p className="mt-2 text-xs text-lime">Previous: {previous.load || "no load recorded"} {previous.unit}; reps {previous.reps || "not recorded"}</p> : null}</> : null}</article>;
      })}
    </div>
    <div className="mt-4 flex flex-wrap gap-3"><button className="btn-primary" onClick={()=>onComplete(selected.day,mode)}><CheckCircle2 size={16}/>{done===mode ? "Undo completion" : mode==="short" ? "Short session done" : resistance ? "Full workout done" : "Day done"}</button>{done ? <p role="status" className="self-center text-sm font-bold text-lime">Recorded: {done==="short" ? "5-minute session" : "full session"}</p> : null}</div>
    <div className="mt-5 border-t border-border pt-4"><h2 className="font-extrabold">Choose or move this session</h2><p className="mt-1 text-xs leading-5 text-muted">Pick the time you can actually use, in your local timezone. Keep recovery between hard sessions. Saving here does not create a reminder.</p><label className="mt-3 block text-sm font-bold">Day {selected.day} date and time<input type="datetime-local" className="input mt-1" value={slot} onChange={e=>setSlot(e.target.value)}/></label>{slotError ? <p role="alert" className="mt-2 text-sm text-red">{slotError}</p> : null}{calendar ? <a className="btn-secondary mt-3" target="_blank" rel="noopener noreferrer" href={calendar} onClick={()=>trackEvent("calendar_link_opened",{day:selected.day,week:training.week})}>Open in Google Calendar</a> : null}</div>
    <div className="mt-5 border-t border-border pt-4"><h2 className="text-lg font-extrabold">Your week</h2><p className="mt-1 text-sm text-muted">{fullCount}/{trainingDays.length} full resistance sessions; {shortCount} short session{shortCount===1 ? "" : "s"}.</p><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-7">{schedule.map(day=><button key={day.day} className={`rounded-lg border p-3 text-left ${day.day===selected.day ? "border-lime bg-lime/10" : "border-border bg-void"}`} onClick={()=>select(day.day)}><p className="text-xs font-bold text-lime">Day {day.day} {training.completions[stateDayKey(training.week,day.day)] ? "✓" : ""}</p><p className="mt-1 text-sm font-bold">{day.title}</p><p className="mt-1 text-xs text-muted">{day.duration} min</p>{training.slots[stateDayKey(training.week,day.day)] ? <p className="mt-1 text-xs">{new Date(training.slots[stateDayKey(training.week,day.day)]).toLocaleString(undefined,{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}</p> : null}</button>)}</div></div>
  </section>;
}
