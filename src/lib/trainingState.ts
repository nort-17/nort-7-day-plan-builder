export type CompletionMode = "full" | "short";
export type ExerciseLog = { load: string; reps: string; unit: "kg" | "lb" | "band/bodyweight"; exercise: string; updatedAt: string };
export type TrainingState = { week: number; completions: Record<string, CompletionMode>; logs: Record<string, ExerciseLog>; slots: Record<string, string> };
export const emptyTrainingState = (): TrainingState => ({ week: 1, completions: {}, logs: {}, slots: {} });
const stateKey = "nort-workout-training-v1";
export function loadTrainingState(): TrainingState {
  try {
    const value = JSON.parse(localStorage.getItem(stateKey) ?? "null");
    if (!value || !Number.isInteger(value.week) || value.week < 1) return emptyTrainingState();
    const entries = (input: unknown): [string, unknown][] => input && typeof input === "object" && !Array.isArray(input) ? Object.entries(input) : [];
    const completions = Object.fromEntries(entries(value.completions).filter(([, mode]) => mode === "full" || mode === "short")) as TrainingState["completions"];
    const logs = Object.fromEntries(entries(value.logs).filter(([, item]) => {
      if (!item || typeof item !== "object") return false;
      const log = item as Partial<ExerciseLog>;
      return typeof log.load === "string" && typeof log.reps === "string" && typeof log.exercise === "string" && typeof log.updatedAt === "string" && ["kg", "lb", "band/bodyweight"].includes(log.unit ?? "");
    })) as TrainingState["logs"];
    const slots = Object.fromEntries(entries(value.slots).filter(([, slot]) => typeof slot === "string" && !Number.isNaN(new Date(slot).getTime()))) as TrainingState["slots"];
    return { week: value.week, completions, logs, slots };
  } catch { return emptyTrainingState(); }
}
export function saveTrainingState(value: TrainingState) { try { localStorage.setItem(stateKey, JSON.stringify(value)); return true; } catch { return false; } }
export function stateDayKey(week: number, day: number) { return `${week}:${day}`; }
export function logKey(week: number, day: number, exercise: string) { return `${week}:${day}:${exercise}`; }
export function makeCalendarUrl(title: string, minutes: number, slot: string) {
  const start = new Date(slot);
  if (!slot || Number.isNaN(start.getTime())) return "";
  const end = new Date(start.getTime() + minutes * 60000);
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const params = new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${fmt(start)}/${fmt(end)}`, details: "Your NORT workout plan: https://go.nort.vip/workout-planner/" });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
