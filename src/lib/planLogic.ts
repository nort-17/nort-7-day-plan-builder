import type { PlanResult, QuizAnswers } from "../types";
import { fitnessCopy } from "./copyLogic";
import { buildSchedule, getBadDayWorkout, getExerciseSwaps } from "./workoutData";

function hasNoMajorLimitations(answers: QuizAnswers) {
  return answers.limitations.every(value => value === "none");
}

function isLowImpact(answers: QuizAnswers) {
  return (
    answers.limitations.includes("knee") ||
    answers.workoutStyle === "low_impact"
  );
}

function isGymSetup(answers: QuizAnswers) {
  return answers.equipment === "full_gym";
}

function isBodyweightSetup(answers: QuizAnswers) {
  return answers.equipment === "bodyweight";
}

function getRecommendedSessionTime(answers: QuizAnswers) {
  let recommended = answers.sessionTime;

  if (answers.fitnessLevel === "beginner") recommended = Math.min(recommended, 45) as 20 | 30 | 45;
  if (answers.trainingDays === 1 && recommended === 60) recommended = 45;

  return recommended;
}

function getPlanBase(
  answers: QuizAnswers,
): Pick<PlanResult, "planType" | "planSubtitle" | "planDescription" | "intensity"> {
  if (isLowImpact(answers)) {
    return {
      planType: "Low-Impact Strength Plan",
      planSubtitle: "Controlled resistance practice with lower impact.",
      planDescription:
        "This plan reduces impact and adjusts movements for your selected discomfort. These broad adjustments cannot assess an injury or guarantee a comfortable exercise.",
      intensity: "low",
    };
  }

  if (answers.fitnessLevel === "beginner") {
    return {
      planType: "Beginner Muscle Foundation Plan",
      planSubtitle: "Simple resistance training without random punishment.",
      planDescription:
        "This plan teaches the main movement patterns, gives you enough work to build momentum, and keeps the week simple enough to finish.",
      intensity: "low",
    };
  }

  if (answers.sessionTime === 20 || answers.obstacle === "busy" || answers.trainingDays <= 2) {
    return {
      planType: "Busy Resistance Plan",
      planSubtitle: "A manageable resistance dose for a busy training week.",
      planDescription:
        "This plan is built for a packed schedule. The selected exercises and set count fit your available time without adding another workout to manage.",
      intensity: "medium",
    };
  }

  if (
    answers.fitnessLevel === "advanced" &&
    answers.trainingDays >= 4 &&
    answers.sessionTime >= 30 &&
    hasNoMajorLimitations(answers)
  ) {
    return {
      planType: "Advanced Recomp Plan",
      planSubtitle: "Higher-volume resistance training for muscle retention and fat loss.",
      planDescription:
        "This plan gives you harder resistance sessions, enough weekly volume, and conditioning that supports fat loss without turning every day into punishment.",
      intensity: "high",
    };
  }

  if (isGymSetup(answers)) {
    return {
      planType: "Gym Recomp Plan",
      planSubtitle: "Machines, dumbbells, cables, and barbells used properly.",
      planDescription:
        "This plan uses gym equipment to train the main movement patterns, build or keep muscle, and support fat loss with a clear weekly structure.",
      intensity: "medium",
    };
  }

  if (answers.trainingLocation === "home" && ["free_weights", "bands", "kettlebell"].includes(answers.equipment)) {
    return {
      planType: "Home Resistance Plan",
      planSubtitle: "A proper muscle-building week with the equipment you have.",
      planDescription:
        "This plan turns your home setup into a structured resistance program using controlled reps, enough volume, and simple progression.",
      intensity: "medium",
    };
  }

  if (isBodyweightSetup(answers)) {
    return {
      planType: "Bodyweight Strength Plan",
      planSubtitle: "Calisthenics-style resistance training for muscle and control.",
      planDescription:
        "This plan uses push, pull, squat, hinge, and core work so bodyweight training still feels like a real strength week.",
      intensity: answers.fitnessLevel === "advanced" ? "high" : "medium",
    };
  }

  if (answers.workoutStyle === "strength") {
    return {
      planType: "Strength Bias Plan",
      planSubtitle: "Lower reps, cleaner technique, and enough rest to progress.",
      planDescription:
        "This plan keeps the focus on strength while still using steps, protein, and recovery to support fat loss.",
      intensity: "medium",
    };
  }

  if (
    answers.mainGoal === "consistency" ||
    answers.obstacle === "all_or_nothing" ||
    answers.obstacle === "motivation"
  ) {
    return {
      planType: "Consistency Rebuild Plan",
      planSubtitle: "A resistance plan you can finish without starting over.",
      planDescription:
        "This plan is built around repeatability first. You still train muscle, but the win is finishing the week and proving the system can fit your life.",
      intensity: "low",
    };
  }

  return {
    planType: "Resistance Recomp Plan",
    planSubtitle: "Start a repeatable strength routine for the next 7 days.",
    planDescription:
      "This plan combines resistance training, steps, protein and recovery in a repeatable week.",
    intensity: "medium",
  };
}

