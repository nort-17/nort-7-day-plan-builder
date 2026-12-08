import { ArrowRight } from "lucide-react";
import { buildApplyUrl, trackEvent } from "../lib/analytics";
import type { Obstacle } from "../types";

type CoachingCTAProps = {
  obstacle: Obstacle;
};

type CTACopy = {
  headline: string;
  body: string;
};

const ctaCopyByObstacle: Record<Obstacle, CTACopy> = {
  busy: {
    headline: "Your schedule is the problem. Coaching solves it.",
    body: "A 7-day plan is a start. But if work always beats training, you need a system built around your actual calendar, not the ideal version. That is what NORT coaching builds.",
  },
  motivation: {
    headline: "Stop waiting to feel like it. Get coached.",
    body: "Motivation comes and goes. Coaching stays. Direct accountability from a real coach means you show up even when you don't feel like it. The results compound.",
  },
  confusion: {
    headline: "Stop second-guessing. Get the full system.",
    body: "A 7-day plan removes some guesswork. Coaching removes all of it. Custom nutrition, workouts, and weekly check-ins so you always know exactly what to do next.",
  },
  all_or_nothing: {
    headline: "One missed day doesn't have to become one missed month.",
    body: "If you've been restarting the same weight loss attempt for years, coaching gives you the reset system and the person to call when life gets in the way. You stop starting over.",
  },
};

export function CoachingCTA({ obstacle }: CoachingCTAProps) {
  const copy = ctaCopyByObstacle[obstacle];

  return (
    <section className="rounded-xl border border-lime/25 bg-lime p-6 text-void sm:p-8">
      <h2 className="text-3xl font-extrabold tracking-[-0.02em]">
        {copy.headline}
      </h2>
      <p className="mt-3 max-w-3xl text-base font-semibold leading-7">
        {copy.body}
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <a
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-void px-5 py-3 font-extrabold text-white transition hover:bg-black"
          href={buildApplyUrl("workout-planner")}
          onClick={() => trackEvent("coaching_cta_clicked", { obstacle })}
        >
          Apply For Coaching
          <ArrowRight size={18} />
        </a>
        <a className="inline-flex min-h-12 items-center justify-center rounded-lg border border-void/30 px-5 py-3 font-extrabold text-void transition hover:bg-void/10" href="#plan">
          Continue With My Free Plan
        </a>
      </div>
    </section>
  );
}
