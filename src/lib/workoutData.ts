import type { Exercise, ExerciseSwap, PlanResult, QuizAnswers, Workout, WorkoutDay } from "../types";

type TrainingFocus = "fullA" | "fullB" | "fullC" | "fullD";
const trainingDaysByCount: Record<1 | 2 | 3 | 4, Record<number, TrainingFocus>> = {
  1: { 1: "fullA" }, 2: { 1: "fullA", 4: "fullB" },
  3: { 1: "fullA", 3: "fullB", 5: "fullC" },
  4: { 1: "fullA", 2: "fullB", 4: "fullC", 6: "fullD" },
};

function exercise(name: string, reps = "8-12", rest = "60 sec", notes?: string): Exercise {
  return { name, sets: 3, reps, rest, notes };
}

// Equipment is authoritative. Location never implies an unselected machine,
// dumbbell, pull-up bar, anchor or household load.
function library(answers: QuizAnswers): Record<TrainingFocus, Exercise[]> {
  const { equipment, fitnessLevel } = answers;
  const experienced = fitnessLevel === "active" || fitnessLevel === "advanced";
  const advanced = fitnessLevel === "advanced";
  const gym = equipment === "full_gym";
  const weights = equipment === "free_weights";
  const kettlebell = equipment === "kettlebell";
  const bands = equipment === "bands";
  const park = equipment === "park_bars";
  const squat = exercise(gym ? "Leg press" : weights ? "Goblet squat" : kettlebell ? "Kettlebell goblet squat" : bands ? "Band squat" : "Bodyweight squat");
  const pushA = exercise(gym ? experienced ? "Dumbbell bench press" : "Machine chest press" : weights ? "Dumbbell floor press" : kettlebell ? "Kettlebell floor press" : park ? experienced ? "Push-up" : "Bench incline push-up" : experienced ? "Push-up" : "Wall push-up", kettlebell ? "8 per side" : "8-12");
  const pushB = exercise(gym ? experienced ? "Dumbbell shoulder press" : "Machine chest press" : weights ? experienced ? "Dumbbell shoulder press" : "Dumbbell floor press" : kettlebell ? "Kettlebell floor press" : park && !experienced ? "Bench incline push-up" : experienced ? "Push-up" : "Wall push-up", kettlebell ? "8 per side" : "8-12");
  const pullA = exercise(gym ? "Seated cable row" : weights ? "One-arm dumbbell row" : kettlebell ? "One-arm kettlebell row" : bands ? "Seated band row" : park ? "Inverted row" : "Prone W raise", weights || kettlebell ? "8 per side" : "10-12", "60 sec",
    bands ? "Loop a long band around both feet, below your face. Inspect the band before use; no door anchor is needed." : park ? "Use a secure low bar. Bend your knees and keep your feet close for an easier angle; keep feet on the ground." : weights || kettlebell ? "Brace your free hand on your own thigh in a staggered stance. A bench is not needed." : equipment === "bodyweight" ? "Light upper-back practice, not a substitute for a loaded pull." : undefined);
  const pullB = exercise(gym ? "Lat pulldown" : park && advanced ? "Pull-up" : bands && experienced ? "Band bent-over row" : pullA.name, park && advanced ? "3-6" : pullA.reps, "75 sec", park && advanced ? "Use a secure high bar only if you can already do controlled repetitions. Otherwise use the inverted row option." : bands && experienced ? "Stand on the middle of a long band. Hinge with a neutral back; no fixed anchor is needed." : pullA.notes);
  const hinge = exercise(gym || weights ? "Dumbbell Romanian deadlift" : kettlebell ? "Kettlebell deadlift" : bands ? "Band Romanian deadlift" : experienced ? "Single-leg glute bridge" : "Glute bridge", experienced && !gym && !weights && !kettlebell && !bands ? "8 per side" : "10-12", "75 sec", bands ? "Stand on the band with both feet and hold the ends. Hinge without rounding your back." : undefined);
  const core = exercise(experienced ? "Forearm plank" : "Dead bug", experienced ? "20-30 sec" : "6 per side", "30 sec");
  const coreB = exercise(experienced ? "Side plank" : "Bird dog", experienced ? "15-25 sec per side" : "6 per side", "30 sec");
  const leg = exercise(park && experienced ? "Bench step-up" : experienced ? "Reverse lunge" : "Supported split squat", "6-8 per side", "60 sec", park && experienced ? "Use a fixed low, dry bench you can step onto without pushing off the trailing leg. Use bodyweight squats if it is too high or unstable." : experienced ? "Step back under control. Use a comfortable range." : "Use a wall for balance if needed; both feet stay on the floor.");
  const fifth = exercise(gym ? "Seated leg curl" : "Standing calf raise", "12-15", "45 sec");
  return {
    fullA: [squat, pushA, pullA, core, hinge],
    fullB: [hinge, pushB, pullB, leg, coreB],
    fullC: [squat, pushA, pullB, hinge, fifth],
    fullD: [leg, pushB, pullA, coreB, gym || weights || bands ? exercise(gym ? "Cable triceps pushdown" : weights ? "Dumbbell biceps curl" : "Band pull-apart", "10-15", "45 sec", bands ? "Use a long, light band below face height. Keep shoulders down and do not snap the band." : undefined) : hinge],
  };
}

