import { useId } from 'react';
import { getDenominationSpeechLabel } from '../data/products';
import type { CentDenomination, Denomination } from '../types/supermarket';
import cent10Img from '../assets/images/euro_10_cent_coin_1796286041436.jpg';
import cent20Img from '../assets/images/euro_20_cent_coin_1796286061706.jpg';
import cent50Img from '../assets/images/euro_50_cent_coin_1796286042306.jpg';

interface EuroVisualProps {
  value: Denomination;
  size?: 'default' | 'compact';
}

const CENT_COIN_IMAGES: Record<CentDenomination, { src: string; scaleClass: string }> = {
  0.1: { src: cent10Img, scaleClass: 'scale-[1.24]' },
  0.2: { src: cent20Img, scaleClass: 'scale-[1.30]' },
  0.5: { src: cent50Img, scaleClass: 'scale-[1.36]' },
};

const BASE = import.meta.env.BASE_URL;

const BANKNOTE_IMAGES: Record<5 | 10 | 20 | 50, string> = {
  5: `${BASE}assets/aistudio/5_____f731ab21.jpg`,
  10: `${BASE}assets/aistudio/10______dcea0dcb.jpg`,
  20: `${BASE}assets/aistudio/20_____fbc5da1a.jpeg`,
  50: `${BASE}assets/aistudio/50euro_4059eb7b.jpg`,
};

export function EuroVisual({ value, size = 'default' }: EuroVisualProps) {
  const uid = useId().replace(/:/g, '');
  const isCompact = size === 'compact';
  const boxHeight = isCompact ? 'h-[66px]' : 'h-[112px]';
  const coinSize = isCompact ? 'h-[60px] w-[60px]' : 'h-[106px] w-[106px]';
  const noteMaxHeight = isCompact ? 'max-h-[60px]' : 'max-h-[106px]';

  if (value === 0.1 || value === 0.2 || value === 0.5) {
    const coin = CENT_COIN_IMAGES[value];
    return (
      <div className={`flex ${boxHeight} w-full items-center justify-center`}>
        <div className={`flex ${coinSize} items-center justify-center overflow-hidden rounded-full bg-white`}>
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

  if (value === 1 || value === 2) {
    const isOne = value === 1;
    const ringLight = isOne ? '#f5d77f' : '#f1f5f9';
    const ringMid = isOne ? '#d4a438' : '#cbd5e1';
    const ringDark = isOne ? '#8f6716' : '#64748b';
    const coreLight = isOne ? '#f8fafc' : '#f7dc88';
    const coreMid = isOne ? '#cbd5e1' : '#d6a437';
    const coreDark = isOne ? '#64748b' : '#8c6314';

    const ringId = `euro-ring-${value}-${uid}`;
    const coreId = `euro-core-${value}-${uid}`;

    const stars = Array.from({ length: 12 }, (_, i) => {
      const angle = ((i * 30 - 90) * Math.PI) / 180;
      const x = 60 + 49 * Math.cos(angle);
      const y = 60 + 49 * Math.sin(angle);
      return (
        <circle
          key={i}
          cx={x.toFixed(1)}
          cy={y.toFixed(1)}
          r="1.8"
          fill="#fffbeb"
          opacity="0.95"
        />
      );
    });

    return (
      <div className={`flex ${boxHeight} w-full items-center justify-center`}>
        <svg
          className={`${coinSize} rounded-full drop-shadow-[0_5px_9px_rgba(24,34,56,0.28)]`}
          viewBox="0 0 120 120"
          role="img"
          aria-label={`Κέρμα ${value} ευρώ`}
        >
          <defs>
            <radialGradient id={ringId} cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor={ringLight} />
              <stop offset="58%" stopColor={ringMid} />
              <stop offset="100%" stopColor={ringDark} />
            </radialGradient>
            <radialGradient id={coreId} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor={coreLight} />
              <stop offset="55%" stopColor={coreMid} />
              <stop offset="100%" stopColor={coreDark} />
            </radialGradient>
          </defs>
          <circle cx="60" cy="60" r="57" fill={`url(#${ringId})`} stroke={ringDark} strokeWidth="2" />
          <circle
            cx="60"
            cy="60"
            r="53.5"
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.45"
            strokeWidth="1"
            strokeDasharray="1.5 2"
          />
          {stars}
          <circle cx="60" cy="60" r="39" fill={`url(#${coreId})`} stroke={coreDark} strokeWidth="1.8" />
          <circle cx="60" cy="60" r="36.5" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="0.9" />
          <path
            d="M62 28c6 2 12 7 13 13 1 5-4 8-3 13 1 4 6 6 5 11-1 6-7 11-12 13-4 1-7-3-10-1-3 2-3 7-7 6-4-1-6-7-4-12 2-5 6-8 6-13 0-5-5-9-3-14 2-6 9-18 15-16z"
            fill={coreDark}
            opacity="0.22"
          />
          <path
            d="M56 26v68M63 26v68M70 28v64"
            stroke={coreDark}
            strokeOpacity="0.24"
            strokeWidth="1"
          />
          <text
            x="43"
            y="71"
            textAnchor="middle"
            fontFamily="Georgia, serif"
            fontSize="38"
            fontWeight="700"
            fill="#1e293b"
            stroke="#ffffff"
            strokeWidth="0.6"
            strokeOpacity="0.6"
          >
            {value}
          </text>
          <text
            x="74"
            y="61"
            textAnchor="middle"
            fontFamily="Nunito, sans-serif"
            fontSize="11"
            fontWeight="900"
            letterSpacing="0.5"
            fill="#1e293b"
          >
            EURO
          </text>
        </svg>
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
