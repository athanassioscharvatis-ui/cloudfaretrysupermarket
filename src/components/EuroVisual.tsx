import { getDenominationSpeechLabel } from '../data/products';
import type { CentDenomination, Denomination } from '../types/supermarket';
import cent10Img from '../assets/images/euro_10_cent_coin_1796286041436.jpg';
import cent20Img from '../assets/images/euro_20_cent_coin_1796286061706.jpg';
import cent50Img from '../assets/images/euro_50_cent_coin_1796286042306.jpg';

interface EuroVisualProps {
  value: Denomination;
  size?: 'default' | 'compact';
}

type CoinDenomination = CentDenomination | 1 | 2;

const BASE = import.meta.env.BASE_URL;

const COIN_IMAGES: Record<CoinDenomination, { src: string; scaleClass: string }> = {
  0.1: { src: cent10Img, scaleClass: 'scale-[1.24]' },
  0.2: { src: cent20Img, scaleClass: 'scale-[1.30]' },
  0.5: { src: cent50Img, scaleClass: 'scale-[1.36]' },
  1: { src: `${BASE}assets/aistudio/Euro_1_coin_e1338874.gif`, scaleClass: 'scale-[1.02]' },
  2: { src: `${BASE}assets/aistudio/2______e3bd44f7.webp`, scaleClass: 'scale-[1.24]' },
};

const BANKNOTE_IMAGES: Record<5 | 10 | 20 | 50, string> = {
  5: `${BASE}assets/aistudio/5_____f731ab21.jpg`,
  10: `${BASE}assets/aistudio/10______dcea0dcb.jpg`,
  20: `${BASE}assets/aistudio/20_____fbc5da1a.jpeg`,
  50: `${BASE}assets/aistudio/50euro_4059eb7b.jpg`,
};

export function EuroVisual({ value, size = 'default' }: EuroVisualProps) {
  const isCompact = size === 'compact';
  const boxHeight = isCompact ? 'h-[4.125rem]' : 'h-[7rem]';
  const coinSize = isCompact ? 'h-[3.75rem] w-[3.75rem]' : 'h-[6.625rem] w-[6.625rem]';
  const noteMaxHeight = isCompact ? 'max-h-[3.75rem]' : 'max-h-[6.625rem]';

  if (value === 0.1 || value === 0.2 || value === 0.5 || value === 1 || value === 2) {
    const coin = COIN_IMAGES[value];
    return (
      <div className={`flex ${boxHeight} w-full items-center justify-center`}>
        <div
          className={`flex ${coinSize} items-center justify-center overflow-hidden rounded-full bg-white`}
        >
          <img
            src={coin.src}
            alt={`Κέρμα ${getDenominationSpeechLabel(value)}`}
            className={`h-full w-full object-contain mix-blend-multiply drop-shadow-[0_4px_8px_rgba(24,34,56,0.22)] ${coin.scaleClass}`}
            draggable={false}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={`flex ${boxHeight} w-full items-center justify-center`}>
      <img
        src={BANKNOTE_IMAGES[value]}
        alt={`Χαρτονόμισμα ${value} ευρώ`}
        className={`${noteMaxHeight} w-auto max-w-full rounded-[7px] border border-slate-900/15 object-contain shadow-[0_5px_12px_rgba(24,34,56,0.22)]`}
        draggable={false}
      />
    </div>
  );
}
