import { useMemo } from 'react';
import { DENOMINATIONS, formatEuro, sumMoneyCounts } from '../data/products';
import type { Denomination, WalletCounts } from '../types/supermarket';
import { EuroVisual } from './EuroVisual';
import walletImg from '../assets/images/real_leather_wallet_1796287542052.jpg';

interface StudentWalletSidebarProps {
  wallet: WalletCounts;
  showTotal: boolean;
  subtitle?: string;
  allUsedForPayment?: boolean;
}

export function StudentWalletSidebar({
  wallet,
  showTotal,
  subtitle,
  allUsedForPayment = false,
}: StudentWalletSidebarProps) {
  const pieces = useMemo<Array<{ id: string; denom: Denomination }>>(() => {
    const list: Array<{ id: string; denom: Denomination }> = [];
    for (const denom of DENOMINATIONS) {
      const count = wallet[denom] || 0;
      for (let i = 0; i < count; i++) {
        list.push({ id: `${denom}-${i}`, denom });
      }
    }
    return list;
  }, [wallet]);

  const walletTotal = sumMoneyCounts(wallet);

  return (
    <aside
      aria-label="Το πορτοφόλι του μαθητή"
      className="surface-shadow rounded-[20px] border border-[var(--line)] border-t-[5px] border-t-[var(--brand)] bg-[var(--surface)] p-4 shadow-[0_10px_28px_rgba(38,49,88,0.06)] md:col-start-2 lg:col-start-auto lg:sticky lg:top-5"
    >
      <div className="mb-3 flex flex-col items-center gap-2 border-b border-dashed border-[#cbd5e1] pb-3 text-center">
        <div className="flex h-[128px] w-full items-center justify-center overflow-hidden rounded-2xl border border-[var(--line)] bg-white p-2 shadow-[0_2px_8px_rgba(38,49,88,0.05)]">
          <img
            src={walletImg}
            alt=""
            aria-hidden="true"
            className="h-full w-full object-contain mix-blend-multiply"
            draggable={false}
          />
        </div>
        <h3 className="m-0 text-[1.14rem] font-black leading-tight text-[var(--ink)]">
          Το πορτοφόλι μου
        </h3>
        {subtitle && (
          <p className="m-0 text-[0.82rem] font-extrabold text-[var(--muted)]">{subtitle}</p>
        )}
      </div>

      {showTotal && (
        <div className="mb-3 flex items-center justify-between gap-2 rounded-xl bg-[var(--brand-soft)] px-3 py-2">
          <span className="text-[0.86rem] font-extrabold text-[var(--muted)]">Σύνολο:</span>
          <strong className="text-[1.18rem] font-black tabular-nums text-[var(--brand-dark)]">
            {formatEuro(walletTotal)}
          </strong>
        </div>
      )}

      {pieces.length === 0 ? (
        allUsedForPayment ? (
          <div className="rounded-xl border border-[#c9d3f8] bg-[#f4f7ff] px-3 py-3 text-center">
            <p className="m-0 text-[0.88rem] font-extrabold text-[var(--brand-dark)]">
              Έχεις διαλέξει όλα τα χρήματα από το πορτοφόλι.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--warn-border)] bg-[var(--warn-bg)] px-3 py-3 text-center">
            <p className="m-0 text-[0.88rem] font-extrabold text-[var(--warn-text)]">
              Το πορτοφόλι είναι άδειο.
            </p>
            <p className="mt-1 mb-0 text-[0.8rem] font-semibold text-[var(--muted)]">
              Πρόσθεσε χρήματα από τις «Ρυθμίσεις εκπαιδευτικού».
            </p>
          </div>
        )
      ) : (
        <div
          className="grid max-h-[60vh] grid-cols-2 gap-2 overflow-y-auto pr-0.5"
          aria-label="Εικόνες χρημάτων στο πορτοφόλι"
        >
          {pieces.map((piece) => (
            <div
              key={piece.id}
              className="flex flex-col items-center justify-center gap-1 rounded-xl border border-[#dde2ef] bg-[#fbfdfc] px-2 py-2"
            >
              <EuroVisual value={piece.denom} size="compact" />
              <span className="text-[0.95rem] font-black leading-none tabular-nums text-[var(--brand-dark)]">
                {formatEuro(piece.denom)}
              </span>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
