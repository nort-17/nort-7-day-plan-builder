import type { Exercise, PlanResult, QuizAnswers } from "../types";
import { getExerciseGuide } from "./exerciseGuides";

// Shared report content keeps the downloadable program aligned with the page.
export const programCopy = {
  weekTitle: "Your week at a glance",
  weekNote: "Move these days to fit your schedule. With four sessions, Day 2 is light technique practice; keep recovery between harder sessions.",
  workoutsTitle: "Your workout program",
  workoutsNote: "Follow the exercises in order. Approximate times include warm-up, setup and rest; take longer when needed. Your time budget is a limit, not a target to fill.",
  cuesTitle: "Exercise cues",
  guidanceTitle: "Keep it simple next week",
  instructions: [
    { title: "Warm up", text: "3-5 minutes, then an easy practice set." },
    { title: "Choose your resistance", text: "Harder days: leave 1-2 good reps. Light practice: leave 3-4." },
    { title: "Rest", text: "Use the rest times below. Take longer if needed." },
  ],
  caution: "Use comfortable movements. Stop if pain increases; seek advice for persistent pain.",
  footer: "General fitness education. Stop for pain, dizziness or unusual symptoms.",
  coachingTitle: "Want a plan built around your life?",
  coachingBody: "Get training, food and weekly adjustments with personal NORT coaching.",
};
export function isResistanceDay(day: PlanResult["schedule"][number]) { return day.title.startsWith("Full Body"); }
export function sessionLabel(day: PlanResult["schedule"][number]) {
  const letter=day.title.split(" ").slice(-1)[0];
  return day.limitedCoverage ? `Adapted session ${letter}` : day.lightPractice ? `Light practice ${letter}` : day.title;
}
export function reportNotice(result: PlanResult) {
  const notes=[...new Set(result.schedule.filter(isResistanceDay).flatMap(d=>d.coverageNote?[d.coverageNote]:[]))];
  return notes.join(" ");
}
export function bodyweightPullNotice(answers: QuizAnswers) {
  return answers.equipment === "bodyweight"
    ? "Bodyweight-only plans have limited upper-body pulling resistance. If available and comfortable, a long resistance band or secure low bar can provide a more challenging pull. Choose that equipment to update your plan."
    : "";
}
export function weekLabel(day: PlanResult["schedule"][number]) { return isResistanceDay(day) ? sessionLabel(day) : day.day === 7 ? "Walk + review" : "Walk + recovery"; }
export function weekDetail(day: PlanResult["schedule"][number]) { return isResistanceDay(day) ? "Resistance training" : day.day === 7 ? "10-min walk + 5-min review" : "15-min walk + 5-min easy movement or rest"; }
export function exerciseSummary(exercise: Exercise) { return getExerciseGuide(exercise.name)?.movement ?? "Use a controlled, comfortable range."; }
export function exerciseCues(exercise: Exercise) { return getExerciseGuide(exercise.name)?.cues ?? []; }
export function reportAlternatives(_answers:QuizAnswers,result:PlanResult) {
  const alternatives: {insteadOf:string; reason:string; exercise:Exercise; days:number[]}[] = [];
  for (const day of result.schedule.filter(isResistanceDay)) for (const original of day.exercises) {
    const s = result.exerciseSwaps.find(swap=>swap.insteadOf===original.name && Boolean(getExerciseGuide(swap.useThis)));
    if (!s) continue;
    const unilateral=/one-arm|kettlebell floor press|split squat|lunge|step-up|single-leg|dead bug|bird dog/i.test(s.useThis);
    const reps=/side plank/i.test(s.useThis)?"15-20 sec per side":/plank/i.test(s.useThis)?"15-20 sec":unilateral?"6 per side":/shoulder-blade/i.test(s.useThis)?"10 slow reps":"8-12";
    const sets=original.sets??1, rest=original.rest??"As needed";
    const existing=alternatives.find(a=>a.insteadOf===s.insteadOf && a.exercise.name===s.useThis && a.exercise.sets===sets && a.exercise.rest===rest);
    if (existing) existing.days.push(day.day);
    else alternatives.push({insteadOf:s.insteadOf,reason:s.reason,days:[day.day],exercise:{name:s.useThis,sets,reps,rest,notes:"Replace the original exercise; do not add this on top. Start light. The session time estimate may change; if needed, do fewer sets or stop at your time budget."}});
  }
  return alternatives;
}
export function programGuidance(answers: QuizAnswers, result: PlanResult) {
  return [
    { title: "Your priority", text: `${{recomp:"Build a repeatable strength routine alongside your fat-loss habits.",fat_loss:"Keep resistance training consistent while managing food intake and comfortable daily movement.",muscle:"Focus on controlled repetitions and gradual resistance increases while keeping nutrition consistent.",consistency:"Start with the smaller dose shown here and repeat it before adding work."}[answers.mainGoal]} Repeat these ${answers.trainingDays} sessions, including any light practice. Adapted sessions cover fewer movement patterns.` },
    { title: "Progress when ready", text: "On harder days, when every set reaches the top of the rep range with 1-2 good reps left, use the smallest resistance increase. With no added load, add one rep per set. For holds, add 5 seconds while keeping form steady." },
    { title: "Make this week work", text: `${{busy:"Choose a reliable slot before the week starts. Finish within your available time; you do not need to fill every minute.",motivation:"Begin with the warm-up and first exercise, then continue only while you can keep the planned form.",confusion:"Follow the table in order. Use the illustrated alternatives if a movement or equipment setup does not work for you.",all_or_nothing:"A missed session does not restart the week. Move it to the next available day; do not double up."}[answers.obstacle]} Keep recovery between harder sessions.` },
    { title: "Support fat loss", text: `${result.stepTarget} Include protein at your main meals and keep food intake within your calorie budget.` },
  ];
}