function applyLimitations(exercises: Exercise[], answers: QuizAnswers): Exercise[] {
  const discomfort = answers.limitations.some(value => value !== "none");
  return exercises.map(original => {
    let next = { ...original };
    if (answers.limitations.includes("knee") && /squat|leg press|leg curl|lunge|step-up/i.test(next.name)) {
      next = exercise("Glute bridge", "8-12", "60 sec", "Use a comfortable range. Stop if your knee or back discomfort increases.");
    }
    if (answers.limitations.includes("back") && /deadlift|hinge|row|prone|pull-up|pulldown|bird dog/i.test(next.name)) {
      next = exercise("Standing shoulder-blade squeeze", "10 slow reps", "45 sec", "Stand upright and gently draw your shoulder blades together without leaning back. This is a light movement substitute, not equivalent resistance work.");
    }
    if (answers.limitations.includes("shoulder") && /press|push-up|row|plank|prone|shoulder-blade|pull-up|pulldown|pull-apart|bird dog|triceps|biceps/i.test(next.name)) {
      next = exercise("Standing calf raise", "10-12", "45 sec", "Stand near a wall for balance and avoid loading the uncomfortable shoulder.");
    }
    if (discomfort) {
      delete next.harderOption;
    }
    return next;
  }).filter((item, index, all) => all.findIndex(other => other.name === item.name) === index);
}

/** Planning estimate, not a promise: upper rep/hold range, controlled tempo,
 * both sides, rests, five-minute warm-up and one-minute setup per exercise. */
export function estimateWorkoutMinutes(exercises: Exercise[]): number {
  const seconds = exercises.reduce((total, item) => {
    const dose = item.reps ?? item.time ?? "8-12";
    const values = dose.match(/\d+/g)?.map(Number) ?? [12];
    const amount = Math.max(...values);
    const sides = /per side/i.test(dose) ? 2 : 1;
    const work = /sec/i.test(dose) ? amount * sides : /min/i.test(dose) ? amount * 60 * sides : amount * 4 * sides;
    const sets = item.sets ?? 1;
    const restValues = item.rest?.match(/\d+/g)?.map(Number) ?? [60];
    const rest = Math.max(...restValues) * (/min/i.test(item.rest ?? "") ? 60 : 1);
    return total + 60 + sets * (work + (sides === 2 ? 15 : 0)) + Math.max(0, sets - 1) * rest;
  }, 300);
  return Math.ceil(seconds / 60);
}

function scaleForDuration(exercises: Exercise[], duration: number, answers: QuizAnswers, lightPractice = false): Exercise[] {
  const count = duration <= 30 || answers.mainGoal === "consistency" ? 4 : 5;
  const baseSets = duration === 20 ? 2 : duration === 60 ? 4 : 3;
  const sets = lightPractice ? 1 : answers.mainGoal === "consistency" ? Math.min(2, baseSets) : baseSets;
  const scaled = exercises.slice(0, count).map(item => ({
    ...item,
    sets: /Dead bug|Bird dog|plank/.test(item.name) ? Math.min(2, sets) : sets,
    rest: /Dead bug|Bird dog|plank/.test(item.name) ? item.rest : answers.workoutStyle === "strength" ? duration >= 30 ? "90 sec" : "75 sec" : answers.workoutStyle === "circuits" ? "45 sec" : item.rest,
  }));
  // Preserve the movement selection; remove volume rather than overrunning the budget.
  while (estimateWorkoutMinutes(scaled) > duration) {
    const index = scaled.reduce((best, item, i) => (item.sets > (scaled[best]?.sets ?? 1) ? i : best), -1);
    if (index < 0) break;
    scaled[index].sets--;
  }
  return scaled;
}

