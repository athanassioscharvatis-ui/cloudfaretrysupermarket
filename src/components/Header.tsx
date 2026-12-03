interface HeaderProps {
  onRestartClick: () => void;
}

export function Header({ onRestartClick }: HeaderProps) {
  return (
    <header className="relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-b-[26px] bg-gradient-to-br from-[#263fba] via-[#4263eb] to-[#7c4ce0] px-5 py-5 text-white shadow-[0_12px_32px_rgba(38,63,186,0.18)] sm:px-10 lg:px-[max(4vw,calc((100vw-1260px)/2))] lg:py-6">
      <div
        className="decorative-rings pointer-events-none absolute -bottom-28 right-[13%] h-[260px] w-[260px] rounded-full border border-white/15 shadow-[0_0_0_36px_rgba(255,255,255,0.045),0_0_0_78px_rgba(255,255,255,0.035)]"
        aria-hidden="true"
      />
      <div className="relative z-10 max-w-2xl">
        <h1 className="m-0 text-[clamp(1.75rem,4vw,2.9rem)] font-black leading-tight tracking-[-0.035em] [text-wrap:balance]">
          🛒 Το σουπερμάρκετ
        </h1>
        <p className="mt-1 text-[0.95rem] font-semibold text-white/90 sm:text-[1.05rem]">
          Κάνω αγορές · Υπολογίζω · Πληρώνω · Βρίσκω τα ρέστα
        </p>
      </div>
      <button
        type="button"
        onClick={onRestartClick}
        className="relative z-10 min-h-[46px] shrink-0 whitespace-nowrap rounded-xl border border-white/35 bg-white/15 px-5 py-2.5 text-[0.95rem] font-black text-white transition hover:bg-white/25"
      >
        ↻ Νέα αγορά
      </button>
    </header>
  );
}
