import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { ProgressBar } from "./ProgressBar";
import { QuizQuestion, type QuizOption } from "./QuizQuestion";
import { trackEvent } from "../lib/analytics";
import type {
  Equipment,
  FitnessLevel,
  Limitation,
  MainGoal,
  Obstacle,
  QuizAnswers,
  TrainingLocation,
  WorkoutStyle,
} from "../types";

type QuizProps = {
  answers: Partial<QuizAnswers>;
  onChange: (answers: Partial<QuizAnswers>) => void;
  onComplete: (answers: QuizAnswers) => void;
  editing?: boolean;
};

type Question = {
  key: keyof QuizAnswers;
  eyebrow: string;
  question: string;
  context: string;
  options: QuizOption<string | number>[];
};

const questions: Question[] = [
  {
    key: "fitnessLevel",
    eyebrow: "Training base",
    question: "How much resistance training experience do you have?",
    context: "Think about resistance training such as weights or bodyweight strength work, not general activity.",
    options: [
      { label: "Complete beginner", description: "I have little or no resistance training experience.", value: "beginner" },
      { label: "Getting back into it", description: "I have trained with resistance before, but not consistently in the last 3 months.", value: "returning" },
      { label: "Training regularly", description: "I have done resistance training regularly over the last 3 months.", value: "active" },
      { label: "Advanced", description: "I am experienced, train with resistance regularly, and want a harder week.", value: "advanced" },
    ],
  },
  {
    key: "trainingLocation",
    eyebrow: "Training setup",
    question: "Where will you train most this week?",
    context: "Choose your usual setting this week. Your equipment choice determines the exercises.",
    options: [
      { label: "Commercial gym", description: "Machines, cables, dumbbells, and barbells.", value: "gym" },
      { label: "Home", description: "Living room, garage, or home gym setup.", value: "home" },
      { label: "Calisthenics park", description: "Bars, benches, bodyweight, and outdoor space.", value: "calisthenics_park" },
      { label: "Hotel or travel", description: "Limited space and whatever equipment is available.", value: "hotel" },
    ],
  },
  {
    key: "mainGoal",
    eyebrow: "Main outcome",
    question: "What should this 7-day plan prioritise?",
    context: "Each choice gives you a fat-loss-friendly plan. Your priority tailors the advice; consistency also reduces the training dose.",
    options: [
      { label: "Lose fat and build muscle", description: "Balance a repeatable strength routine with fat-loss habits.", value: "recomp" },
      { label: "Lose fat first", description: "Focus your advice on food and daily movement alongside training.", value: "fat_loss" },
      { label: "Look leaner and stronger", description: "Focus your advice on controlled reps and gradual progress.", value: "muscle" },
      { label: "Build consistency", description: "A simpler week you can actually finish.", value: "consistency" },
    ],
  },
  {
    key: "sessionTime",
    eyebrow: "Session length",
    question: "How long can you realistically train per session?",
    context: "Choose the time you can repeat on a busy week. The plan is built around reality.",
    options: [
      { label: "20 minutes", value: 20 },
      { label: "30 minutes", value: 30 },
      { label: "45 minutes", value: 45 },
      { label: "60 minutes", value: 60 },
    ],
  },
  {
    key: "trainingDays",
    eyebrow: "Weekly dose",
    question: "How many resistance sessions can you do this week?",
    context: "This sets the weekly structure. More is not better if you cannot recover or repeat it.",
    options: [
      { label: "1 day", description: "The smallest useful starting point.", value: 1 },
      { label: "2 days", description: "Simple full-body training with recovery.", value: 2 },
      { label: "3 days", description: "Best starting point for most people.", value: 3 },
      { label: "4 days", description: "Maximum structure for this fat-loss plan.", value: 4 },
    ],
  },
  {
    key: "equipment",
    eyebrow: "Equipment",
    question: "What resistance equipment can you use?",
    context: "Select one complete setup you can reliably use. A location alone never adds equipment.",
    options: [], // populated dynamically based on trainingLocation — see getEquipmentOptions()
  },
  {
    key: "workoutStyle",
    eyebrow: "Training style",
    question: "How do you want the training to feel?",
    context: "Choose your preferred pace. Comfortable movement and controlled reps come first.",
    options: [
      { label: "Controlled muscle work", description: "Clean reps, enough rest, and progression.", value: "hypertrophy" },
      { label: "Simple strength sets", description: "Controlled reps with more rest between sets.", value: "strength" },
      { label: "Low-impact", description: "Controlled resistance training with no jumping.", value: "low_impact" },
      { label: "Faster-paced sets", description: "Shorter rests when comfortable. Take longer if needed.", value: "circuits" },
    ],
  },
  {
    key: "limitations",
    eyebrow: "Movement limits",
    question: "Any movements you want to avoid?",
    context: "Select every relevant discomfort, or choose none. These are general adjustments, not injury treatment.",
    options: [
      { label: "Knee discomfort", description: "Keep lower-body work joint-friendly.", value: "knee" },
      { label: "Back discomfort", description: "Avoid aggressive hinging, twisting, and sit-ups.", value: "back" },
      { label: "Shoulder discomfort", description: "Control pressing volume and overhead work.", value: "shoulder" },
      { label: "No major limitations", description: "No specific movement needs to be avoided.", value: "none" },
    ],
  },
  {
    key: "obstacle",
    eyebrow: "Consistency risk",
    question: "What usually gets in the way of staying consistent?",
    context: "This tailors the practical advice shown with your program.",
    options: [
      { label: "I am too busy", value: "busy" },
      { label: "I lose motivation", value: "motivation" },
      { label: "I do not know what to do", value: "confusion" },
      { label: "I start strong then fall off", value: "all_or_nothing" },
    ],
  },
];