export function getProgressionGuidance(answers: QuizAnswers): string {
  return `Repeat your ${answers.trainingDays}-session week. Keep the same exercises and resistance until every set reaches the top of its rep range with controlled form and 1-2 good reps still possible. Then use the smallest resistance increase available, or add one rep per set if there is no added load. Keep the same dose if recovery or form suffers. If you miss a session, move it to an available day with recovery between hard sessions; do not double up to catch up.`;
}

function recoveryDay(day: number, answers: QuizAnswers): WorkoutDay {
  const review = day === 7;
  const walking: Exercise = { name: "Easy walk", time: review ? "10 min" : "15 min", notes: "Comfortable pace. Shorten or skip if symptoms increase." };
  return {
    day, title: review ? "Reset + Review" : "Steps + Recovery",
    focus: review ? "Reflection and next week" : "Easy movement and recovery",
    duration: review ? 15 : 20,
    description: review ? getProgressionGuidance(answers) : "15 minutes of comfortable walking plus 5 minutes of gentle movement or rest. Shorter is fine if you need it.",
    exercises: [walking, review
      ? { name: "Plan review", time: "5 min", notes: `Choose your next ${answers.trainingDays} training slots. Review your completed sets and how the exercises felt before changing the dose.` }
      : { name: "Gentle movement or rest", time: "5 min", notes: "Move comfortable joints slowly without forcing a stretch. Rest instead if movement aggravates symptoms." }],
    checklist: review ? ["Review which sessions you completed.", `Schedule ${answers.trainingDays} sessions next week.`, "Keep or progress your dose using the rule above."]
      : ["Use a comfortable walk, split into shorter walks if needed.", "Eat protein at your main meals.", "Choose the exact time for your next planned session."],
  };
}

export function buildSchedule(result: Pick<PlanResult, "intensity" | "recommendedSessionTime">, answers: QuizAnswers): WorkoutDay[] {
  const trainingMap = trainingDaysByCount[answers.trainingDays];
  const variants = library(answers);
  return Array.from({ length: 7 }, (_, index) => {
    const day = index + 1;
    const focus = trainingMap[day];
    if (!focus) return recoveryDay(day, answers);
    const budget = result.recommendedSessionTime;
    const lightPractice = answers.trainingDays === 4 && day === 2;
    const exercises = scaleForDuration(applyLimitations(variants[focus], answers), budget, answers, lightPractice);
    const names = exercises.map(item => item.name).join("|");
    const limitedCoverage = answers.limitations.some(value => value !== "none") &&
      (exercises.length < 4 || !/press|push-up/i.test(names) || !/row|pull-up|pulldown|Prone W/i.test(names));
    const coverageNote = limitedCoverage ? "Your selected movement limits leave gaps in this session. These are limited movement options, not a balanced full-body program or injury treatment. Use only comfortable movements and get individual advice before adding excluded patterns." : undefined;
    const duration = estimateWorkoutMinutes(exercises);
    return {
      day, title: `Full Body ${focus.slice(-1)}`, focus: lightPractice ? "Light technique practice" : limitedCoverage ? "Limited movement options" : "Whole-body resistance practice",
      duration, limitedCoverage, coverageNote, lightPractice,
      description: `Estimated ${duration} minutes, including warm-up, setup, both sides and listed rests. Your time budget is ${budget} minutes; take longer rests if needed and stop at your time limit. ${lightPractice ? "This is the lighter day after Day 1: use easy resistance and finish with 3-4 good reps left. Move or skip it if not recovered." : "Finish each set with 1-2 good reps left."} ${coverageNote ?? ""}`.trim(),
      exercises,
      checklist: ["Warm up with gentle movement and an easy practice set.", lightPractice ? "Keep this practice day easy, with 3-4 good reps left." : "Finish each set with another 1-2 good reps possible.", "Use comfortable movements and the listed rest periods.", "Choose the time for your next planned session."],
    };
  });
}

export function getBadDayWorkout(answers: QuizAnswers): Workout {
  const selected = applyLimitations(library(answers).fullA.slice(0, 3), answers);
  return {
    title: "The 5-Minute Bad Day Workout", duration: 5,
    description: "Set a 5-minute timer. Do one easy practice rep, then move through these exercises in order. Rest 15-30 seconds between moves, or longer if needed. Repeat only if time remains and stop when the timer ends. This is a short backup, not the full training dose.",
    exercises: selected.map(item => ({ ...item, sets: 1, reps: item.reps?.includes("per side") ? "5 per side" : "8 controlled reps", rest: "15-30 sec", notes: [item.notes, "Choose an easy resistance with another 2-3 good reps possible."].filter(Boolean).join(" ") })),
  };
}

