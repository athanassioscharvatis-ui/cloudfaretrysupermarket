import type { Stage } from '../types/supermarket';

interface StepBarProps {
  stage: Stage;
}

const STEPS = [
  { step: 1, label: 'Αγορές' },
  { step: 2, label: 'Υπολογισμός' },
  { step: 3, label: 'Πληρωμή' },
  { step: 4, label: 'Ρέστα' },
  { step: 5, label: 'Έλεγχος ταμία' },
] as const;

const STAGE_TO_STEP: Record<Stage, number> = {
  shop: 1,
  calculation: 2,
  payment: 3,
  change: 4,
  cashier: 5,
  success: 5,
};

export function StepBar({ stage }: StepBarProps) {
  const currentStep = STAGE_TO_STEP[stage];
  const isAllDone = stage === 'success';
  const progressPercent = isAllDone ? 100 : ((currentStep - 1) / (STEPS.length - 1)) * 100;

  return (
    <nav
      className="surface-shadow relative rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3 shadow-[0_10px_28px_rgba(29,41,64,0.06)] md:p-4"
      aria-label="Βήματα αγοράς"
    >
      <p className="mb-3 hidden text-[0.74rem] font-black uppercase tracking-[0.12em] text-[var(--muted)] md:block">
        Πορεία αγοράς
      </p>

      {/* Mobile horizontal progress track */}
      <div
        className="pointer-events-none absolute left-[10%] right-[10%] top-[2.05rem] h-1 overflow-hidden rounded-full bg-[#e6eaf5] md:hidden"
        aria-hidden="true"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-[var(--success)] to-[var(--brand)] transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Desktop vertical progress track on left */}
      <div className="relative">
        <div
          className="pointer-events-none absolute bottom-[1.75rem] left-[1.75rem] top-[1.75rem] hidden w-[0.2rem] -translate-x-1/2 overflow-hidden rounded-full bg-[#e6eaf5] md:block"
          aria-hidden="true"
        >
          <div
            className="w-full rounded-full bg-gradient-to-b from-[var(--success)] to-[var(--brand)] transition-all duration-300"
            style={{ height: `${progressPercent}%` }}
          />
        </div>

        <div className="relative z-10 grid grid-cols-5 gap-1 md:flex md:flex-col md:gap-2">
          {STEPS.map(({ step, label }) => {
            const isCompleted = isAllDone || step < currentStep;
            const isCurrent = !isAllDone && step === currentStep;
            const isReached = isCompleted || isCurrent;

            return (
              <div
                key={step}
                aria-current={isCurrent ? 'step' : undefined}
                className={`flex flex-col items-center justify-center gap-1.5 rounded-xl px-1 py-1.5 text-center transition-colors md:flex-row md:justify-start md:gap-3 md:px-2.5 md:py-2.5 md:text-left ${
                  isCurrent
                    ? 'md:bg-[var(--brand-soft)]/80 md:ring-1 md:ring-[var(--brand)]/25'
                    : isCompleted
                      ? 'md:bg-[var(--success-soft)]/50'
                      : ''
                }`}
              >
                <b
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 text-[0.88rem] font-black transition-all md:h-9 md:w-9 ${
                    isCompleted
                      ? 'border-[var(--success)] bg-[var(--success)] text-white shadow-[0_4px_10px_rgba(21,128,61,0.22)]'
                      : isCurrent
                        ? 'border-[var(--brand)] bg-[var(--brand)] text-white ring-4 ring-[var(--brand-soft)] shadow-[0_5px_12px_rgba(66,99,235,0.26)]'
                        : 'border-[#dde3f0] bg-[#eef1f8] text-[#6b778c]'
                  }`}
                >
                  {isCompleted ? '✓' : step}
                </b>

                <div className="min-w-0">
                  <span className="hidden text-[0.72rem] font-extrabold text-[var(--muted)] md:block">
                    Βήμα {step}
                  </span>
                  <span
                    className={`block truncate text-[0.7rem] font-extrabold md:text-[0.95rem] ${
                      isCompleted
                        ? 'text-[var(--success)]'
                        : isCurrent
                          ? 'font-black text-[var(--brand-dark)]'
                          : isReached
                            ? 'text-[var(--ink)]'
                            : 'text-[#7e8a9c]'
                    }`}
                  >
                    {label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
