import type { FitnessLevel, Obstacle } from "../types";

export const fitnessCopy: Record<FitnessLevel, string> = {
  beginner:
    "You do not need an advanced split this week. You need clean reps, repeatable sessions, and proof that you can show up.",
  returning:
    "You have trained before. This week is about rebuilding rhythm without trying to make up for lost time.",
  active:
    "You already have a base. This plan gives your effort enough structure to turn into progress.",
  advanced:
    "You are ready for more volume, but the goal is still smart training, not random punishment.",
};

export const obstacleCopy: Record<Obstacle, string> = {
  busy:
    "Your plan includes short workouts and a fallback option so your schedule does not become the reason you stop.",
  motivation:
    "Motivation will come and go. Your plan is designed to make the first set easier to start.",
  confusion: "No more guessing. Follow the plan exactly for 7 days, then adjust next week.",
  all_or_nothing:
    "You do not need a perfect week. You need a repeatable one.",
};
