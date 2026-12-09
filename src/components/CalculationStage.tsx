import { forwardRef, useEffect, useRef, useState, type DragEvent } from 'react';
import {
  formatEuro,
  formatRepeatedAddition,
  HINTS,
  parseEuroInput,
  toCents,
} from '../data/products';
import type { FeedbackState, Operation, Product } from '../types/supermarket';
import { MathVisualAid } from './MathVisualAid';
import { ProductIllustration } from './ProductIllustration';
import { SpeakButton } from './SpeakButton';
import {
  type ArithmeticLayoutMode,
  VerticalEuroHeader,
  VerticalEuroRow,
  VerticalEuroSlotRow,
} from './VerticalEuroRow';

interface CalculationStageProps {
  isActive?: boolean;
  allProducts: Product[];
  basket: Record<string, number>;
  total: number;
  onBackToShop: () => void;
  onContinueToPayment: () => void;
}

export const CalculationStage = forwardRef<HTMLHeadingElement, CalculationStageProps>(
  function CalculationStage(
    { isActive = true, allProducts, basket, total, onBackToShop, onContinueToPayment },
    headingRef
  ) {
    const chosenProducts = allProducts.filter((p) => (basket[p.id] || 0) > 0);
    const expandedItems = allProducts.flatMap((product) =>
      Array.from({ length: basket[product.id] || 0 }, () => product)
    );
    const needsCalculation = expandedItems.length > 1;
    const basketSignature = expandedItems
      .map((product) => `${product.id}:${toCents(product.price)}`)
      .join('|');

    const [selectedOperation, setSelectedOperation] = useState<Operation>(null);
    const [placedSlots, setPlacedSlots] = useState<Array<number | null>>(() =>
      expandedItems.map(() => null)
    );
    const [draggedSourceIdx, setDraggedSourceIdx] = useState<number | null>(null);
    const [dragOverSlotIdx, setDragOverSlotIdx] = useState<number | null>(null);
    const [answerValue, setAnswerValue] = useState('');
    const [feedback, setFeedback] = useState<FeedbackState | null>(null);
    const [hintVisible, setHintVisible] = useState(false);
    const [hintIndex, setHintIndex] = useState(0);
    const [hintShownText, setHintShownText] = useState('');
    const [layoutMode, setLayoutMode] = useState<ArithmeticLayoutMode>('horizontal');
    const [solved, setSolved] = useState(false);
    const autoAdvanceTimerRef = useRef<number | null>(null);
    const prevSignatureRef = useRef(basketSignature);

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
      if (prevSignatureRef.current === basketSignature) return;
      prevSignatureRef.current = basketSignature;
      clearAutoAdvance();
      setSelectedOperation(null);
      setPlacedSlots(expandedItems.map(() => null));
      setDraggedSourceIdx(null);
      setDragOverSlotIdx(null);
      setAnswerValue('');
      setFeedback(null);
      setHintVisible(false);
      setHintIndex(0);
      setHintShownText('');
      setSolved(false);
    }, [basketSignature, expandedItems.length]);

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
        setPlacedSlots(expandedItems.map(() => null));
        setDraggedSourceIdx(null);
        setDragOverSlotIdx(null);
        setAnswerValue('');
        setFeedback({
          message: 'Σωστά. Σύρε ή πάτησε κάθε προϊόν στα κουτάκια και γράψε το συνολικό κόστος.',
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

    const placeItemInFirstEmptySlot = (sourceIdx: number) => {
      setPlacedSlots((prev) => {
        if (prev.includes(sourceIdx)) return prev;
        const emptyIdx = prev.findIndex((slot) => slot === null);
        if (emptyIdx === -1) return prev;
        const next = [...prev];
        next[emptyIdx] = sourceIdx;
        return next;
      });
      setSolved(false);
      setFeedback((prev) => (prev && !prev.good ? null : prev));
    };

    const placeItemInSlot = (sourceIdx: number, targetSlotIdx: number) => {
      setPlacedSlots((prev) => {
        const next = prev.map((val) => (val === sourceIdx ? null : val));
        next[targetSlotIdx] = sourceIdx;
        return next;
      });
      setSolved(false);
      setFeedback((prev) => (prev && !prev.good ? null : prev));
    };

    const removeFromSlot = (slotIdx: number) => {
      setPlacedSlots((prev) => {
        if (prev[slotIdx] === null) return prev;
        const next = [...prev];
        next[slotIdx] = null;
        return next;
      });
      setSolved(false);
      setFeedback((prev) => (prev && !prev.good ? null : prev));
    };

    const handleClearSlots = () => {
      setPlacedSlots(expandedItems.map(() => null));
      setSolved(false);
      setFeedback((prev) => (prev && !prev.good ? null : prev));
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
        parsed < expandedItems.length
      ) {
        placeItemInSlot(parsed, slotIdx);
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

      if (placedSlots.some((slot) => slot === null)) {
        setHintVisible(true);
        setFeedback({
          message: 'Βάλε πρώτα όλα τα προϊόντα στα κουτάκια (σύρε ή πάτησε πάνω σε κάθε προϊόν).',
          good: false,
        });
        return;
      }

      const parsedAnswer = parseEuroInput(answerValue);

      if (parsedAnswer === null) {
        setFeedback({
          message: 'Γράψε το συνολικό κόστος σε ευρώ (π.χ. 3 ή 1,50).',
          good: false,
        });
        return;
      }

      if (toCents(parsedAnswer) !== toCents(total)) {
        setHintVisible(true);
        setFeedback({
          message:
            'Έβαλες σωστά τα προϊόντα, αλλά το συνολικό κόστος δεν είναι ακόμη σωστό. Πρόσθεσε τα ποσά και ξαναδοκίμασε.',
          good: false,
        });
        return;
      }

      clearAutoAdvance();
      resetHints();
      setFeedback({
        message: 'Σωστά! Προχωράμε στην πληρωμή...',
        good: true,
      });
      setSolved(true);
      autoAdvanceTimerRef.current = window.setTimeout(() => {
        autoAdvanceTimerRef.current = null;
        onContinueToPayment();
      }, 1100);
    };

    const placedSet = new Set(placedSlots.filter((idx): idx is number => idx !== null));
    const anyPlaced = placedSet.size > 0;

    return (
      <section id="calculationStage" className="stage stage-focus-enter">
        <div className="surface-shadow mb-5 flex flex-col items-start justify-between gap-4 rounded-[1.25rem] border border-[var(--line)] bg-[var(--surface)] px-5 py-4 shadow-[0_10px_28px_rgba(38,49,88,0.06)] sm:flex-row sm:items-center sm:px-6">
          <div>
            <h2
              ref={headingRef}
              tabIndex={-1}
              className={`${
                needsCalculation ? 'mb-1' : 'mb-0'
              } text-[clamp(1.35rem,1.2rem+1.2vw,2.15rem)] font-black tracking-[-0.035em] [text-wrap:balance]`}
            >
              2. Υπολόγισε πόσο κοστίζουν όλα
            </h2>
            {needsCalculation && (
              <p className="m-0 font-semibold text-[var(--muted)]">
                Κάνε τη σωστή πράξη για να βρεις πόσο κοστίζουν όλα.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              clearAutoAdvance();
              onBackToShop();
            }}
            aria-label="Επιστροφή στις αγορές χωρίς να χαθεί το καλάθι"
            className="min-h-[2.875rem] w-full shrink-0 rounded-xl border border-[var(--line)] bg-[#f8faff] px-4 py-2 text-center text-[0.94rem] font-black text-[var(--brand-dark)] shadow-[0_2px_6px_rgba(38,49,88,0.05)] transition hover:border-[var(--brand)]/40 hover:bg-[var(--brand-soft)] sm:w-auto"
          >
            ← Πίσω στις αγορές
          </button>
        </div>

        <div className="@container surface-shadow focus-panel mx-auto max-w-[48rem] rounded-[1.25rem] border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[0_18px_50px_rgba(38,49,88,0.09)] sm:p-7">
          <div className="mb-5 divide-y divide-dashed divide-[#dde3ee] rounded-[0.875rem] bg-[#f6f7fc] px-4 py-1.5">
            {chosenProducts.map((product) => {
              const qty = basket[product.id];
              return (
                <div
                  key={product.id}
                  className="flex flex-wrap items-center justify-between gap-2.5 py-2.5 text-[0.95rem]"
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

          {needsCalculation ? (
            <>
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

              <MathVisualAid
                mode="add"
                items={expandedItems.map((p) => ({ name: p.name, price: p.price }))}
              />

              <h3 className="mb-3 text-[1.15rem] font-black">Ποια πράξη χρειάζεται;</h3>
          <div className="mb-5 grid grid-cols-1 gap-3 @min-[24rem]:grid-cols-2">
            <button
              type="button"
              aria-pressed={selectedOperation === 'add'}
              onClick={() => handleSelectOperation('add')}
              className={`min-h-[3.25rem] w-full rounded-xl border-2 bg-[#32a46d] px-4 py-2.5 font-black text-white transition hover:brightness-95 ${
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
              className={`min-h-[3.25rem] w-full rounded-xl border-2 bg-[#de7b7b] px-4 py-2.5 font-black text-white transition hover:brightness-95 ${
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
              <div className="mb-4 rounded-2xl border border-[#c9d3f8] bg-[#f4f7ff] p-3.5 sm:p-4">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <p className="m-0 text-[0.94rem] font-extrabold text-[var(--ink)]">
                    1. Σύρε ή πάτησε κάθε προϊόν για να το βάλεις στα κουτάκια:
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
                  className="grid grid-cols-1 gap-2.5 @min-[22rem]:grid-cols-2 @min-[38rem]:grid-cols-3"
                  aria-label="Προϊόντα για τοποθέτηση στην πράξη"
                >
                  {expandedItems.map((product, sourceIdx) => {
                    const isPlaced = placedSet.has(sourceIdx);
                    return (
                      <button
                        key={`${product.id}-tray-${sourceIdx}`}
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
                            ? `${product.name} (${formatEuro(product.price)}) — τοποθετήθηκε`
                            : `Τοποθέτησε ${product.name} (${formatEuro(product.price)}) στην πράξη`
                        }
                        className={`flex min-h-[3.5rem] w-full items-center gap-2.5 rounded-xl border-2 px-3 py-2 text-left transition ${
                          isPlaced
                            ? 'cursor-default border-dashed border-[#cbd5e1] bg-white/55 opacity-50'
                            : 'cursor-grab border-[var(--brand)] bg-white shadow-[0_3px_10px_rgba(30,64,175,0.1)] hover:-translate-y-0.5 hover:bg-[var(--brand-soft)] active:cursor-grabbing'
                        }`}
                      >
                        <ProductIllustration
                          id={product.id}
                          name={product.name}
                          image={product.image}
                          size="thumb"
                          tint={product.tint}
                          borderTint={product.borderTint}
                        />
                        <div className="flex flex-col leading-tight">
                          <span className="text-[0.88rem] font-black text-[var(--ink)]">
                            {product.name}
                          </span>
                          <span className="text-[0.95rem] font-black tabular-nums text-[var(--brand-dark)]">
                            {isPlaced ? '✓ Μπήκε' : formatEuro(product.price)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
                <label
                  htmlFor="totalAnswer"
                  className="block font-extrabold text-[var(--ink)]"
                >
                  2. Πρόσθεσε τις τιμές και γράψε το συνολικό κόστος:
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
                  aria-label="Πράξη για το συνολικό κόστος"
                >
                  {placedSlots.map((sourceIdx, slotIdx) => {
                    const placedProduct =
                      sourceIdx !== null ? expandedItems[sourceIdx] : undefined;
                    const isDragOver = dragOverSlotIdx === slotIdx;

                    return (
                      <div key={`slot-${slotIdx}`} className="flex items-center gap-2.5">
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
                            placedProduct
                              ? `Θέση ${slotIdx + 1}: ${placedProduct.name} ${formatEuro(placedProduct.price)}. Πάτησε για αφαίρεση.`
                              : `Άδεια θέση ${slotIdx + 1}. Σύρε εδώ ένα προϊόν.`
                          }
                          title={placedProduct ? 'Πάτησε για αφαίρεση' : 'Σύρε εδώ ένα προϊόν'}
                          className={`flex min-h-[4.25rem] min-w-[7.25rem] items-center justify-center gap-2 rounded-xl border-2 px-3 py-2 transition ${
                            placedProduct
                              ? 'border-[var(--brand)] bg-white text-[var(--brand-dark)] hover:bg-[#eef2ff]'
                              : isDragOver
                                ? 'border-dashed border-[var(--brand)] bg-[var(--brand-soft)] ring-4 ring-[var(--brand)]/20'
                                : 'border-dashed border-[#94a3b8] bg-white/80 text-[#64748b]'
                          }`}
                        >
                          {placedProduct ? (
                            <>
                              <ProductIllustration
                                id={placedProduct.id}
                                name={placedProduct.name}
                                image={placedProduct.image}
                                size="thumb"
                                tint={placedProduct.tint}
                                borderTint={placedProduct.borderTint}
                              />
                              <span className="text-[1.25rem] font-black tabular-nums text-[var(--brand-dark)]">
                                {formatEuro(placedProduct.price)}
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
                        setFeedback((prev) => (prev && !prev.good ? null : prev));
                      }}
                      className="min-h-[4.25rem] w-[7.25rem] rounded-xl border-2 border-[var(--brand)] bg-white px-3 py-2 text-center text-[1.4rem] font-black tabular-nums text-[var(--brand-dark)]"
                    />
                    <span className="text-[1.4rem] font-black text-[var(--ink)]">€</span>
                  </div>
                </div>
              ) : (
                <div
                  className="rounded-2xl border border-[#c9d3f8] bg-[#f8faff] p-4 sm:p-5"
                  aria-label="Κάθετη πρόσθεση για το συνολικό κόστος"
                >
                  <VerticalEuroHeader />

                  <div className="divide-y divide-dashed divide-[#e2e8f0]">
                    {placedSlots.map((sourceIdx, slotIdx) => {
                      const placedProduct =
                        sourceIdx !== null ? expandedItems[sourceIdx] : undefined;
                      const priceCents = placedProduct ? toCents(placedProduct.price) : 0;
                      const eurosText = placedProduct
                        ? String(Math.floor(priceCents / 100))
                        : '';
                      const centsText = placedProduct
                        ? String(priceCents % 100).padStart(2, '0')
                        : '';

                      return (
                        <VerticalEuroSlotRow
                          key={`vslot-${slotIdx}`}
                          operator={slotIdx > 0 ? '+' : undefined}
                          label={
                            placedProduct ? (
                              <>
                                <ProductIllustration
                                  id={placedProduct.id}
                                  name={placedProduct.name}
                                  image={placedProduct.image}
                                  size="thumb"
                                  tint={placedProduct.tint}
                                  borderTint={placedProduct.borderTint}
                                />
                                <span className="truncate">{placedProduct.name}</span>
                              </>
                            ) : (
                              <span className="text-[var(--muted)]">
                                Θέση {slotIdx + 1} (σύρε προϊόν)
                              </span>
                            )
                          }
                          eurosText={eurosText}
                          centsText={centsText}
                          isFilled={Boolean(placedProduct)}
                          isDragOver={dragOverSlotIdx === slotIdx}
                          emptyAriaLabel={`Άδεια θέση ${slotIdx + 1}. Σύρε εδώ ένα προϊόν.`}
                          filledAriaLabel={
                            placedProduct
                              ? `Θέση ${slotIdx + 1}: ${placedProduct.name} ${formatEuro(placedProduct.price)}. Πάτησε για αφαίρεση.`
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
                    eurosId="totalAnswer"
                    operator="="
                    isResult
                    label={<span className="text-[1rem] font-black text-[var(--success)]">Συνολικό κόστος</span>}
                    value={answerValue}
                    onChange={(nextVal) => {
                      setAnswerValue(nextVal);
                      setSolved(false);
                      setFeedback((prev) => (prev && !prev.good ? null : prev));
                    }}
                    eurosAriaLabel="Συνολικό κόστος — Ευρώ"
                    centsAriaLabel="Συνολικό κόστος — Λεπτά"
                  />

                  <p className="mt-2.5 mb-0 text-[0.8rem] font-semibold text-[var(--muted)]">
                    Ξεκίνα προσθέτοντας πρώτα τα λεπτά (δεξιά) και μετά τα ευρώ (αριστερά). Αν δεν έχει λεπτά, άφησε το δεξί κουτάκι κενό ή γράψε 00.
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCheckTotal}
              className="min-h-[3rem] w-full rounded-xl bg-[var(--brand)] px-5 py-2.5 font-black text-white shadow-[0_7px_15px_rgba(66,99,235,0.2)] transition hover:bg-[var(--brand-dark)] @min-[24rem]:w-auto"
            >
              Έλεγχος απάντησης
            </button>

            {solved && (
              <button
                type="button"
                onClick={() => {
                  clearAutoAdvance();
                  onContinueToPayment();
                }}
                className="min-h-[3rem] w-full rounded-xl bg-[var(--success)] px-5 py-2.5 font-black text-white shadow-[0_7px_15px_rgba(21,128,61,0.2)] transition hover:bg-[#166534] @min-[24rem]:w-auto"
              >
                Συνέχεια στην πληρωμή
              </button>
            )}
          </div>

          <div
            aria-live="polite"
            className={`mt-3.5 flex min-h-[1.5em] items-center justify-between gap-2 font-extrabold ${
              feedback ? (feedback.good ? 'text-[var(--success)]' : 'text-[#c2410c]') : ''
            }`}
          >
            <span>{feedback?.message ?? ''}</span>
            {feedback?.message && <SpeakButton text={feedback.message} />}
          </div>

              {hintVisible && (
                <div className="mt-2">
                  <button
                    type="button"
                    onClick={handleShowNextHint}
                    disabled={hintIndex >= HINTS.total.length}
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
            </>
          ) : (
            <>
              <div className="mb-5 rounded-2xl border border-[#c9d3f8] bg-[#f7f9ff] px-4 py-4">
                <p className="m-0 text-[1.1rem] font-black text-[var(--brand-dark)]">
                  Συνολικό κόστος: {formatEuro(total)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onContinueToPayment}
                  className="min-h-[3rem] w-full rounded-xl bg-[var(--success)] px-5 py-2.5 font-black text-white shadow-[0_7px_15px_rgba(21,128,61,0.2)] transition hover:bg-[#166534] @min-[24rem]:w-auto"
                >
                  Συνέχεια στην πληρωμή
                </button>
              </div>
            </>
          )}
        </div>
      </section>
    );
  }
);