export function getExerciseSwaps(answers: QuizAnswers): ExerciseSwap[] {
  const swaps: ExerciseSwap[] = [];
  for (const item of Object.values(library(answers)).flat()) {
    const replacement = applyLimitations([item], answers)[0];
    if (replacement.name !== item.name && !swaps.some(swap => swap.insteadOf === item.name)) {
      swaps.push({ insteadOf: item.name, useThis: replacement.name, reason: "A conservative option for your selected discomfort, not a medical assessment. Use only if comfortable; stop if symptoms increase." });
    }
  }
  const option = (insteadOf: string, useThis: string, reason: string): ExerciseSwap => ({ insteadOf, useThis, reason });
  const options: ExerciseSwap[] = [
    option("Dead bug", "Dead bug moving one heel at a time", "Keep arms still and slide one heel along the floor for a smaller range."),
    option("Forearm plank", "Dead bug", "A floor-based alternative without supporting bodyweight through your arms."),
    option("Side plank", "Bird dog", "Use a short, controlled opposite-arm and leg reach; keep your trunk still."),
    option("Single-leg glute bridge", "Glute bridge", "Keep both feet grounded for a more stable version."),
    option("Reverse lunge", "Supported split squat", "Keep feet in a split stance and use a wall for balance."),
    option("Supported split squat", "Bodyweight squat", "Both feet stay level. Use a comfortable depth."),
    option("Wall push-up", "Wall push-up with feet closer to the wall", "A more upright position reduces pressing load."),
    option("Push-up", "Knee push-up", "Keep shoulders, hips and knees in one line; use wall push-ups if needed."),
  ];
  const equipmentOptions: Partial<Record<QuizAnswers["equipment"], ExerciseSwap[]>> = {
    bands: [
      option("Seated band row", "Seated band row with less band stretch", "Reduce band tension; keep the band secure around both feet and below your face."),
      option("Band Romanian deadlift", "Glute bridge", "A hip-extension option without loading the band."),
      option("Band squat", "Bodyweight squat", "Practise the movement without band resistance."),
    ],
    free_weights: [
      option("Goblet squat", "Bodyweight squat", "Remove the dumbbell and keep the same controlled movement."),
      option("Dumbbell floor press", "Wall push-up", "An easier pressing option without equipment."),
      option("Dumbbell shoulder press", "Dumbbell floor press", "A horizontal press if overhead work is not your preference. Use only if comfortable."),
    ],
    kettlebell: [
      option("Kettlebell goblet squat", "Bodyweight squat", "Remove the load and use a comfortable depth."),
      option("Kettlebell deadlift", "Glute bridge", "A hip-extension option without an external load."),
      option("Kettlebell floor press", "Wall push-up", "A lighter pressing option without equipment."),
    ],
    park_bars: [
      option("Bench incline push-up", "Wall push-up", "Use a stable wall if the bench is too low or uncomfortable."),
      option("Push-up", "Bench incline push-up", "Raise your hands onto the secure fixed bench to reduce load."),
      option("Pull-up", "Inverted row", "Use the fixed low bar with feet grounded; upright angles are easier. This changes the pulling direction."),
      option("Bench step-up", "Bodyweight squat", "Use this if the bench is too high, wet or unstable."),
    ],
    full_gym: [
      option("Machine chest press", "Dumbbell bench press", "Use a stable gym bench and manageable dumbbells if the machine is occupied."),
      option("Dumbbell bench press", "Dumbbell floor press", "Use the floor if the bench is occupied; the floor limits the lowering range."),
      option("Seated cable row", "One-arm dumbbell row", "Brace your free hand on your thigh and use a manageable dumbbell."),
      option("Lat pulldown", "Seated cable row", "A horizontal pulling option if the pulldown station is occupied."),
      option("Seated leg curl", "Glute bridge", "A posterior-chain alternative without a machine, with a different movement emphasis."),
    ],
  };
  options.unshift(...(equipmentOptions[answers.equipment] ?? []));
  const prescribed = new Set(Object.values(library(answers)).flat().map(item => item.name));
  return [...swaps, ...options.filter(swap => prescribed.has(swap.insteadOf) && applyLimitations([exercise(swap.useThis)], answers)[0]?.name === swap.useThis)];
}
