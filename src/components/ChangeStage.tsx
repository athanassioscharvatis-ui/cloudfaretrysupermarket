import { forwardRef, useEffect, useRef, useState, type DragEvent } from 'react';
import {
  DEFAULT_CASHIER_ALLOWED_CENTS,
  formatEuro,
  fromCents,
  HINTS,
  parseEuroInput,
  toCents,
} from '../data/products';
import type {
  CashierAllowedCents,
  FeedbackState,
  Operation,
} from '../types/supermarket';
import { MathVisualAid } from './MathVisualAid';
import { SpeakButton } from './SpeakButton';
import {
  type ArithmeticLayoutMode,
  VerticalEuroHeader,
  VerticalEuroRow,
  VerticalEuroSlotRow,
} from './VerticalEuroRow';

type ChangeTermId = 'paid' | 'cost';

interface ChangeStageProps {
  isActive?: boolean;
  paid: number;
  total: number;
  cashierAllowedCents?: CashierAllowedCents;
  onBackToPayment: () => void;
  onContinueToCashier: () => void;
  onCompleteSuccess: () => void;
}

export const ChangeStage = forwardRef<HTMLHeadingElement, ChangeStageProps>(
  function ChangeStage(
    {
      isActive = true,
      paid,
      total,
      cashierAllowedCents = DEFAULT_CASHIER_ALLOWED_CENTS,
      onBackToPayment,
      onContinueToCashier,
      onCompleteSuccess,
    },
    headingRef
  ) {
    const change = fromCents(Math.max(0, toCents(paid) - toCents(total)));
    const changeCents = toCents(change);
    const resetKey = `${toCents(paid)}:${toCents(total)}`;

    const [changeOperation, setChangeOperation] = useState<Operation>(null);
    const [placedSlots, setPlacedSlots] = useState<[ChangeTermId | null, ChangeTermId | null]>([
      null,
      null,
    ]);
    const [draggedTerm, setDraggedTerm] = useState<ChangeTermId | null>(null);
    const [dragOverSlotIdx, setDragOverSlotIdx] = useState<number | null>(null);
    const [answerInput, setAnswerInput] = useState('');
    const [changeFeedback, setChangeFeedback] = useState<FeedbackState | null>(null);
    const [hintVisible, setHintVisible] = useState(false);
    const [hintIndex, setHintIndex] = useState(0);
    const [hintShownText, setHintShownText] = useState('');
    const [layoutMode, setLayoutMode] = useState<ArithmeticLayoutMode>('horizontal');
    const [equationSolved, setEquationSolved] = useState(false);
    const autoAdvanceTimerRef = useRef<number | null>(null);
    const prevResetKeyRef = useRef(resetKey);

    const clearAutoAdvance = () => {
      if (autoAdvanceTimerRef.current !== null) {
        window.clearTimeout(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;
      }
    };

    useEffect(() => clearAutoAdvance, []);

    useEffect(() => {
      if (!isActive) {
        clearAutoAdvance();
      }
    }, [isActive]);

    useEffect(() => {
      if (prevResetKeyRef.current === resetKey) return;
      prevResetKeyRef.current = resetKey;
      clearAutoAdvance();
      setChangeOperation(null);
      setPlacedSlots([null, null]);
      setDraggedTerm(null);
      setDragOverSlotIdx(null);
      setAnswerInput('');
      setChangeFeedback(null);
      setHintVisible(false);
      setHintIndex(0);
      setHintShownText('');
      setEquationSolved(false);
    }, [resetKey]);

    const resetHints = () => {
      setHintVisible(false);
      setHintIndex(0);
      setHintShownText('');
    };

    const handleSelectOperation = (op: 'add' | 'subtract') => {
      setChangeOperation(op);
      setEquationSolved(false);

      if (op === 'subtract') {
        resetHints();
        setPlacedSlots([null, null]);
        setDraggedTerm(null);
        setDragOverSlotIdx(null);
        setAnswerInput('');
        setChangeFeedback({
          message: 'Σωστά. Βάλε τα δύο ποσά στη σωστή σειρά και γράψε τα ρέστα.',
          good: true,
        });
      } else {
        setHintVisible(true);
        setChangeFeedback({
          message:
            'Δοκίμασε ξανά. Για να βρεις τα ρέστα, αφαίρεσε το κόστος από τα χρήματα που πλήρωσες.',
          good: false,
        });
      }
    };

    const placeTermInFirstEmptySlot = (termId: ChangeTermId) => {
      setPlacedSlots((prev) => {
        if (prev[0] === termId || prev[1] === termId) return prev;
        if (prev[0] === null) return [termId, prev[1]];
        if (prev[1] === null) return [prev[0], termId];
        return prev;
      });
      setEquationSolved(false);
      setChangeFeedback((prev) => (prev && !prev.good ? null : prev));
    };

    const placeTermInSlot = (termId: ChangeTermId, targetSlotIdx: 0 | 1) => {
      setPlacedSlots((prev) => {
        const next: [ChangeTermId | null, ChangeTermId | null] = [
          prev[0] === termId ? null : prev[0],
          prev[1] === termId ? null : prev[1],
        ];
        next[targetSlotIdx] = termId;
        return next;
      });
      setEquationSolved(false);
      setChangeFeedback((prev) => (prev && !prev.good ? null : prev));
    };

    const removeTermFromSlot = (slotIdx: 0 | 1) => {
      setPlacedSlots((prev) => {
        if (prev[slotIdx] === null) return prev;
        const next: [ChangeTermId | null, ChangeTermId | null] = [...prev] as [
          ChangeTermId | null,
          ChangeTermId | null,
        ];
        next[slotIdx] = null;
        return next;
      });
      setEquationSolved(false);
      setChangeFeedback((prev) => (prev && !prev.good ? null : prev));
    };

    const handleClearSlots = () => {
      setPlacedSlots([null, null]);
      setEquationSolved(false);
      setChangeFeedback((prev) => (prev && !prev.good ? null : prev));
    };

    const handleSlotDragOver = (e: DragEvent<HTMLButtonElement>, slotIdx: number) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (dragOverSlotIdx !== slotIdx) {
        setDragOverSlotIdx(slotIdx);
      }
    };

    const handleSlotDrop = (e: DragEvent<HTMLButtonElement>, slotIdx: 0 | 1) => {
      e.preventDefault();
      const raw = e.dataTransfer.getData('text/plain');
      const term = raw === 'paid' || raw === 'cost' ? raw : draggedTerm;
      setDragOverSlotIdx(null);
      setDraggedTerm(null);
      if (term === 'paid' || term === 'cost') {
        placeTermInSlot(term, slotIdx);
      }
    };

    const handleShowNextHint = () => {
      const hints = HINTS.change;
      const idx = Math.min(hintIndex, hints.length - 1);
      setHintShownText(hints[idx]);
      setHintIndex((prev) => prev + 1);
    };

    const handleCheckChangeEquation = () => {
      if (!changeOperation) {
        setChangeFeedback({
          message: 'Πρώτα διάλεξε ποια πράξη χρειάζεται.',
          good: false,
        });
        return;
      }

      if (changeOperation !== 'subtract') {
        setHintVisible(true);
        setChangeFeedback({
          message: 'Σκέψου ξανά: για τα ρέστα βρίσκουμε τη διαφορά.',
          good: false,
        });
        return;
      }

      if (placedSlots[0] === null || placedSlots[1] === null) {
        setHintVisible(true);
        setChangeFeedback({
          message:
            'Βάλε πρώτα τα δύο ποσά (Πλήρωσες και Κόστος αγοράς) στα κουτάκια της αφαίρεσης.',
          good: false,
        });
        return;
      }

      if (toCents(paid) > toCents(total) && (placedSlots[0] !== 'paid' || placedSlots[1] !== 'cost')) {
        setHintVisible(true);
        setChangeFeedback({
          message:
            'Στην αφαίρεση βάζουμε πρώτα το μεγαλύτερο ποσό (Πλήρωσες) και μετά αφαιρούμε το Κόστος αγοράς.',
          good: false,
        });
        return;
      }

      const parsedAnswer = parseEuroInput(answerInput);

      if (parsedAnswer === null) {
        setChangeFeedback({
          message: 'Γράψε τα ρέστα σε ευρώ (π.χ. 3 ή 1,50).',
          good: false,
        });
        return;
      }

      if (toCents(parsedAnswer) !== changeCents) {
        setHintVisible(true);
        setChangeFeedback({
          message:
            'Έβαλες σωστά τα ποσά, αλλά τα ρέστα δεν είναι ακόμη σωστά. Αφαίρεσε ξανά και δοκίμασε.',
          good: false,
        });
        return;
      }

      clearAutoAdvance();
      resetHints();
      setEquationSolved(true);
      setChangeFeedback({
        message:
          changeCents === 0
            ? 'Σωστά! Τα ρέστα είναι 0 €. Ολοκληρώνουμε την αγορά...'
            : 'Σωστά! Προχωράμε στον έλεγχο ταμία...',
        good: true,
      });
      autoAdvanceTimerRef.current = window.setTimeout(() => {
        autoAdvanceTimerRef.current = null;
        if (changeCents === 0) {
          onCompleteSuccess();
        } else {
          onContinueToCashier();
        }
      }, 1100);
    };

    const termCards: Array<{ id: ChangeTermId; icon: string; label: string; amount: number }> = [
      { id: 'paid', icon: '💳', label: 'Πλήρωσες', amount: paid },
      { id: 'cost', icon: '🧾', label: 'Κόστος αγοράς', amount: total },
    ];
    const termById: Record<ChangeTermId, { icon: string; label: string; amount: number }> = {
      paid: termCards[0],
      cost: termCards[1],
    };
    const anyPlaced = placedSlots[0] !== null || placedSlots[1] !== null;

    const anyCentsSelected =
      cashierAllowedCents[0.1] || cashierAllowedCents[0.2] || cashierAllowedCents[0.5];

    return (
      <section id="changeStage" className="stage stage-focus-enter">
        <div className="surface-shadow mb-5 flex flex-col items-start justify-between gap-4 rounded-[1.25rem] border border-[var(--line)] bg-[var(--surface)] px-5 py-4 shadow-[0_10px_28px_rgba(38,49,88,0.06)] sm:flex-row sm:items-center sm:px-6">
          <div>
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="mb-1 text-[clamp(1.35rem,1.2rem+1.2vw,2.15rem)] font-black tracking-[-0.035em] [text-wrap:balance]"
            >
              4. Υπολόγισε τα ρέστα
            </h2>
            <p className="m-0 font-semibold text-[#178105]">
              Κάνε τη σωστή πράξη για να βρεις τα ρέστα.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              clearAutoAdvance();
              onBackToPayment();
            }}
            aria-label="Επιστροφή στην πληρωμή χωρίς να χαθεί η επιλογή χρημάτων"
            className="min-h-[2.875rem] w-full shrink-0 rounded-xl border border-[var(--line)] bg-[#f8faff] px-4 py-2 text-center text-[0.94rem] font-black text-[var(--brand-dark)] shadow-[0_2px_6px_rgba(38,49,88,0.05)] transition hover:border-[var(--brand)]/40 hover:bg-[var(--brand-soft)] sm:w-auto"
          >
            ← Πίσω στην πληρωμή
          </button>
        </div>

        <div className="@container surface-shadow focus-panel mx-auto max-w-[48rem] rounded-[1.25rem] border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[0_18px_50px_rgba(38,49,88,0.09)] sm:p-7">
          <details className="mb-5 rounded-xl border border-[#ddd6fe] bg-[#f7f5ff] px-4 py-3">
            <summary className="cursor-pointer font-black text-[var(--brand-dark)]">
              Δες ένα παράδειγμα
            </summary>
            <p className="mt-2 text-[0.96rem] leading-snug text-[var(--ink)]">
              {anyCentsSelected || changeCents % 100 !== 0 ? (
                cashierAllowedCents[0.5] ? (
                  <>
                    Αν πλήρωσα 10 € και η αγορά κόστισε 7,50 €, αφαιρώ:{' '}
                    <strong>10 € − 7,50 € = 2,50 €</strong> ρέστα (με κέρμα 0,50 €).
                  </>
                ) : cashierAllowedCents[0.2] ? (
                  <>
                    Αν πλήρωσα 10 € και η αγορά κόστισε 6,80 €, αφαιρώ:{' '}
                    <strong>10 € − 6,80 € = 3,20 €</strong> ρέστα (με κέρμα 0,20 €).
                  </>
                ) : (
                  <>
                    Αν πλήρωσα 10 € και η αγορά κόστισε 6,90 €, αφαιρώ:{' '}
                    <strong>10 € − 6,90 € = 3,10 €</strong> ρέστα (με κέρμα 0,10 €).
                  </>
                )
              ) : (
                <>
                  Αν πλήρωσα 10 € και η αγορά κόστισε 7 €, αφαιρώ:{' '}
                  <strong>10 € − 7 € = 3 €</strong> ρέστα.
                </>
              )}
            </p>
          </details>

          <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-[13px] bg-[#f3f5ff] px-4 py-3.5">
              <span className="block text-[0.95rem] text-[var(--muted)]">Πλήρωσες</span>
              <strong className="block text-[1.5rem] font-black tabular-nums text-[var(--brand-dark)]">
                {formatEuro(paid)}
              </strong>
            </div>
            <div className="rounded-[13px] bg-[#f3f5ff] px-4 py-3.5">
              <span className="block text-[0.95rem] text-[var(--muted)]">Κόστος προϊόντων</span>
              <strong className="block text-[1.5rem] font-black tabular-nums text-[var(--brand-dark)]">
                {formatEuro(total)}
              </strong>
            </div>
          </div>

          <MathVisualAid mode="subtract" paid={paid} total={total} />

          <h3 className="mb-3 text-[1.15rem] font-black">
            Ποια πράξη χρειάζεται για να βρεις τα ρέστα;
          </h3>
          <div className="mb-5 grid grid-cols-1 gap-3 @min-[24rem]:grid-cols-2">
            <button
              type="button"
              aria-pressed={changeOperation === 'add'}
              onClick={() => handleSelectOperation('add')}
              className={`min-h-[3.25rem] w-full rounded-xl border-2 bg-[#32a46d] px-4 py-2.5 font-black text-white transition hover:brightness-95 ${
                changeOperation === 'add'
                  ? 'border-[#0f172a] ring-4 ring-[#32a46d]/35 shadow-md'
                  : 'border-[#247a50]'
              }`}
            >
              ＋ Πρόσθεση
            </button>
            <button
              type="button"
              aria-pressed={changeOperation === 'subtract'}
              onClick={() => handleSelectOperation('subtract')}
              className={`min-h-[3.25rem] w-full rounded-xl border-2 bg-[#de7b7b] px-4 py-2.5 font-black text-white transition hover:brightness-95 ${
                changeOperation === 'subtract'
                  ? 'border-[#0f172a] ring-4 ring-[#de7b7b]/35 shadow-md'
                  : 'border-[#b95b5b]'
              }`}
            >
              − Αφαίρεση
            </button>
          </div>

          {changeOperation === 'subtract' && (
            <div className="mb-4">
              <div className="mb-4 rounded-2xl border border-[#c9d3f8] bg-[#f4f7ff] p-3.5 sm:p-4">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <p className="m-0 text-[0.94rem] font-extrabold text-[var(--ink)]">
                    1. Σύρε ή πάτησε τα δύο ποσά για να τα βάλεις στη σωστή σειρά:
                  </p>
                  {anyPlaced && (
                    <button
                      type="button"
                      onClick={handleClearSlots}
                      className="min-h-[2.25rem] rounded-lg border border-[var(--line)] bg-white px-2.5 py-1 text-[0.8rem] font-black text-[var(--muted)] transition hover:bg-[#eef1f8]"
                    >
                      ↺ Άδειασε κουτάκια
                    </button>
                  )}
                </div>

                <div
                  className="grid grid-cols-1 gap-2.5 @min-[24rem]:grid-cols-2"
                  aria-label="Ποσά για τοποθέτηση στην αφαίρεση"
                >
                  {termCards.map((card) => {
                    const isPlaced = placedSlots[0] === card.id || placedSlots[1] === card.id;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        disabled={isPlaced}
                        draggable={!isPlaced}
                        onDragStart={(e) => {
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', card.id);
                          setDraggedTerm(card.id);
                        }}
                        onDragEnd={() => {
                          setDraggedTerm(null);
                          setDragOverSlotIdx(null);
                        }}
                        onClick={() => placeTermInFirstEmptySlot(card.id)}
                        aria-label={
                          isPlaced
                            ? `${card.label} (${formatEuro(card.amount)}) — τοποθετήθηκε`
                            : `Τοποθέτησε ${card.label} (${formatEuro(card.amount)}) στην αφαίρεση`
                        }
                        className={`flex min-h-[3.75rem] w-full items-center gap-2.5 rounded-xl border-2 px-3.5 py-2 text-left transition ${
                          isPlaced
                            ? 'cursor-default border-dashed border-[#cbd5e1] bg-white/55 opacity-50'
                            : 'cursor-grab border-[var(--brand)] bg-white shadow-[0_3px_10px_rgba(30,64,175,0.1)] hover:-translate-y-0.5 hover:bg-[var(--brand-soft)] active:cursor-grabbing'
                        }`}
                      >
                        <span aria-hidden="true" className="text-[1.2rem]">
                          {card.icon}
                        </span>
                        <div className="flex flex-col leading-tight">
                          <span className="text-[0.86rem] font-black text-[var(--ink)]">
                            {card.label}
                          </span>
                          <span className="text-[1rem] font-black tabular-nums text-[var(--brand-dark)]">
                            {isPlaced ? '✓ Μπήκε' : formatEuro(card.amount)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
                <label
                  htmlFor="changeAnswer"
                  className="block font-extrabold text-[var(--ink)]"
                >
                  2. Αφαίρεσε και γράψε τα ρέστα:
                </label>

                <div
                  role="group"
                  aria-label="Διάταξη πράξης"
                  className="inline-flex flex-wrap rounded-xl border border-[var(--line)] bg-[#f3f5fc] p-1"
                >
                  <button
                    type="button"
                    aria-pressed={layoutMode === 'horizontal'}
                    onClick={() => setLayoutMode('horizontal')}
                    className={`min-h-[2.375rem] rounded-lg px-3 py-1 text-[0.84rem] font-black transition ${
                      layoutMode === 'horizontal'
                        ? 'bg-white text-[var(--brand-dark)] shadow-[0_2px_6px_rgba(38,49,88,0.08)]'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    ↔ Οριζόντια
                  </button>
                  <button
                    type="button"
                    aria-pressed={layoutMode === 'vertical'}
                    onClick={() => setLayoutMode('vertical')}
                    className={`min-h-[2.375rem] rounded-lg px-3 py-1 text-[0.84rem] font-black transition ${
                      layoutMode === 'vertical'
                        ? 'bg-white text-[var(--brand-dark)] shadow-[0_2px_6px_rgba(38,49,88,0.08)]'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    ↕ Κάθετη πράξη
                  </button>
                </div>
              </div>

              {layoutMode === 'horizontal' ? (
                <div
                  className="flex flex-wrap items-center gap-2.5"
                  aria-label="Πράξη για τα ρέστα"
                >
                  {([0, 1] as const).map((slotIdx) => {
                    const placedId = placedSlots[slotIdx];
                    const placedCard = placedId ? termById[placedId] : undefined;
                    const isDragOver = dragOverSlotIdx === slotIdx;

                    return (
                      <div key={`change-slot-${slotIdx}`} className="flex items-center gap-2.5">
                        {slotIdx === 1 && (
                          <span
                            className="text-[1.6rem] font-black text-[var(--ink)]"
                            aria-hidden="true"
                          >
                            −
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeTermFromSlot(slotIdx)}
                          onDragOver={(e) => handleSlotDragOver(e, slotIdx)}
                          onDragLeave={() =>
                            setDragOverSlotIdx((prev) => (prev === slotIdx ? null : prev))
                          }
                          onDrop={(e) => handleSlotDrop(e, slotIdx)}
                          aria-label={
                            placedCard
                              ? `Θέση ${slotIdx + 1}: ${placedCard.label} ${formatEuro(placedCard.amount)}. Πάτησε για αφαίρεση.`
                              : `Άδεια θέση ${slotIdx + 1}. Σύρε εδώ ένα ποσό.`
                          }
                          title={placedCard ? 'Πάτησε για αφαίρεση' : 'Σύρε εδώ ένα ποσό'}
                          className={`flex min-h-[4.25rem] min-w-[8rem] flex-col items-center justify-center rounded-xl border-2 px-3 py-2 transition ${
                            placedCard
                              ? 'border-[var(--brand)] bg-white text-[var(--brand-dark)] hover:bg-[#eef2ff]'
                              : isDragOver
                                ? 'border-dashed border-[var(--brand)] bg-[var(--brand-soft)] ring-4 ring-[var(--brand)]/20'
                                : 'border-dashed border-[#94a3b8] bg-white/80 text-[#64748b]'
                          }`}
                        >
                          {placedCard ? (
                            <>
                              <span className="text-[0.75rem] font-extrabold text-[var(--muted)]">
                                {placedCard.label}
                              </span>
                              <span className="text-[1.25rem] font-black leading-tight tabular-nums text-[var(--brand-dark)]">
                                {formatEuro(placedCard.amount)}
                              </span>
                            </>
                          ) : (
                            <span className="text-[0.95rem] font-extrabold">
                              {isDragOver ? 'Άφησέ το!' : '? Σύρε εδώ'}
                            </span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                  <div className="flex shrink-0 items-center gap-2.5">
                    <span className="text-[1.6rem] font-black text-[var(--ink)]" aria-hidden="true">
                      =
                    </span>
                    <input
                      id="changeAnswer"
                      type="text"
                      inputMode="decimal"
                      placeholder="?"
                      aria-label="Ρέστα σε ευρώ"
                      value={answerInput}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (!/^[0-9.,]*$/.test(raw)) return;
                        setAnswerInput(raw);
                        setEquationSolved(false);
                        setChangeFeedback((prev) => (prev && !prev.good ? null : prev));
                      }}
                      className="min-h-[4.25rem] w-[7.25rem] rounded-xl border-2 border-[var(--brand)] bg-white px-3 py-2 text-center text-[1.4rem] font-black tabular-nums text-[var(--brand-dark)]"
                    />
                    <span className="text-[1.4rem] font-black text-[var(--ink)]">€</span>
                  </div>
                </div>
              ) : (
                <div
                  className="rounded-2xl border border-[#c9d3f8] bg-[#f8faff] p-4 sm:p-5"
                  aria-label="Κάθετη αφαίρεση για τα ρέστα"
                >
                  <VerticalEuroHeader />

                  <div className="divide-y divide-dashed divide-[#e2e8f0]">
                    {([0, 1] as const).map((slotIdx) => {
                      const placedId = placedSlots[slotIdx];
                      const placedCard = placedId ? termById[placedId] : undefined;
                      const amountCents = placedCard ? toCents(placedCard.amount) : 0;
                      const eurosText = placedCard
                        ? String(Math.floor(amountCents / 100))
                        : '';
                      const centsText = placedCard
                        ? String(amountCents % 100).padStart(2, '0')
                        : '';

                      return (
                        <VerticalEuroSlotRow
                          key={`vchange-slot-${slotIdx}`}
                          operator={slotIdx === 1 ? '−' : undefined}
                          label={
                            placedCard ? (
                              <span className="truncate">{placedCard.label}</span>
                            ) : (
                              <span className="text-[var(--muted)]">
                                {slotIdx === 0 ? 'Πάνω (μεγαλύτερο)' : 'Κάτω (αφαιρώ)'}
                              </span>
                            )
                          }
                          eurosText={eurosText}
                          centsText={centsText}
                          isFilled={Boolean(placedCard)}
                          isDragOver={dragOverSlotIdx === slotIdx}
                          emptyAriaLabel={`Άδεια θέση ${slotIdx + 1}. Σύρε εδώ ένα ποσό.`}
                          filledAriaLabel={
                            placedCard
                              ? `Θέση ${slotIdx + 1}: ${placedCard.label} ${formatEuro(placedCard.amount)}. Πάτησε για αφαίρεση.`
                              : ''
                          }
                          onClickSlot={() => removeTermFromSlot(slotIdx)}
                          onDragOverSlot={(e) => handleSlotDragOver(e, slotIdx)}
                          onDragLeaveSlot={() =>
                            setDragOverSlotIdx((prev) => (prev === slotIdx ? null : prev))
                          }
                          onDropSlot={(e) => handleSlotDrop(e, slotIdx)}
                        />
                      );
                    })}
                  </div>

                  <div className="my-1.5 border-t-[3px] border-[var(--ink)]" aria-hidden="true" />

                  <VerticalEuroRow
                    eurosId="changeAnswer"
                    operator="="
                    isResult
                    label={<span className="text-[1rem] font-black text-[var(--success)]">Ρέστα</span>}
                    value={answerInput}
                    onChange={(nextVal) => {
                      setAnswerInput(nextVal);
                      setEquationSolved(false);
                      setChangeFeedback((prev) => (prev && !prev.good ? null : prev));
                    }}
                    eurosAriaLabel="Ρέστα — Ευρώ"
                    centsAriaLabel="Ρέστα — Λεπτά"
                  />

                  <p className="mt-2.5 mb-0 text-[0.8rem] font-semibold text-[var(--muted)]">
                    Ξεκίνα αφαιρώντας πρώτα τα λεπτά (δεξιά) και μετά τα ευρώ (αριστερά). Αν δεν έχει λεπτά, άφησε το δεξί κουτάκι κενό ή γράψε 00.
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCheckChangeEquation}
              className="min-h-[3rem] w-full rounded-xl bg-[var(--brand)] px-5 py-2.5 font-black text-white shadow-[0_7px_15px_rgba(66,99,235,0.2)] transition hover:bg-[var(--brand-dark)] @min-[24rem]:w-auto"
            >
              Έλεγχος απάντησης
            </button>

            {equationSolved && changeCents > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearAutoAdvance();
                  onContinueToCashier();
                }}
                className="min-h-[3rem] w-full rounded-xl bg-[var(--success)] px-5 py-2.5 font-black text-white shadow-[0_7px_15px_rgba(21,128,61,0.2)] transition hover:bg-[#166534] @min-[24rem]:w-auto"
              >
                Συνέχεια στον έλεγχο ταμία →
              </button>
            )}

            {equationSolved && changeCents === 0 && (
              <button
                type="button"
                onClick={() => {
                  clearAutoAdvance();
                  onCompleteSuccess();
                }}
                className="min-h-[3rem] w-full rounded-xl bg-[var(--success)] px-5 py-2.5 font-black text-white shadow-[0_7px_15px_rgba(21,128,61,0.2)] transition hover:bg-[#166534] @min-[24rem]:w-auto"
              >
                Ολοκλήρωση αγοράς
              </button>
            )}
          </div>

          <div
            aria-live="polite"
            className={`mt-3.5 flex min-h-[1.5em] items-center justify-between gap-2 font-extrabold ${
              changeFeedback
                ? changeFeedback.good
                  ? 'text-[var(--success)]'
                  : 'text-[#c2410c]'
                : ''
            }`}
          >
            <span>{changeFeedback?.message ?? ''}</span>
            {changeFeedback?.message && <SpeakButton text={changeFeedback.message} />}
          </div>

          {hintVisible && (
            <div className="mt-2">
              <button
                type="button"
                onClick={handleShowNextHint}
                disabled={hintIndex >= HINTS.change.length}
                className="min-h-[2.875rem] rounded-xl border border-[var(--line)] bg-[#f0f2f8] px-4 py-2 font-black text-[var(--ink)] transition hover:bg-[#e5e8f0] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Χρειάζομαι βοήθεια
              </button>
              {hintShownText && (
                <div
                  aria-live="polite"
                  className="mt-2.5 flex items-start justify-between gap-2 rounded-lg border border-[var(--warn-border)] bg-[var(--warn-bg)] px-3.5 py-2.5 font-extrabold text-[var(--warn-text)]"
                >
                  <span>{hintShownText}</span>
                  <SpeakButton text={hintShownText} />
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    );
  }
);