function getStepTarget(answers: QuizAnswers) {
  if (answers.limitations.includes("knee")) {
    return "Use comfortable walking only. Your target is consistency, not pain.";
  }

  const targets = {
    beginner: "Start from your current daily step average and add a comfortable 10-minute walk when practical.",
    returning: "Start from your current daily step average and add a comfortable 10-minute walk when practical.",
    active: "Start from your current daily step average and add a comfortable 10-minute walk when practical.",
    advanced: "Start from your current daily step average and add a comfortable 10-minute walk when practical.",
  };

  return targets[answers.fitnessLevel];
}

function getConsistencyRule(answers: QuizAnswers) {
  const rules = {
    busy: "Choose your training time in advance. Work through the exercises in order and stop at your time limit; resume the next planned session if you miss a day.",
    motivation:
      "Your rule: do not wait to feel motivated. Start with the first exercise only, then decide if you want to continue.",
    confusion:
      "Your rule: follow the sequence for 7 days, use comfortable exercise options, and adjust or stop when needed.",
    all_or_nothing:
      "Your rule: missing one day does not restart the plan. Continue with the next planned day.",
  };

  return rules[answers.obstacle];
}

function getNutritionFocus(answers: QuizAnswers) {
  const focus = {
    recomp:
      "Hit protein at each meal and keep portions consistent. Resistance training builds or keeps muscle, but fat loss still needs a calorie deficit across the week.",
    fat_loss:
      "Use resistance training to support muscle retention. Fat loss also needs your food intake and activity to create a calorie deficit across the week. Include protein at your main meals.",
    muscle:
      "Prioritise protein and regular meals so you have enough fuel to train hard and recover. Aim for roughly 2g of protein per kg of bodyweight if that fits your diet.",
    consistency:
      "Do not overhaul the whole diet this week. Start with protein at 2 meals and one repeatable meal you can control.",
  };

  return focus[answers.mainGoal];
}

function getRecoveryAdvice(answers: QuizAnswers) {
  if (answers.limitations.some((limitation) => ["back", "knee", "shoulder"].includes(limitation))) {
    return "Use the pain-free exercise options and stop any movement that causes sharp pain. Hard training should not feel risky.";
  }

  if (answers.fitnessLevel === "beginner") {
    return "Keep 1-2 reps in reserve on every set. The goal is to train again this week, not win one workout and lose the next three.";
  }

  if (answers.fitnessLevel === "advanced" || answers.trainingDays >= 4) {
    return "Push the hard days, but protect sleep, walking, and mobility. Recovery is what lets volume turn into progress.";
  }

  return "Use the recovery days as part of the plan. Walking, mobility, and sleep help the resistance sessions work better.";
}

function goalLabel(goal: QuizAnswers["mainGoal"]) {
  return {
    recomp: "muscle and fat loss",
    fat_loss: "fat loss",
    muscle: "muscle-building",
    consistency: "consistency",
  }[goal];
}

export function generatePlan(answers: QuizAnswers): PlanResult {
  const base = getPlanBase(answers);
  const recommendedSessionTime = getRecommendedSessionTime(answers);
  const weeklyGoal = `Complete ${answers.trainingDays} resistance sessions, use comfortable walking on recovery days, and resume the next planned session after a missed day.`;
  const dynamicDescription = [
    base.planDescription,
    fitnessCopy[answers.fitnessLevel],
    getConsistencyRule(answers),
  ].join(" ");

  const resultShell = {
    ...base,
    planDescription: dynamicDescription,
    recommendedSessionTime,
    weeklyGoal,
    stepTarget: getStepTarget(answers),
    consistencyRule: getConsistencyRule(answers),
    recoveryAdvice: getRecoveryAdvice(answers),
    nutritionFocus: getNutritionFocus(answers),
    schedule: [],
    badDayWorkout: getBadDayWorkout(answers),
    exerciseSwaps: getExerciseSwaps(answers),
    nextStepRecommendation: `You have your 7-day ${goalLabel(answers.mainGoal)} starter plan. If you want the full system built around your body, schedule, nutrition, tracking, and accountability, apply for NORT coaching next.`,
  } satisfies PlanResult;

  return {
    ...resultShell,
    schedule: buildSchedule(resultShell, answers),
  };
}

