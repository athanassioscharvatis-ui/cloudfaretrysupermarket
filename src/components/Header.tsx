interface HeaderProps {
  onRestartClick: () => void;
}

const BASE = import.meta.env.BASE_URL;
const APP_LOGO_URL = `${BASE}assets/aistudio/Supermarket_Cart_and_Euro_Savings_Badge_9eeec470.png`;

export function Header({ onRestartClick }: HeaderProps) {
  return (
    <header className="relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-b-[1.625rem] bg-gradient-to-br from-[#263fba] via-[#4263eb] to-[#7c4ce0] px-5 py-4 text-white shadow-[0_12px_32px_rgba(38,63,186,0.18)] sm:px-8 lg:px-[max(2.5rem,calc((100vw-80rem)/2))] lg:py-5">
      <div
        className="decorative-rings pointer-events-none absolute -bottom-28 right-[13%] h-[16.25rem] w-[16.25rem] rounded-full border border-white/15 shadow-[0_0_0_2.25rem_rgba(255,255,255,0.045),0_0_0_4.875rem_rgba(255,255,255,0.035)]"
        aria-hidden="true"
      />
      <div className="relative z-10 flex min-w-0 max-w-3xl items-center gap-3 sm:gap-5">
        <div className="aspect-[3/2] w-[min(28vw,7.25rem)] shrink-0 sm:w-[min(18vw,8.75rem)] lg:w-[min(16vw,10rem)]">
          <img
            src={APP_LOGO_URL}
            alt="Λογότυπο Το σουπερμάρκετ"
            width={1536}
            height={1024}
            className="block h-full w-full object-contain drop-shadow-[0_6px_14px_rgba(15,23,42,0.28)]"
            draggable={false}
          />
        </div>
        <div className="min-w-0">
          <h1 className="m-0 text-[clamp(1.45rem,1.25rem+1.6vw,2.6rem)] font-black leading-tight tracking-[-0.03em] [text-wrap:balance]">
            Το σουπερμάρκετ
          </h1>
          <p className="mt-0.5 mb-0 text-[0.92rem] font-semibold text-white/90 sm:text-[1.02rem]">
            Κάνω αγορές · Υπολογίζω · Πληρώνω · Βρίσκω τα ρέστα
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRestartClick}
        className="relative z-10 min-h-[2.875rem] shrink-0 whitespace-nowrap rounded-xl border border-white/35 bg-white/15 px-5 py-2.5 text-[0.95rem] font-black text-white transition hover:bg-white/25"
      >
        ↻ Νέα αγορά
      </button>
    </header>
  );
}
