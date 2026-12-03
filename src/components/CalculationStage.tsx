import { forwardRef, useEffect, useState } from 'react';
import {
  formatRepeatedAddition,
  HINTS,
  parseEuroInput,
  toCents,
} from '../data/products';
import type { FeedbackState, Operation, Product } from '../types/supermarket';
import { ProductIllustration } from './ProductIllustration';

interface CalculationStageProps {
  allProducts: Product[];
  basket: Record<string, number>;
  total: number;
  onBackToShop: () => void;
  onContinueToPayment: () => void;
}

export const CalculationStage = forwardRef<HTMLHeadingElement, CalculationStageProps>(
  function CalculationStage(
    { allProducts, basket, total, onBackToShop, onContinueToPayment },
    headingRef
  ) {
    const chosenProducts = allProducts.filter((p) => (basket[p.name] || 0) > 0);
    const expandedItems = allProducts.flatMap((product) =>
      Array.from({ length: basket[product.name] || 0 }, () => product)
    );

    const [selectedOperation, setSelectedOperation] = useState<Operation>(null);
    const [termValues, setTermValues] = useState<string[]>(() =>
      expandedItems.map(() => '')
    );
    const [answerValue, setAnswerValue] = useState('');
    const [feedback, setFeedback] = useState<FeedbackState | null>(null);
    const [hintVisible, setHintVisible] = useState(false);
    const [hintIndex, setHintIndex] = useState(0);
    const [hintShownText, setHintShownText] = useState('');
    const [solved, setSolved] = useState(false);

    useEffect(() => {
      setTermValues(expandedItems.map(() => ''));
      setAnswerValue('');
      setSolved(false);
    }, [expandedItems.length, total]);

    const resetHints = () => {
      setHintVisible(false);
      setHintIndex(0);
      setHintShownText('');
    };

    const handleSelectOperation = (op: 'add' | 'subtract') => {
      setSelectedOperation(op);
      setSolved(false);

      if (op === 'add') {
        resetHints();
        setTermValues(expandedItems.map(() => ''));
        setAnswerValue('');
        setFeedback({
          message: 'Σωστά. Τώρα πρόσθεσε τις τιμές και γράψε το συνολικό κόστος.',
          good: true,
        });
      } else {
        setHintVisible(true);
        setFeedback({
          message: 'Δοκίμασε ξανά. Για να βρεις το συνολικό κόστος, πρόσθεσε τις τιμές.',
          good: false,
        });
      }
    };

    const handleShowNextHint = () => {
      const hints = HINTS.total;
      const idx = Math.min(hintIndex, hints.length - 1);
      setHintShownText(hints[idx]);
      setHintIndex((prev) => prev + 1);
    };

    const handleCheckTotal = () => {
      if (!selectedOperation) {
        setFeedback({
          message: 'Πρώτα διάλεξε ποια πράξη χρειάζεται.',
          good: false,
        });
        return;
      }

      if (selectedOperation !== 'add') {
        setHintVisible(true);
        setFeedback({
          message: 'Σκέψου ξανά: θέλουμε να βρούμε πόσο κοστίζουν όλα μαζί.',
          good: false,
        });
        return;
      }

      const parsedTerms = termValues.map(parseEuroInput);
      const parsedAnswer = parseEuroInput(answerValue);

      if (parsedTerms.some((v) => v === null) || parsedAnswer === null) {
        setFeedback({
          message: 'Συμπλήρωσε όλες τις τιμές και το συνολικό κόστος σε ευρώ (π.χ. 3 ή 1,50).',
          good: false,
        });
        return;
      }

      const enteredCents = parsedTerms.map((v) => toCents(v as number));
      const expectedCents = expandedItems.map((item) => toCents(item.price));
      const sortedEntered = [...enteredCents].sort((a, b) => a - b);
      const sortedExpected = [...expectedCents].sort((a, b) => a - b);

      if (sortedEntered.some((priceCents, index) => priceCents !== sortedExpected[index])) {
        setHintVisible(true);
        setFeedback({
          message: 'Έλεγξε τις τιμές που έγραψες. Βρες κάθε τιμή δίπλα στο προϊόν στο καλάθι.',
          good: false,
        });
        return;
      }

      if (toCents(parsedAnswer) !== toCents(total)) {
        setHintVisible(true);
        setFeedback({
          message:
            'Οι τιμές είναι σωστές, αλλά το συνολικό κόστος δεν είναι ακόμη σωστό. Πρόσθεσε τα ποσά και ξαναδοκίμασε.',
          good: false,
        });
        return;
      }

      resetHints();
      setFeedback({
        message: 'Σωστά! Υπολόγισες το συνολικό κόστος.',
        good: true,
      });
      setSolved(true);
    };

    return (
      <section id="calculationStage" className="stage stage-focus-enter">
        <div className="surface-shadow mb-5 flex flex-col items-start justify-between gap-4 rounded-[20px] border border-[var(--line)] bg-[var(--surface)] px-5 py-4 shadow-[0_10px_28px_rgba(38,49,88,0.06)] sm:flex-row sm:items-center sm:px-6">
          <div>
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="mb-1 text-[clamp(1.65rem,3.2vw,2.35rem)] font-black tracking-[-0.035em] [text-wrap:balance]"
            >
              2. Υπολόγισε πόσο κοστίζουν όλα
            </h2>
            <p className="m-0 font-semibold text-[var(--muted)]">
              Πρόσθεσε τις τιμές των προϊόντων για να βρεις το συνολικό κόστος.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToShop}
            aria-label="Επιστροφή στις αγορές χωρίς να χαθεί το καλάθι"
            className="min-h-[46px] w-full shrink-0 whitespace-nowrap rounded-xl border border-[var(--line)] bg-[#f8faff] px-4 py-2 text-[0.94rem] font-black text-[var(--brand-dark)] shadow-[0_2px_6px_rgba(38,49,88,0.05)] transition hover:border-[var(--brand)]/40 hover:bg-[var(--brand-soft)] sm:w-auto"
          >
            ← Πίσω στις αγορές
          </button>
        </div>

        <div className="surface-shadow focus-panel mx-auto max-w-[740px] rounded-[20px] border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[0_18px_50px_rgba(38,49,88,0.09)] sm:p-7">
          <div className="mb-5 divide-y divide-dashed divide-[#dde3ee] rounded-[14px] bg-[#f6f7fc] px-4 py-1.5">
            {chosenProducts.map((product) => {
              const qty = basket[product.name];
              return (
                <div
                  key={product.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-[0.95rem]"
                >
                  <div className="flex items-center gap-2.5">
                    <ProductIllustration
                      id={product.id}
                      name={product.name}
                      image={product.image}
                      size="thumb"
                      tint={product.tint}
                      borderTint={product.borderTint}
                    />
                    <span className="flex flex-wrap items-baseline gap-x-1 font-semibold text-[var(--ink)]">
                      <span className="break-words">{product.name}</span>
                      <span>· {qty} {qty === 1 ? 'τεμάχιο' : 'τεμάχια'}</span>
                    </span>
                  </div>
                  <strong className="font-black tabular-nums text-[var(--brand-dark)]">
                    {formatRepeatedAddition(product.price, qty)}
                  </strong>
                </div>
              );
            })}
          </div>

          <details className="mb-5 rounded-xl border border-[#ddd6fe] bg-[#f7f5ff] px-4 py-3">
            <summary className="cursor-pointer font-black text-[var(--brand-dark)]">
              Δες ένα παράδειγμα
            </summary>
            <p className="mt-2 text-[0.96rem] leading-snug text-[var(--ink)]">
              {expandedItems.some((p) => toCents(p.price) % 100 !== 0) ? (
                <>
                  Αν ένα προϊόν κοστίζει 2,50 € και ένα άλλο 1,20 €, προσθέτουμε:{' '}
                  <strong>2,50 € + 1,20 € = 3,70 €</strong>.
                </>
              ) : (
                <>
                  Αν ένα προϊόν κοστίζει 3 € και ένα άλλο 1 €, προσθέτουμε:{' '}
                  <strong>3 € + 1 € = 4 €</strong>.
                </>
              )}
            </p>
          </details>

          <h3 className="mb-3 text-[1.15rem] font-black">Ποια πράξη χρειάζεται;</h3>
          <div className="mb-5 flex gap-3">
            <button
              type="button"
              aria-pressed={selectedOperation === 'add'}
              onClick={() => handleSelectOperation('add')}
              className={`min-h-[50px] flex-1 rounded-xl border-2 bg-[#32a46d] px-4 py-2.5 font-black text-white transition hover:brightness-95 ${
                selectedOperation === 'add'
                  ? 'border-[#0f172a] ring-4 ring-[#32a46d]/35 shadow-md'
                  : 'border-[#247a50]'
              }`}
            >
              ＋ Πρόσθεση
            </button>
            <button
              type="button"
              aria-pressed={selectedOperation === 'subtract'}
              onClick={() => handleSelectOperation('subtract')}
              className={`min-h-[50px] flex-1 rounded-xl border-2 bg-[#de7b7b] px-4 py-2.5 font-black text-white transition hover:brightness-95 ${
                selectedOperation === 'subtract'
                  ? 'border-[#0f172a] ring-4 ring-[#de7b7b]/35 shadow-md'
                  : 'border-[#b95b5b]'
              }`}
            >
              − Αφαίρεση
            </button>
          </div>

          {selectedOperation === 'add' && (
            <div className="mb-4">
              <label
                htmlFor="totalAnswer"
                className="mb-2.5 block font-extrabold text-[var(--ink)]"
              >
                Γράψε το συνολικό κόστος σε ευρώ:
              </label>
              <div
                className="flex flex-wrap items-center gap-2.5"
                aria-label="Πράξη για το συνολικό κόστος"
              >
                {expandedItems.map((product, index) => (
                  <div key={`${product.id}-${index}`} className="flex items-center gap-2.5">
                    {index > 0 && (
                      <span className="text-[1.6rem] font-black text-[var(--ink)]" aria-hidden="true">
                        +
                      </span>
                    )}
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="?"
                      aria-label={`Τιμή για ${product.name}, τεμάχιο ${index + 1}`}
                      value={termValues[index] ?? ''}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (!/^[0-9.,]*$/.test(raw)) return;
                        const next = [...termValues];
                        next[index] = raw;
                        setTermValues(next);
                        setSolved(false);
                      }}
                      className="min-h-[64px] w-[104px] rounded-xl border-2 border-[var(--brand)] bg-white px-3 py-2 text-center text-[1.4rem] font-black tabular-nums text-[var(--brand-dark)]"
                    />
                  </div>
                ))}
                <span className="text-[1.6rem] font-black text-[var(--ink)]" aria-hidden="true">
                  =
                </span>
                <input
                  id="totalAnswer"
                  type="text"
                  inputMode="decimal"
                  placeholder="?"
                  aria-label="Συνολικό κόστος σε ευρώ"
                  value={answerValue}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (!/^[0-9.,]*$/.test(raw)) return;
                    setAnswerValue(raw);
                    setSolved(false);
                  }}
                  className="min-h-[64px] w-[114px] rounded-xl border-2 border-[var(--brand)] bg-white px-3 py-2 text-center text-[1.4rem] font-black tabular-nums text-[var(--brand-dark)]"
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCheckTotal}
              className="min-h-[48px] rounded-xl bg-[var(--brand)] px-5 py-2.5 font-black text-white shadow-[0_7px_15px_rgba(66,99,235,0.2)] transition hover:bg-[var(--brand-dark)]"
            >
              Έλεγχος απάντησης
            </button>

            {solved && (
              <button
                type="button"
                onClick={onContinueToPayment}
                className="min-h-[48px] rounded-xl bg-[var(--success)] px-5 py-2.5 font-black text-white shadow-[0_7px_15px_rgba(21,128,61,0.2)] transition hover:bg-[#166534]"
              >
                Συνέχεια στην πληρωμή
              </button>
            )}
          </div>

          <p
            aria-live="polite"
            className={`mt-3.5 min-h-[1.5em] font-extrabold ${
              feedback ? (feedback.good ? 'text-[var(--success)]' : 'text-[#c2410c]') : ''
            }`}
          >
            {feedback?.message ?? ''}
          </p>

          {hintVisible && (
            <div className="mt-2">
              <button
                type="button"
                onClick={handleShowNextHint}
                disabled={hintIndex >= HINTS.total.length}
                className="min-h-[46px] rounded-xl border border-[var(--line)] bg-[#f0f2f8] px-4 py-2 font-black text-[var(--ink)] transition hover:bg-[#e5e8f0] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Χρειάζομαι βοήθεια
              </button>
              {hintShownText && (
                <p
                  aria-live="polite"
                  className="mt-2.5 rounded-lg border border-[var(--warn-border)] bg-[var(--warn-bg)] px-3.5 py-2.5 font-extrabold text-[var(--warn-text)]"
                >
                  {hintShownText}
                </p>
              )}
            </div>
          )}
        </div>
      </section>
    );
  }
);
