import type { LeadData, PlanResult, QuizAnswers } from "../types";
const keys = { answers: "nort-resistance-plan-builder-v3-answers", lead: "nort-resistance-plan-builder-v3-lead", result: "nort-resistance-plan-builder-v3-result", completed: "nort-resistance-plan-builder-v3-completed" };
const legacyLeadBackup = "nort-workout-planner-leads-v1";
function remove(key: string) { try { localStorage.removeItem(key); } catch { /* Optional storage. */ } }
function readJson<T>(key: string): T | null { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : null; } catch { return null; } }
function write(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Session remains usable without browser storage. */ } }
function readAnswers(): Partial<QuizAnswers> | null {
  // Remove the old multi-person backup when an existing visitor returns.
  remove(legacyLeadBackup);
  const value = readJson<unknown>(keys.answers);
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const candidate = value as Partial<QuizAnswers>;
  // Keep the original four equipment codes valid for saved plans. New explicit
  // setups are additive; unknown equipment must be selected again in the quiz.
  if (candidate.equipment && !["bodyweight", "bands", "free_weights", "full_gym", "kettlebell", "park_bars"].includes(candidate.equipment)) {
    const { equipment: _invalidEquipment, ...rest } = candidate;
    return rest;
  }
  return candidate;
}
export const storage = {
  loadCapturePending: () => readJson<boolean>("nort-workout-capture-pending") === true,
  saveCapturePending: (pending: boolean) => write("nort-workout-capture-pending", pending),
  loadAnswers: readAnswers, saveAnswers: (answers: Partial<QuizAnswers>) => write(keys.answers, answers),
  loadLead: () => readJson<LeadData>(keys.lead), saveLead: (lead: LeadData) => write(keys.lead, lead),
  loadResult: () => readJson<PlanResult>(keys.result), saveResult: (result: PlanResult) => write(keys.result, result),
  loadCompleted: () => { const days = readJson<unknown>(keys.completed); return Array.isArray(days) ? days.filter((d): d is number => Number.isInteger(d) && d >= 1 && d <= 7) : []; },
  saveCompleted: (days: number[]) => write(keys.completed, days),
  clearAll: () => { for (const key of [...Object.values(keys), legacyLeadBackup]) remove(key); },
};
