import { forwardRef, useEffect, useRef, useState, type DragEvent } from 'react';
import {
  buildCashierChangeOffer,
  CENT_DENOMINATIONS,
  DEFAULT_CASHIER_ALLOWED_CENTS,
  formatEuro,
  fromCents,
  getDenominationSpeechLabel,
  HINTS,
  parseEuroInput,
  toCents,
  type CashierOffer,
  type CashierScenario,
} from '../data/products';
import type {
  CashierAllowedCents,
  CashierFirstOfferMode,
  FeedbackState,
} from '../types/supermarket';
import { EuroVisual } from './EuroVisual';
import { SpeakButton } from './SpeakButton';
import {
  type ArithmeticLayoutMode,
  VerticalEuroHeader,
  VerticalEuroRow,
  VerticalEuroSlotRow,
} from './VerticalEuroRow';

interface CashierStageProps {
  paid: number;
  total: number;
  cashierFirstOfferMode?: CashierFirstOfferMode;
  cashierAllowedCents?: CashierAllowedCents;
  onBackToChange: () => void;
  onCompleteSuccess: () => void;
}

export const CashierStage = forwardRef<HTMLHeadingElement, CashierStageProps>(
  function CashierStage(
    {
      paid,
      total,
      cashierFirstOfferMode = 'random',
      cashierAllowedCents = DEFAULT_CASHIER_ALLOWED_CENTS,
      onBackToChange,
      onCompleteSuccess,
    },
    headingRef
  ) {
    const change = fromCents(Math.max(0, toCents(paid) - toCents(total)));

    const [cashierOffer, setCashierOffer] = useState<CashierOffer>(() =>
      buildCashierChangeOffer(change, {
        forceScenario:
          cashierFirstOfferMode === 'random' ? undefined : cashierFirstOfferMode,
        allowedCents: cashierAllowedCents,
      })
    );
    const [countSlots, setCountSlots] = useState<Array<number | null>>(() =>
      cashierOffer.items.map(() => null)
    );
    const [draggedSourceIdx, setDraggedSourceIdx] = useState<number | null>(null);
    const [dragOverSlotIdx, setDragOverSlotIdx] = useState<number | null>(null);
    const [countLayoutMode, setCountLayoutMode] = useState<ArithmeticLayoutMode>('horizontal');
    const [cashierOfferedInput, setCashierOfferedInput] = useState('');
    const [cashierVerdict, setCashierVerdict] = useState<CashierScenario | null>(null);
    const [cashierDiffInput, setCashierDiffInput] = useState('');
    const [cashierFeedback, setCashierFeedback] = useState<FeedbackState | null>(null);
    const [cashierHintVisible, setCashierHintVisible] = useState(false);
    const [cashierHintIndex, setCashierHintIndex] = useState(0);
    const [cashierHintText, setCashierHintText] = useState('');
    const [cashierSolved, setCashierSolved] = useState(false);
    const [firstOfferWasExact, setFirstOfferWasExact] = useState(
      () => cashierOffer.scenario === 'exact'
    );
    const [usedOfferedTotals, setUsedOfferedTotals] = useState<number[]>(() => [
      cashierOffer.offeredTotal,
    ]);

    const needsCounting = cashierOffer.items.length > 1;

    const resetOfferState = (offer: CashierOffer) => {
      setCashierOffer(offer);
      setCountSlots(offer.items.map(() => null));
      setDraggedSourceIdx(null);
      setDragOverSlotIdx(null);
      setCashierOfferedInput('');
      setCashierVerdict(null);
      setCashierDiffInput('');
      setCashierFeedback(null);
      setCashierHintVisible(false);
      setCashierHintIndex(0);
      setCashierHintText('');
      setCashierSolved(false);
    };

    const allowedCentsKey = CENT_DENOMINATIONS.map((d) =>
      cashierAllowedCents[d] ? '1' : '0'
    ).join('');
    const offerKey = `${toCents(change)}|${cashierFirstOfferMode}|${allowedCentsKey}`;
    const prevOfferKeyRef = useRef(offerKey);

    useEffect(() => {
      if (prevOfferKeyRef.current === offerKey) return;
      prevOfferKeyRef.current = offerKey;
      const nextOffer = buildCashierChangeOffer(change, {
        forceScenario:
          cashierFirstOfferMode === 'random' ? undefined : cashierFirstOfferMode,
        allowedCents: cashierAllowedCents,
      });
      setFirstOfferWasExact(nextOffer.scenario === 'exact');
      setUsedOfferedTotals([nextOffer.offeredTotal]);
      resetOfferState(nextOffer);
    }, [offerKey, change, cashierFirstOfferMode, cashierAllowedCents]);

    const placeItemInFirstEmptySlot = (sourceIdx: number) => {
      setCountSlots((prev) => {
        if (prev.includes(sourceIdx)) return prev;
        const emptyIdx = prev.findIndex((slot) => slot === null);
        if (emptyIdx === -1) return prev;
        const next = [...prev];
        next[emptyIdx] = sourceIdx;
        return next;
      });
      setCashierSolved(false);
      setCashierFeedback((prev) => (prev && !prev.good ? null : prev));
    };

    const placeItemInSlot = (sourceIdx: number, targetSlotIdx: number) => {
      setCountSlots((prev) => {
        const next = prev.map((val) => (val === sourceIdx ? null : val));
        next[targetSlotIdx] = sourceIdx;
        return next;
      });
      setCashierSolved(false);
      setCashierFeedback((prev) => (prev && !prev.good ? null : prev));
    };

    const removeFromSlot = (slotIdx: number) => {
      setCountSlots((prev) => {
        if (prev[slotIdx] === null) return prev;
        const next = [...prev];
        next[slotIdx] = null;
        return next;
      });
      setCashierSolved(false);
      setCashierFeedback((prev) => (prev && !prev.good ? null : prev));
    };

    const handleClearSlots = () => {
      setCountSlots(cashierOffer.items.map(() => null));
      setCashierSolved(false);
      setCashierFeedback((prev) => (prev && !prev.good ? null : prev));
    };

    const handleSlotDragOver = (e: DragEvent<HTMLButtonElement>, slotIdx: number) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (dragOverSlotIdx !== slotIdx) {
        setDragOverSlotIdx(slotIdx);
      }
    };

    const handleSlotDrop = (e: DragEvent<HTMLButtonElement>, slotIdx: number) => {
      e.preventDefault();
      const raw = e.dataTransfer.getData('text/plain');
      const parsed = raw !== '' ? Number(raw) : draggedSourceIdx;
      setDragOverSlotIdx(null);
      setDraggedSourceIdx(null);
      if (
        typeof parsed === 'number' &&
        Number.isInteger(parsed) &&
        parsed >= 0 &&
        parsed < cashierOffer.items.length
      ) {
        placeItemInSlot(parsed, slotIdx);
      }
    };

    const handleSelectVerdict = (verdict: CashierScenario) => {
      setCashierVerdict(verdict);
      setCashierFeedback(null);
      setCashierSolved(false);
      if (verdict === 'exact') {
        setCashierDiffInput('');
      }
    };

    const handleShowCashierHint = () => {
      const hints = HINTS.cashierCheck;
      const idx = Math.min(cashierHintIndex, hints.length - 1);
      setCashierHintText(hints[idx]);
      setCashierHintIndex((prev) => prev + 1);
    };

    const handleCheckCashierOffer = () => {
      if (needsCounting) {
        if (countSlots.some((slot) => slot === null)) {
          setCashierHintVisible(true);
          setCashierFeedback({
            message:
              'Βάλε πρώτα όλα τα νομίσματα και χαρτονομίσματα του ταμία στα κουτάκια (σύρε ή πάτησε πάνω τους).',
            good: false,
          });
          setCashierSolved(false);
          return;
        }

        const parsedOffered = parseEuroInput(cashierOfferedInput);
        if (parsedOffered === null) {
          setCashierHintVisible(true);
          setCashierFeedback({
            message: 'Γράψε πρώτα πόσα € σου έδωσε ο ταμίας (π.χ. 3 ή 2,50).',
            good: false,
          });
          setCashierSolved(false);
          return;
        }

        if (toCents(parsedOffered) !== toCents(cashierOffer.offeredTotal)) {
          setCashierHintVisible(true);
          setCashierFeedback({
            message:
              'Έλεγξε ξανά το μέτρημα. Πρόσθεσε τα χρήματα που έβαλες στα κουτάκια και γράψε το σωστό σύνολο.',
            good: false,
          });
          setCashierSolved(false);
          return;
        }
      }

      if (!cashierVerdict) {
        setCashierFeedback({
          message: 'Διάλεξε αν τα ρέστα είναι σωστά, λιγότερα ή περισσότερα.',
          good: false,
        });
        setCashierSolved(false);
        return;
      }

      if (cashierVerdict !== cashierOffer.scenario) {
        setCashierHintVisible(true);
        setCashierFeedback({
          message: `Σύγκρινε τα ${formatEuro(cashierOffer.offeredTotal)} που σου έδωσε με τα ${formatEuro(change)} που έπρεπε να πάρεις.`,
          good: false,
        });
        setCashierSolved(false);
        return;
      }

      if (cashierOffer.scenario !== 'exact') {
        const parsedDiff = parseEuroInput(cashierDiffInput);
        if (parsedDiff === null) {
          setCashierHintVisible(true);
          setCashierFeedback({
            message:
              cashierOffer.scenario === 'less'
                ? 'Συμπλήρωσε πόσα € λείπουν από τα ρέστα (π.χ. 1 ή 0,50).'
                : 'Συμπλήρωσε πόσα € περισσεύουν από τα ρέστα (π.χ. 1 ή 0,50).',
            good: false,
          });
          setCashierSolved(false);
          return;
        }

        if (toCents(parsedDiff) !== toCents(cashierOffer.diff)) {
          setCashierHintVisible(true);
          setCashierFeedback({
            message: `Βρες τη διαφορά ανάμεσα στα ${formatEuro(change)} (σωστά ρέστα) και στα ${formatEuro(cashierOffer.offeredTotal)} (ποσό ταμία).`,
            good: false,
          });
          setCashierSolved(false);
          return;
        }
      }

      setCashierHintVisible(false);
      setCashierSolved(true);
      if (cashierOffer.scenario === 'exact') {
        setCashierFeedback({
          message: `Μπράβο! Έλεγξες σωστά ότι ο ταμίας σού έδωσε ακριβώς ${formatEuro(change)}.`,
          good: true,
        });
      } else if (cashierOffer.scenario === 'less') {
        setCashierFeedback({
          message: `Μπράβο! Κατάλαβες ότι ο ταμίας σού έδωσε ${formatEuro(cashierOffer.offeredTotal)} αντί για ${formatEuro(change)} — λείπουν ${formatEuro(cashierOffer.diff)}.`,
          good: true,
        });
      } else {
        setCashierFeedback({
          message: `Μπράβο! Κατάλαβες ότι ο ταμίας σού έδωσε ${formatEuro(cashierOffer.offeredTotal)} αντί για ${formatEuro(change)} — περισσεύουν ${formatEuro(cashierOffer.diff)}.`,
          good: true,
        });
      }
    };

    const handleNewCashierTrial = () => {
      const nextOffer = buildCashierChangeOffer(change, {
        excludeExact: firstOfferWasExact,
        excludeTotals: usedOfferedTotals,
        allowedCents: cashierAllowedCents,
      });
      setUsedOfferedTotals((prev) => [...prev, nextOffer.offeredTotal]);
      resetOfferState(nextOffer);
    };

    const placedSet = new Set(countSlots.filter((idx): idx is number => idx !== null));
    const anyPlaced = placedSet.size > 0;
    const cashierInstructionAction = needsCounting
      ? 'Σύρε ή πάτησε κάθε νόμισμα και χαρτονόμισμα που σου έδωσε ο ταμίας για να το βάλεις στα κουτάκια:'
      : cashierOffer.items.length === 1
        ? 'Δες τι σου έδωσε ο ταμίας:'
        : 'Έλεγξε τι σου έδωσε ο ταμίας:';
    const cashierInstructionSpeech = `Έπρεπε να πάρεις ${formatEuro(change)}. ${cashierInstructionAction}`;

    return (
      <section id="cashierStage" className="stage stage-focus-enter">
        <div className="surface-shadow mb-5 flex flex-col items-start justify-between gap-4 rounded-[1.25rem] border border-[var(--line)] bg-[var(--surface)] px-5 py-4 shadow-[0_10px_28px_rgba(38,49,88,0.06)] sm:flex-row sm:items-center sm:px-6">
          <div className="min-w-0">
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="mb-1 text-[clamp(1.35rem,1.2rem+1.2vw,2.15rem)] font-black tracking-[-0.035em] [text-wrap:balance]"
            >
              5. Έλεγξε τα ρέστα του ταμία
            </h2>
            <p className="m-0 font-semibold text-[var(--muted)]">
              Μέτρησε τα χρήματα που σου έδωσε ο ταμίας και έλεγξε αν είναι σωστά.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToChange}
            aria-label="Επιστροφή στον υπολογισμό ρέστων"
            className="min-h-[2.875rem] w-full shrink-0 rounded-xl border border-[var(--line)] bg-[#f8faff] px-4 py-2 text-center text-[0.94rem] font-black text-[var(--brand-dark)] shadow-[0_2px_6px_rgba(38,49,88,0.05)] transition hover:border-[var(--brand)]/40 hover:bg-[var(--brand-soft)] sm:w-auto"
          >
            ← Πίσω στα ρέστα
          </button>
        </div>

        <div className="@container surface-shadow focus-panel mx-auto max-w-[48rem] rounded-[1.25rem] border border-[var(--line)] bg-[var(--surface)] p-4 shadow-[0_18px_50px_rgba(38,49,88,0.09)] sm:p-7">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2.5">
            <p className="m-0 min-w-0 flex-1 text-[var(--muted)]">
              Έπρεπε να πάρεις{' '}
              <strong className="text-[var(--brand-dark)]">{formatEuro(change)}</strong>.{' '}
              {cashierInstructionAction}
            </p>
            <SpeakButton text={cashierInstructionSpeech} label="Άκουσε" autoRead={false} />
          </div>

          {cashierOffer.items.length === 0 ? (
            <div
              className="mb-5 rounded-2xl border border-dashed border-[#c9d3f8] bg-[#f7f9ff] px-4 py-6 text-center"
              aria-label="Χρήματα που έδωσε ο ταμίας: κανένα νόμισμα ή χαρτονόμισμα"
            >
              <p className="m-0 text-[1.15rem] font-black text-[var(--brand-dark)]">
                Ο ταμίας δεν σου έδωσε χρήματα (0 €).
              </p>
            </div>
          ) : cashierOffer.items.length === 1 ? (
            <div
              className="mb-5 flex justify-center rounded-2xl border border-[#dde2ef] bg-[#f7f9ff] p-4"
              aria-label={`Ο ταμίας σου έδωσε ${getDenominationSpeechLabel(cashierOffer.items[0])}`}
            >
              <div className="flex min-h-[10.5rem] w-full max-w-[15rem] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-[#dde2ef] bg-white px-4 py-3 shadow-[0_4px_14px_rgba(38,49,88,0.05)]">
                <div className="flex w-full items-center justify-center rounded-xl bg-white/85 px-2 py-1.5 ring-1 ring-inset ring-slate-200/70">
                  <EuroVisual value={cashierOffer.items[0]} />
                </div>
                <span className="text-[1.4rem] font-black leading-none tabular-nums text-[var(--brand-dark)]">
                  {formatEuro(cashierOffer.items[0])}
                </span>
              </div>
            </div>
          ) : (
            <div
              className="mb-5 grid grid-cols-2 gap-3 rounded-2xl border border-[#dde2ef] bg-[#f7f9ff] p-3.5 @min-[34rem]:grid-cols-3"
              aria-label="Χρήματα που έδωσε ο ταμίας"
            >
              {cashierOffer.items.map((denom, sourceIdx) => {
                const isPlaced = placedSet.has(sourceIdx);
                const speechLabel = getDenominationSpeechLabel(denom);
                return (
                  <button
                    key={`${denom}-${sourceIdx}`}
                    type="button"
                    disabled={isPlaced}
                    draggable={!isPlaced}
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', String(sourceIdx));
                      setDraggedSourceIdx(sourceIdx);
                    }}
                    onDragEnd={() => {
                      setDraggedSourceIdx(null);
                      setDragOverSlotIdx(null);
                    }}
                    onClick={() => placeItemInFirstEmptySlot(sourceIdx)}
                    aria-label={
                      isPlaced
                        ? `${speechLabel} — τοποθετήθηκε στα κουτάκια`
                        : `Τοποθέτησε ${speechLabel} στα κουτάκια`
                    }
                    className={`flex h-full min-h-[10.75rem] flex-col items-center justify-center gap-2 rounded-2xl border-2 px-2.5 py-3 text-center transition ${
                      isPlaced
                        ? 'cursor-default border-dashed border-[#cbd5e1] bg-white/55 opacity-45'
                        : 'cursor-grab border-[#dde2ef] bg-white hover:-translate-y-0.5 hover:border-[var(--brand)] active:cursor-grabbing'
                    }`}
                  >
                    <div className="flex w-full items-center justify-center rounded-xl bg-white/85 px-2 py-1.5 ring-1 ring-inset ring-slate-200/70">
                      <EuroVisual value={denom} />
                    </div>
                    <span className="text-[1.35rem] font-black leading-none tabular-nums text-[var(--brand-dark)]">
                      {formatEuro(denom)}
                    </span>
                    <small
                      className={`text-[0.88rem] font-extrabold leading-tight ${
                        isPlaced ? 'text-[var(--success)]' : 'text-[var(--muted)]'
                      }`}
                    >
                      {isPlaced ? '✓ Στα κουτάκια' : 'Σύρε ή πάτησε'}
                    </small>
                  </button>
                );
              })}
            </div>
          )}

          {needsCounting && (
            <div className="mb-5">
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
                  <label
                    htmlFor="cashierOfferedTotal"
                    className="block font-extrabold text-[var(--ink)]"
                  >
                    1. Πρόσθεσε και γράψε πόσα € σου έδωσε ο ταμίας:
                  </label>

                  <div className="flex flex-wrap items-center gap-2">
                    {anyPlaced && (
                      <button
                        type="button"
                        onClick={handleClearSlots}
                        className="min-h-[2.375rem] rounded-lg border border-[var(--line)] bg-white px-2.5 py-1 text-[0.8rem] font-black text-[var(--muted)] transition hover:bg-[#eef1f8]"
                      >
                        ↺ Άδειασε
                      </button>
                    )}

                    <div
                      role="group"
                      aria-label="Διάταξη μέτρησης"
                      className="inline-flex flex-wrap rounded-xl border border-[var(--line)] bg-[#f3f5fc] p-1"
                    >
                      <button
                        type="button"
                        aria-pressed={countLayoutMode === 'horizontal'}
                        onClick={() => setCountLayoutMode('horizontal')}
                        className={`min-h-[2.375rem] rounded-lg px-3 py-1 text-[0.84rem] font-black transition ${
                          countLayoutMode === 'horizontal'
                            ? 'bg-white text-[var(--brand-dark)] shadow-[0_2px_6px_rgba(38,49,88,0.08)]'
                            : 'text-[var(--muted)] hover:text-[var(--ink)]'
                        }`}
                      >
                        ↔ Οριζόντια
                      </button>
                      <button
                        type="button"
                        aria-pressed={countLayoutMode === 'vertical'}
                        onClick={() => setCountLayoutMode('vertical')}
                        className={`min-h-[2.375rem] rounded-lg px-3 py-1 text-[0.84rem] font-black transition ${
                          countLayoutMode === 'vertical'
                            ? 'bg-white text-[var(--brand-dark)] shadow-[0_2px_6px_rgba(38,49,88,0.08)]'
                            : 'text-[var(--muted)] hover:text-[var(--ink)]'
                        }`}
                      >
                        ↕ Κάθετη πράξη
                      </button>
                    </div>
                  </div>
                </div>

                {countLayoutMode === 'horizontal' ? (
                  <div
                    className="flex flex-wrap items-center gap-2.5"
                    aria-label="Μέτρηση χρημάτων ταμία"
                  >
                    {countSlots.map((sourceIdx, slotIdx) => {
                      const placedDenom =
                        sourceIdx !== null ? cashierOffer.items[sourceIdx] : undefined;
                      const isDragOver = dragOverSlotIdx === slotIdx;

                      return (
                        <div key={`cashier-slot-${slotIdx}`} className="flex items-center gap-2.5">
                          {slotIdx > 0 && (
                            <span
                              className="text-[1.6rem] font-black text-[var(--ink)]"
                              aria-hidden="true"
                            >
                              +
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => removeFromSlot(slotIdx)}
                            onDragOver={(e) => handleSlotDragOver(e, slotIdx)}
                            onDragLeave={() =>
                              setDragOverSlotIdx((prev) => (prev === slotIdx ? null : prev))
                            }
                            onDrop={(e) => handleSlotDrop(e, slotIdx)}
                            aria-label={
                              placedDenom !== undefined
                                ? `Θέση ${slotIdx + 1}: ${getDenominationSpeechLabel(placedDenom)}. Πάτησε για αφαίρεση.`
                                : `Άδεια θέση ${slotIdx + 1}. Σύρε εδώ ένα νόμισμα ή χαρτονόμισμα.`
                            }
                            title={
                              placedDenom !== undefined
                                ? 'Πάτησε για αφαίρεση'
                                : 'Σύρε εδώ ένα νόμισμα'
                            }
                            className={`flex min-h-[4.75rem] min-w-[7.25rem] flex-col items-center justify-center gap-1 rounded-xl border-2 px-2.5 py-2 transition ${
                              placedDenom !== undefined
                                ? 'border-[var(--brand)] bg-white text-[var(--brand-dark)] hover:bg-[#eef2ff]'
                                : isDragOver
                                  ? 'border-dashed border-[var(--brand)] bg-[var(--brand-soft)] ring-4 ring-[var(--brand)]/20'
                                  : 'border-dashed border-[#94a3b8] bg-white/80 text-[#64748b]'
                            }`}
                          >
                            {placedDenom !== undefined ? (
                              <>
                                <div className="w-[5.25rem]">
                                  <EuroVisual value={placedDenom} size="compact" />
                                </div>
                                <span className="text-[1rem] font-black leading-none tabular-nums text-[var(--brand-dark)]">
                                  {formatEuro(placedDenom)}
                                </span>
                              </>
                            ) : (
                              <span className="text-[0.92rem] font-extrabold">
                                {isDragOver ? 'Άφησέ το!' : '? Σύρε εδώ'}
                              </span>
                            )}
                          </button>
                        </div>
                      );
                    })}

                    <div className="flex shrink-0 items-center gap-2.5">
                      <span
                        className="text-[1.6rem] font-black text-[var(--ink)]"
                        aria-hidden="true"
                      >
                        =
                      </span>

                      <input
                        id="cashierOfferedTotal"
                        type="text"
                        inputMode="decimal"
                        placeholder="?"
                        value={cashierOfferedInput}
                        onChange={(e) => {
                          const raw = e.target.value;
                          if (!/^[0-9.,]*$/.test(raw)) return;
                          setCashierOfferedInput(raw);
                          setCashierSolved(false);
                          setCashierFeedback(null);
                        }}
                        className="min-h-[4.25rem] w-[7.25rem] rounded-xl border-2 border-[var(--brand)] bg-white px-3 py-2 text-center text-[1.4rem] font-black tabular-nums text-[var(--brand-dark)]"
                      />
                      <span className="text-[1.4rem] font-black text-[var(--ink)]">€</span>
                    </div>
                  </div>
                ) : (
                  <div
                    className="rounded-2xl border border-[#c9d3f8] bg-[#f8faff] p-4 sm:p-5"
                    aria-label="Κάθετη πρόσθεση χρημάτων ταμία"
                  >
                    <VerticalEuroHeader />

                    <div className="divide-y divide-dashed divide-[#e2e8f0]">
                      {countSlots.map((sourceIdx, slotIdx) => {
                        const placedDenom =
                          sourceIdx !== null ? cashierOffer.items[sourceIdx] : undefined;
                        const amountCents = placedDenom !== undefined ? toCents(placedDenom) : 0;
                        const eurosText =
                          placedDenom !== undefined ? String(Math.floor(amountCents / 100)) : '';
                        const centsText =
                          placedDenom !== undefined
                            ? String(amountCents % 100).padStart(2, '0')
                            : '';

                        return (
                          <VerticalEuroSlotRow
                            key={`vcashier-slot-${slotIdx}`}
                            operator={slotIdx > 0 ? '+' : undefined}
                            label={
                              placedDenom !== undefined ? (
                                <span className="truncate">
                                  {getDenominationSpeechLabel(placedDenom)}
                                </span>
                              ) : (
                                <span className="text-[var(--muted)]">
                                  Θέση {slotIdx + 1} (σύρε χρήμα)
                                </span>
                              )
                            }
                            eurosText={eurosText}
                            centsText={centsText}
                            isFilled={placedDenom !== undefined}
                            isDragOver={dragOverSlotIdx === slotIdx}
                            emptyAriaLabel={`Άδεια θέση ${slotIdx + 1}. Σύρε εδώ ένα νόμισμα ή χαρτονόμισμα.`}
                            filledAriaLabel={
                              placedDenom !== undefined
                                ? `Θέση ${slotIdx + 1}: ${getDenominationSpeechLabel(placedDenom)}. Πάτησε για αφαίρεση.`
                                : ''
                            }
                            onClickSlot={() => removeFromSlot(slotIdx)}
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
                      eurosId="cashierOfferedTotal"
                      operator="="
                      isResult
                      label={
                        <span className="text-[1rem] font-black text-[var(--success)]">
                          Σύνολο ταμία
                        </span>
                      }
                      value={cashierOfferedInput}
                      onChange={(nextVal) => {
                        setCashierOfferedInput(nextVal);
                        setCashierSolved(false);
                        setCashierFeedback(null);
                      }}
                      eurosAriaLabel="Πόσα € έδωσε ο ταμίας — Ευρώ"
                      centsAriaLabel="Πόσα € έδωσε ο ταμίας — Λεπτά"
                    />

                    <p className="mt-2.5 mb-0 text-[0.8rem] font-semibold text-[var(--muted)]">
                      Ξεκίνα προσθέτοντας πρώτα τα λεπτά (δεξιά) και μετά τα ευρώ (αριστερά). Αν δεν έχει λεπτά, άφησε το δεξί κουτάκι κενό ή γράψε 00.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="mb-5">
            <p className="mb-2.5 font-extrabold text-[var(--ink)]">
              {needsCounting ? 2 : 1}. Τι παρατηρείς για τα ρέστα;
            </p>
            <div className="grid grid-cols-1 gap-2.5 @min-[34rem]:grid-cols-3">
              <button
                type="button"
                aria-pressed={cashierVerdict === 'exact'}
                onClick={() => handleSelectVerdict('exact')}
                className={`flex h-full min-h-[3.5rem] items-center justify-center rounded-xl border-2 px-3.5 py-2.5 text-center text-[0.95rem] font-black leading-snug transition ${
                  cashierVerdict === 'exact'
                    ? 'border-[var(--success)] bg-[var(--success-soft)] text-[var(--success)] shadow-[inset_0_0_0_1px_var(--success)]'
                    : 'border-[var(--line)] bg-white text-[var(--ink)] hover:border-[#b7a4f5]'
                }`}
              >
                ✓ Είναι σωστά
              </button>
              <button
                type="button"
                aria-pressed={cashierVerdict === 'less'}
                onClick={() => handleSelectVerdict('less')}
                className={`flex h-full min-h-[3.5rem] items-center justify-center rounded-xl border-2 px-3.5 py-2.5 text-center text-[0.95rem] font-black leading-snug transition ${
                  cashierVerdict === 'less'
                    ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-dark)] shadow-[inset_0_0_0_1px_var(--brand-dark)]'
                    : 'border-[var(--line)] bg-white text-[var(--ink)] hover:border-[#b7a4f5]'
                }`}
              >
                ↓ Μου έδωσε λιγότερα
              </button>
              <button
                type="button"
                aria-pressed={cashierVerdict === 'more'}
                onClick={() => handleSelectVerdict('more')}
                className={`flex h-full min-h-[3.5rem] items-center justify-center rounded-xl border-2 px-3.5 py-2.5 text-center text-[0.95rem] font-black leading-snug transition ${
                  cashierVerdict === 'more'
                    ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-dark)] shadow-[inset_0_0_0_1px_var(--brand-dark)]'
                    : 'border-[var(--line)] bg-white text-[var(--ink)] hover:border-[#b7a4f5]'
                }`}
              >
                ↑ Μου έδωσε περισσότερα
              </button>
            </div>
          </div>

          {(cashierVerdict === 'less' || cashierVerdict === 'more') && (
            <div className="mb-5">
              <label
                htmlFor="cashierDiffInput"
                className="mb-2 block font-extrabold text-[var(--ink)]"
              >
                {cashierVerdict === 'less'
                  ? `${needsCounting ? 3 : 2}. Πόσα € λείπουν;`
                  : `${needsCounting ? 3 : 2}. Πόσα € περισσεύουν;`}
              </label>
              <div className="flex items-center gap-2.5">
                <input
                  id="cashierDiffInput"
                  type="text"
                  inputMode="decimal"
                  placeholder="?"
                  value={cashierDiffInput}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (!/^[0-9.,]*$/.test(raw)) return;
                    setCashierDiffInput(raw);
                    setCashierSolved(false);
                    setCashierFeedback(null);
                  }}
                  className="min-h-[3.75rem] w-[8rem] rounded-xl border-2 border-[var(--brand)] bg-white px-3 py-2 text-center text-[1.4rem] font-black tabular-nums text-[var(--brand-dark)]"
                />
                <span className="text-[1.4rem] font-black text-[var(--ink)]">€</span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCheckCashierOffer}
              className="min-h-[3rem] w-full rounded-xl bg-[var(--brand)] px-5 py-2.5 font-black text-white shadow-[0_7px_15px_rgba(66,99,235,0.2)] transition hover:bg-[var(--brand-dark)] @min-[24rem]:w-auto"
            >
              Έλεγχος ταμία
            </button>

            {cashierSolved && (
              <>
                <button
                  type="button"
                  onClick={onCompleteSuccess}
                  className="min-h-[3rem] w-full rounded-xl bg-[var(--success)] px-5 py-2.5 font-black text-white shadow-[0_7px_15px_rgba(21,128,61,0.2)] transition hover:bg-[#166534] @min-[24rem]:w-auto"
                >
                  Ολοκλήρωση αγοράς
                </button>
                <button
                  type="button"
                  onClick={handleNewCashierTrial}
                  className="min-h-[3rem] w-full rounded-xl border border-[var(--line)] bg-[#f0f2f8] px-4 py-2.5 font-black text-[var(--ink)] transition hover:bg-[#e5e8f0] @min-[24rem]:w-auto"
                >
                  ↻ Άλλο παράδειγμα ταμία
                </button>
              </>
            )}
          </div>

          <div
            aria-live="polite"
            className={`mt-3.5 flex min-h-[1.5em] items-center justify-between gap-2 font-extrabold ${
              cashierFeedback
                ? cashierFeedback.good
                  ? 'text-[var(--success)]'
                  : 'text-[#c2410c]'
                : ''
            }`}
          >
            <span>{cashierFeedback?.message ?? ''}</span>
            {cashierFeedback?.message && <SpeakButton text={cashierFeedback.message} />}
          </div>

          {cashierHintVisible && (
            <div className="mt-2">
              <button
                type="button"
                onClick={handleShowCashierHint}
                disabled={cashierHintIndex >= HINTS.cashierCheck.length}
                className="min-h-[2.875rem] w-full rounded-xl border border-[var(--line)] bg-[#f0f2f8] px-4 py-2 font-black text-[var(--ink)] transition hover:bg-[#e5e8f0] disabled:cursor-not-allowed disabled:opacity-50 @min-[24rem]:w-auto"
              >
                Χρειάζομαι βοήθεια
              </button>
              {cashierHintText && (
                <div
                  aria-live="polite"
                  className="mt-2.5 flex items-start justify-between gap-2 rounded-lg border border-[var(--warn-border)] bg-[var(--warn-bg)] px-3.5 py-2.5 font-extrabold text-[var(--warn-text)]"
                >
                  <span>{cashierHintText}</span>
                  <SpeakButton text={cashierHintText} />
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    );
  }
);