const allEquipmentOptions: QuizOption<string>[] = [
  { label: "Full gym access", description: "Machines, cables, dumbbells, barbells.", value: "full_gym" },
  { label: "Dumbbells", description: "A pair of dumbbells. No bench is assumed.", value: "free_weights" },
  { label: "Kettlebell", description: "One kettlebell, with space to lift it safely.", value: "kettlebell" },
  { label: "Park bars and fixed bench", description: "A secure high bar, low rowing bar and stable low bench. Choose bodyweight if these are missing.", value: "park_bars" },
  { label: "Long resistance band", description: "A long loop or tube suitable for standing on and wrapping around your feet. No fixed anchor needed.", value: "bands" },
  { label: "Bodyweight only", description: "Floor space and a stable wall may be needed. No weights required.", value: "bodyweight" },
];

function getEquipmentOptions(_location: string | undefined): QuizOption<string>[] { return allEquipmentOptions; }

export function Quiz({ answers, onChange, onComplete, editing = false }: QuizProps) {
  const [step, setStep] = useState(0);
  const [advancing, setAdvancing] = useState(false);
  const current = questions[step];
  const progress = (step / questions.length) * 100;
  const currentValue = answers[current.key];

  function updateAnswer(value: string | number) {
    if (advancing) return;
    setAdvancing(true);

    const nextAnswers =
      current.key === "limitations"
        ? { ...answers, limitations: [value as Limitation] }
        : { ...answers, [current.key]: value };

    onChange(nextAnswers);
    trackEvent("quiz_step_completed", {
      step: step + 1,
      question: current.key,
    });

    window.setTimeout(() => {
      if (step === questions.length - 1) {
        if (isCompleteAnswers(nextAnswers)) onComplete(nextAnswers);
        return;
      }
      setStep((currentStep) => Math.min(currentStep + 1, questions.length - 1));
      setAdvancing(false);
    }, 180);
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-5 py-6 sm:px-8 sm:py-10">
      <div>
        <header className="mb-7 flex items-center justify-between">
          <BrandMark />
          <div className="hidden rounded-full border border-lime/25 bg-lime/10 px-3 py-2 text-xs font-extrabold uppercase tracking-[0.12em] text-lime sm:block">
            Free 7-day plan
          </div>
        </header>

        <section className="mb-6">
          <p className="eyebrow">NORT Training Plan Builder</p>
          <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-[-0.02em] text-white sm:text-4xl">
            Build your 7-day fat loss training plan.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400 sm:text-base">
            Answer fast. The plan adapts to your training setup, schedule, and fat-loss goal.
          </p>
        </section>

        <div className="mb-6">
          <ProgressBar value={progress} label={`Question ${step + 1} of ${questions.length}`} />
        </div>

        {editing && isCompleteAnswers(answers) ? <button type="button" className="btn-primary mb-4" disabled={advancing} onClick={() => onComplete(answers)}>Update my plan</button> : null}

        {current.key === "limitations" ? <section className="card"><p className="eyebrow">Movement limits</p><h2 className="mt-2 text-2xl font-extrabold">{current.question}</h2><p className="mt-2 text-sm leading-6 text-muted">{current.context}</p><div className="mt-4 grid gap-3 sm:grid-cols-2">{current.options.map(option => { const selected = answers.limitations?.includes(option.value as Limitation) ?? false; return <button key={option.value} type="button" aria-pressed={selected} className={`rounded-lg border p-4 text-left ${selected ? "border-lime bg-lime/10" : "border-border bg-void"}`} onClick={() => { const value = option.value as Limitation; const old = answers.limitations ?? []; const limitations = value === "none" ? ["none" as Limitation] : selected ? old.filter(v => v !== value && v !== "none") : [...old.filter(v => v !== "none"), value]; onChange({ ...answers, limitations }); }}><span className="font-bold">{option.label}</span><p className="mt-1 text-sm text-muted">{option.description}</p></button>; })}</div><button className="btn-primary mt-4" disabled={!answers.limitations?.length} onClick={() => { trackEvent("quiz_step_completed", {step: step + 1, question: current.key}); setStep(step + 1); }}>Continue</button></section> : <QuizQuestion
          eyebrow={current.eyebrow}
          question={current.question}
          context={current.context}
          options={current.key === "equipment" ? getEquipmentOptions(answers.trainingLocation) : current.options}
          value={currentValue as string | number | undefined}
          onChange={(value) => updateAnswer(value as string | number)}
          disabled={advancing}
        />}

        <div className="mt-4 flex items-center justify-between gap-3 sm:mt-5">
          <button
            className="btn-secondary"
            disabled={step === 0 || advancing}
            onClick={() => setStep((currentStep) => Math.max(0, currentStep - 1))}
          >
            <ArrowLeft size={18} />
            Back
          </button>
          {editing && current.key !== "limitations" && currentValue !== undefined && step < questions.length - 1 ? <button type="button" className="btn-secondary" disabled={advancing} onClick={() => setStep(step + 1)}>Next</button> : null}
          <p className="pointer-events-none text-right text-xs font-bold uppercase tracking-[0.14em] text-zinc-500">
            {current.key === "limitations" ? "Select then continue" : "Tap an answer to continue"}
          </p>
        </div>
      </div>
    </main>
  );
}

