export type FitnessLevel = "beginner" | "returning" | "active" | "advanced";
export type MainGoal = "recomp" | "fat_loss" | "muscle" | "consistency";
export type TrainingLocation = "gym" | "home" | "calisthenics_park" | "hotel";
export type Equipment = "bodyweight" | "bands" | "free_weights" | "full_gym" | "kettlebell" | "park_bars";
export type WorkoutStyle = "hypertrophy" | "strength" | "low_impact" | "circuits";
export type Limitation = "knee" | "back" | "shoulder" | "none";
export type Obstacle = "busy" | "motivation" | "confusion" | "all_or_nothing";

export type QuizAnswers = {
  fitnessLevel: FitnessLevel;
  trainingLocation: TrainingLocation;
  mainGoal: MainGoal;
  sessionTime: 20 | 30 | 45 | 60;
  trainingDays: 1 | 2 | 3 | 4;
  equipment: Equipment;
  workoutStyle: WorkoutStyle;
  limitations: Limitation[];
  obstacle: Obstacle;
};

export type LeadData = {
  firstName: string;
  lastName: string;
  email: string;
};

export type Exercise = {
  name: string;
  sets?: number;
  reps?: string;
  time?: string;
  rest?: string;
  notes?: string;
  easierOption?: string;
  harderOption?: string;
};

export type Workout = {
  title: string;
  description: string;
  duration: number;
  exercises: Exercise[];
};

export type WorkoutDay = {
  day: number;
  title: string;
  focus: string;
  duration: number;
  description: string;
  exercises: Exercise[];
  finisher?: Exercise[];
  checklist: string[];
  limitedCoverage?: boolean;
  coverageNote?: string;
  lightPractice?: boolean;
};

export type ExerciseSwap = {
  insteadOf: string;
  useThis: string;
  reason: string;
};

export type PlanResult = {
  planType: string;
  planSubtitle: string;
  planDescription: string;
  intensity: "low" | "medium" | "high";
  recommendedSessionTime: number;
  weeklyGoal: string;
  stepTarget: string;
  consistencyRule: string;
  recoveryAdvice: string;
  nutritionFocus: string;
  schedule: WorkoutDay[];
  badDayWorkout: Workout;
  exerciseSwaps: ExerciseSwap[];
  nextStepRecommendation: string;
};
