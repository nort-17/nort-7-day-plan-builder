import type { QuizAnswers } from "../types";

export function getPersonalizationReasons(answers: QuizAnswers) {
  const reasons: string[] = [];

  if (answers.limitations.includes("knee")) {
    reasons.push("Because you flagged knee discomfort or no jumping, your plan keeps resistance work low-impact.");
  }

  if (answers.fitnessLevel === "beginner") {
    reasons.push("Because you are building your base, the plan starts with the main movement patterns.");
  }

  if (answers.obstacle === "busy" || answers.sessionTime === 20 || answers.trainingDays <= 2) {
    reasons.push("Because time is tight, your plan uses the minimum effective dose and a 5-minute fallback.");
  }

  if (answers.workoutStyle === "strength") {
    reasons.push("Because you chose strength, the plan uses cleaner reps, longer rests, and less random conditioning.");
  }

  if (answers.workoutStyle === "hypertrophy" || answers.mainGoal === "muscle" || answers.mainGoal === "recomp") {
    reasons.push("Because you want muscle while losing fat, the plan prioritises resistance training before conditioning.");
  }

  if (answers.workoutStyle === "circuits") {
    reasons.push("Because you prefer a faster pace, the plan includes conditioning without turning every day into a max-effort session.");
  }

  if (answers.trainingLocation === "gym") {
    reasons.push("Because you train at a gym, your plan uses machines, dumbbells, cables, or barbells where useful.");
  }

  if (answers.trainingLocation === "calisthenics_park") {
    reasons.push("Because you train at a park, your plan uses bodyweight push, pull, squat, and core progressions.");
  }

  if (answers.trainingLocation === "home" || answers.trainingLocation === "hotel") {
    reasons.push("Because your setup changes, the exercises adapt to the equipment and space you can actually use.");
  }

  if (answers.obstacle === "motivation" || answers.obstacle === "all_or_nothing") {
    reasons.push("Because consistency is the real bottleneck, missing one day does not restart the plan.");
  }

  return reasons.slice(0, 3);
}
