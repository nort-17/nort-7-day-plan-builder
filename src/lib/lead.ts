import { getAttributionFields } from "./analytics";
import { sessionLabel, reportNotice } from "./programPresentation";
import type { LeadData, PlanResult, QuizAnswers } from "../types";

export async function submitLead(
  data: LeadData,
  answers: QuizAnswers,
  result: PlanResult,
): Promise<{ ok: boolean; message?: string }> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch("/api/submit-lead", {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        toolName: "workout-planner",
        firstName: data.firstName,
        lastName: data.lastName.trim(),
        email: data.email,
        fields: {
          ...getAttributionFields(),
          last_name: data.lastName.trim(),
          surname: data.lastName.trim(),
          plan_type: result.planType,
          training_location: answers.trainingLocation,
          main_goal: answers.mainGoal,
          training_days: String(answers.trainingDays),
          session_time: String(result.schedule[0]?.duration ?? result.recommendedSessionTime),
          equipment: answers.equipment,
          workout_style: answers.workoutStyle,
          consistency_risk: answers.obstacle,
          // Everything the instant results email needs to be personal.
          plan_subtitle: reportNotice(result) || result.planSubtitle,
          step_target: result.stepTarget,
          consistency_rule: result.consistencyRule,
          nutrition_focus: result.nutritionFocus,
          day1_title: result.schedule[0] ? sessionLabel(result.schedule[0]) : "",
          day1_exercises: (result.schedule[0]?.exercises ?? [])
            .map((exercise) => exercise.name)
            .join(" | "),
        },
      }),
    });
    const body = await response.json().catch(() => null) as { ok?: boolean; captured?: boolean } | null;
    if (response.ok && body?.ok === true && body.captured === true) return { ok: true };
    return { ok: false, message: "We could not confirm your email details were saved. Your plan is ready below. Please retry saving your details." };
  } catch {
    return { ok: false, message: "The email service did not respond. Your plan is ready below. Please retry saving your details." };
  } finally {
    window.clearTimeout(timeout);
  }
}