export function isCompleteAnswers(answers: Partial<QuizAnswers>): answers is QuizAnswers {
  if (!answers || typeof answers !== "object") return false;
  return ["beginner", "returning", "active", "advanced"].includes(answers.fitnessLevel ?? "") &&
    ["gym", "home", "calisthenics_park", "hotel"].includes(answers.trainingLocation ?? "") &&
    ["recomp", "fat_loss", "muscle", "consistency"].includes(answers.mainGoal ?? "") &&
    [20, 30, 45, 60].includes(answers.sessionTime ?? 0) && [1, 2, 3, 4].includes(answers.trainingDays ?? 0) &&
    ["bodyweight", "bands", "free_weights", "full_gym", "kettlebell", "park_bars"].includes(answers.equipment ?? "") &&
    ["hypertrophy", "strength", "low_impact", "circuits"].includes(answers.workoutStyle ?? "") &&
    Array.isArray(answers.limitations) && answers.limitations.length > 0 && answers.limitations.every(v => ["none", "knee", "back", "shoulder"].includes(v)) &&
    !(answers.limitations.includes("none") && answers.limitations.length > 1) &&
    ["busy", "motivation", "confusion", "all_or_nothing"].includes(answers.obstacle ?? "");
}

export function labelsForAnswers(answers: QuizAnswers) {
  const labels = {
    fitnessLevel: {
      beginner: "Complete beginner",
      returning: "Getting back into it",
      active: "Training regularly",
      advanced: "Advanced",
    } satisfies Record<FitnessLevel, string>,
    mainGoal: {
      recomp: "Lose fat and build muscle",
      fat_loss: "Lose fat first",
      muscle: "Look leaner and stronger",
      consistency: "Build consistency",
    } satisfies Record<MainGoal, string>,
    trainingLocation: {
      gym: "Commercial gym",
      home: "Home",
      calisthenics_park: "Calisthenics park",
      hotel: "Hotel or travel",
    } satisfies Record<TrainingLocation, string>,
    equipment: {
      bodyweight: "Bodyweight only",
      bands: "Resistance bands",
      free_weights: "Dumbbells",
      kettlebell: "Kettlebell",
      park_bars: "Park bars and fixed bench",
      full_gym: "Full gym access",
    } satisfies Record<Equipment, string>,
    workoutStyle: {
      hypertrophy: "Controlled muscle work",
      low_impact: "Low-impact",
      strength: "Simple strength sets",
      circuits: "Faster-paced sets",
    } satisfies Record<WorkoutStyle, string>,
    obstacle: {
      busy: "Too busy",
      motivation: "Lose motivation",
      confusion: "Not sure what to do",
      all_or_nothing: "All-or-nothing",
    } satisfies Record<Obstacle, string>,
  };

  return {
    fitnessLevel: labels.fitnessLevel[answers.fitnessLevel],
    trainingLocation: labels.trainingLocation[answers.trainingLocation],
    mainGoal: labels.mainGoal[answers.mainGoal],
    equipment: labels.equipment[answers.equipment],
    workoutStyle: labels.workoutStyle[answers.workoutStyle],
    obstacle: labels.obstacle[answers.obstacle],
  };
}
