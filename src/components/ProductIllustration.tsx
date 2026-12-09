import { useEffect, useState } from 'react';
import type { ProductId } from '../types/supermarket';

interface ProductIllustrationProps {
  id: ProductId;
  name: string;
  image?: string;
  size?: 'card' | 'thumb';
  tint: string;
  borderTint: string;
  quantityBadge?: number;
}

const BUILTIN_IDS = new Set([
  'bread',
  'milk',
  'juice',
  'pasta',
  'cheese',
  'cereal',
  'cookies',
  'coffee',
  'honey',
  'olive_oil',
  'yogurt',
  'deodorant',
  'pads',
]);

export function ProductIllustration({
  id,
  name,
  image,
  size = 'card',
  tint,
  borderTint,
  quantityBadge,
}: ProductIllustrationProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [image]);

  const dims =
    size === 'card'
      ? 'h-[5.5rem] w-[5.5rem] sm:h-[6rem] sm:w-[6rem] rounded-[1rem] p-1'
      : 'h-10 w-10 rounded-[0.625rem] p-0.5';

  const innerRadius = size === 'card' ? 'rounded-[12px]' : 'rounded-[7px]';
  const svgSize = size === 'card' ? 'h-16 w-16' : 'h-7 w-7';

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center border bg-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.7)] ${dims}`}
      style={{ borderColor: borderTint }}
      aria-hidden={size === 'thumb' ? true : undefined}
    >
      <div
        className={`flex h-full w-full items-center justify-center overflow-hidden ${innerRadius}`}
        style={{ backgroundColor: tint }}
      >
        {image && !imgFailed ? (
          <img
            src={image}
            alt={size === 'card' ? name : ''}
            loading="lazy"
            draggable={false}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <svg className={svgSize} viewBox="0 0 64 64" role="img" aria-label={name}>
            {id === 'bread' && (
              <g>
                <path
                  d="M10 38c0-11 9-18 22-18s22 7 22 18v7c0 3-2.5 5-5.5 5h-33C12.5 50 10 48 10 45v-7z"
                  fill="#d97706"
                  stroke="#78350f"
                  strokeWidth="2.5"
                />
                <path d="M14 36c3-7 10-11 18-11s15 4 18 11" fill="#f59e0b" />
                <path
                  d="M22 25l4 7M32 23l3 8M42 26l2 6"
                  stroke="#fef3c7"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </g>
            )}
            {id === 'milk' && (
              <g>
                <path
                  d="M20 22l5-10h14l5 10v30a3 3 0 0 1-3 3H23a3 3 0 0 1-3-3V22z"
                  fill="#ffffff"
                  stroke="#1e3a8a"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <rect x="25" y="9" width="14" height="5" rx="1.5" fill="#3b82f6" stroke="#1e3a8a" strokeWidth="2" />
                <rect x="20" y="29" width="24" height="14" fill="#dbeafe" />
                <circle cx="32" cy="36" r="4.5" fill="#2563eb" />
                <path d="M21 22h22" stroke="#1e3a8a" strokeWidth="2" />
              </g>
            )}
            {id === 'juice' && (
              <g>
                <rect x="19" y="18" width="26" height="36" rx="4" fill="#fb923c" stroke="#9a3412" strokeWidth="2.5" />
                <path d="M36 18l5-9h6" fill="none" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="32" cy="36" r="8" fill="#fed7aa" stroke="#ea580c" strokeWidth="2" />
                <path d="M32 28c2-2 4-2 5 0" stroke="#15803d" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              </g>
            )}
            {id === 'pasta' && (
              <g>
                <rect x="16" y="16" width="32" height="38" rx="4" fill="#fef08a" stroke="#a16207" strokeWidth="2.5" />
                <rect x="20" y="25" width="24" height="18" rx="2" fill="#dc2626" />
                <path
                  d="M24 16v34M29 16v34M35 16v34M40 16v34"
                  stroke="#eab308"
                  strokeWidth="2"
                  opacity="0.7"
                />
                <rect x="20" y="27" width="24" height="14" rx="2" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.5" />
                <circle cx="32" cy="34" r="4" fill="#fef08a" />
              </g>
            )}
            {id === 'cheese' && (
              <g>
                <path
                  d="M11 45L36 16c9 5 16 14 17 29H11z"
                  fill="#facc15"
                  stroke="#a16207"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <path d="M11 45h42v6a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2v-6z" fill="#eab308" stroke="#a16207" strokeWidth="2.5" />
                <circle cx="29" cy="38" r="3.5" fill="#fef9c3" stroke="#ca8a04" strokeWidth="1.5" />
                <circle cx="40" cy="34" r="2.8" fill="#fef9c3" stroke="#ca8a04" strokeWidth="1.5" />
                <circle cx="44" cy="42" r="2" fill="#fef9c3" stroke="#ca8a04" strokeWidth="1.5" />
              </g>
            )}
            {id === 'cereal' && (
              <g>
                <rect x="16" y="11" width="32" height="42" rx="4" fill="#f97316" stroke="#7c2d12" strokeWidth="2.5" />
                <rect x="21" y="18" width="22" height="22" rx="3" fill="#fff7ed" />
                <path d="M24 31c0 4 3.5 7 8 7s8-3 8-7H24z" fill="#92400e" />
                <circle cx="28" cy="28" r="2.2" fill="#facc15" />
                <circle cx="33" cy="27" r="2.2" fill="#fb923c" />
                <circle cx="36" cy="29" r="2.2" fill="#facc15" />
              </g>
            )}
            {id === 'cookies' && (
              <g>
                <circle cx="26" cy="36" r="14" fill="#d97706" stroke="#78350f" strokeWidth="2.5" />
                <circle cx="40" cy="27" r="12" fill="#f59e0b" stroke="#78350f" strokeWidth="2.5" />
                <circle cx="21" cy="32" r="2.2" fill="#451a03" />
                <circle cx="29" cy="39" r="2.4" fill="#451a03" />
                <circle cx="23" cy="43" r="1.8" fill="#451a03" />
                <circle cx="37" cy="24" r="2" fill="#451a03" />
                <circle cx="44" cy="29" r="2.2" fill="#451a03" />
                <circle cx="38" cy="32" r="1.8" fill="#451a03" />
              </g>
            )}
            {id === 'coffee' && (
              <g>
                <rect x="18" y="16" width="28" height="37" rx="4" fill="#78350f" stroke="#451a03" strokeWidth="2.5" />
                <path d="M18 16l4-5h20l4 5" fill="#92400e" stroke="#451a03" strokeWidth="2.5" strokeLinejoin="round" />
                <rect x="22" y="25" width="20" height="16" rx="2" fill="#fef3c7" />
                <ellipse cx="32" cy="33" rx="4.5" ry="6" fill="#451a03" />
                <path d="M32 28c1.5 2 1.5 8 0 10" stroke="#fef3c7" strokeWidth="1.5" fill="none" />
              </g>
            )}
            {id === 'honey' && (
              <g>
                <rect x="20" y="21" width="24" height="31" rx="7" fill="#f59e0b" stroke="#78350f" strokeWidth="2.5" />
                <rect x="22" y="13" width="20" height="8" rx="2" fill="#b45309" stroke="#78350f" strokeWidth="2.5" />
                <rect x="23" y="30" width="18" height="12" rx="2" fill="#fef9c3" stroke="#ca8a04" strokeWidth="1.5" />
                <polygon points="32,32 36,34.5 36,38.5 32,41 28,38.5 28,34.5" fill="#f59e0b" />
              </g>
            )}
            {id === 'olive_oil' && (
              <g>
                <rect x="28" y="10" width="8" height="7" rx="1.5" fill="#78350f" stroke="#365314" strokeWidth="2" />
                <path
                  d="M27 17h10l5 12v21a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4V29l5-12z"
                  fill="#84cc16"
                  stroke="#365314"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <rect x="24" y="31" width="16" height="14" rx="2" fill="#fefce8" stroke="#4d7c0f" strokeWidth="1.5" />
                <circle cx="32" cy="38" r="3.5" fill="#65a30d" />
              </g>
            )}
            {id === 'yogurt' && (
              <g>
                <path
                  d="M16 24h32l-4 24a3 3 0 0 1-3 2.5H23a3 3 0 0 1-3-2.5L16 24z"
                  fill="#ffffff"
                  stroke="#475569"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <rect x="14" y="19" width="36" height="6" rx="2.5" fill="#38bdf8" stroke="#0369a1" strokeWidth="2" />
                <path d="M24 19c2-4 5-6 8-6s6 2 8 6" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
                <circle cx="32" cy="36" r="5" fill="#e0f2fe" />
              </g>
            )}
            {id === 'deodorant' && (
              <g>
                <rect x="22" y="24" width="20" height="29" rx="4" fill="#ffffff" stroke="#0369a1" strokeWidth="2.5" />
                <path d="M23 18a9 9 0 0 1 18 0v6H23v-6z" fill="#38bdf8" stroke="#0369a1" strokeWidth="2.5" />
                <rect x="26" y="32" width="12" height="11" rx="2" fill="#e0f2fe" />
                <path d="M29 38h6" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
              </g>
            )}
            {id === 'pads' && (
              <g>
                <rect x="15" y="16" width="34" height="36" rx="5" fill="#fbcfe8" stroke="#be185d" strokeWidth="2.5" />
                <rect x="21" y="23" width="22" height="22" rx="4" fill="#ffffff" stroke="#f472b6" strokeWidth="1.8" />
                <path d="M32 27v14M26 34h12" stroke="#db2777" strokeWidth="2.2" strokeLinecap="round" />
              </g>
            )}
            {!BUILTIN_IDS.has(id) && (
              <g>
                <path
                  d="M17 24h30l-3 28a3 3 0 0 1-3 2.5H23a3 3 0 0 1-3-2.5L17 24z"
                  fill="#ffffff"
                  stroke="#4263eb"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <path
                  d="M24 24v-4a8 8 0 0 1 16 0v4"
                  fill="none"
                  stroke="#364fc7"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <circle cx="32" cy="39" r="6" fill="#edf2ff" stroke="#4263eb" strokeWidth="2" />
                <path
                  d="M29.5 39l1.8 1.8 3.5-3.6"
                  fill="none"
                  stroke="#15803d"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            )}
          </svg>
        )}
      </div>

      {quantityBadge !== undefined && quantityBadge > 0 && (
        <span
          className="absolute -right-1.5 -top-1.5 rounded-lg border-2 border-white bg-[var(--brand)] px-2 py-0.5 text-[0.78rem] font-black leading-tight tabular-nums text-white shadow-sm"
          aria-hidden="true"
        >
          ×{quantityBadge}
        </span>
      )}
    </div>
  );
}
