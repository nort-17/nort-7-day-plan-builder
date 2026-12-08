import { Check } from "lucide-react";

export type QuizOption<T extends string | number> = {
  label: string;
  description?: string;
  value: T;
};

type QuizQuestionProps<T extends string | number> = {
  eyebrow: string;
  question: string;
  context: string;
  options: QuizOption<T>[];
  value?: T;
  onChange: (value: T) => void;
  disabled?: boolean;
};

export function QuizQuestion<T extends string | number>({
  eyebrow,
  question,
  context,
  options,
  value,
  onChange,
  disabled = false,
}: QuizQuestionProps<T>) {
  return (
    <section
      data-testid="question-card"
      className="flex flex-col rounded-xl border border-border bg-surface p-5 sm:p-7"
    >
      <div className="mb-4 inline-flex w-fit rounded-full border border-lime/20 bg-lime/10 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-lime">
        {eyebrow}
      </div>

      <div className="">
        <h2 className="text-2xl font-extrabold leading-tight tracking-[-0.02em] text-white sm:text-3xl">
          {question}
        </h2>
        <p className="mt-3 text-sm leading-6 text-zinc-400">{context}</p>
      </div>

      <div className="mt-6 grid gap-3">
        {options.map((option) => {
          const selected = value === option.value;
          return (
            <button
              key={String(option.value)}
              type="button"
              disabled={disabled}
              className={`flex min-h-[64px] w-full items-center justify-between rounded-lg border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-80 ${
                selected
                  ? "border-lime bg-lime/10 text-white shadow-[0_0_0_2px_rgba(195,247,74,0.55)_inset]"
                  : "border-border bg-void text-zinc-200 hover:border-zinc-600 hover:bg-surface2"
              }`}
              onClick={() => onChange(option.value)}
            >
              <span>
                <span className={`block text-base font-extrabold ${selected ? "text-lime" : "text-zinc-100"}`}>{option.label}</span>
                {option.description ? (
                  <span className={`mt-1 block text-sm leading-5 ${selected ? "text-zinc-300" : "text-muted"}`}>
                    {option.description}
                  </span>
                ) : null}
              </span>
              <span
                className={`ml-4 grid h-6 w-6 shrink-0 place-items-center rounded-full border text-sm font-extrabold ${
                  selected ? "border-lime bg-lime text-void" : "border-border bg-surface text-zinc-500"
                }`}
              >
                {selected ? <Check size={16} /> : null}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
