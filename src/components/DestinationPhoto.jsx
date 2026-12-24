import { useEffect, useMemo, useState } from 'react';
import {
  Trees,
  Waves,
  Sparkles,
  Landmark,
  Ticket,
  ShoppingBag,
  Compass,
} from 'lucide-react';
import {
  getCityHeroPhoto,
  getCuratedDestinationPhoto,
  isValidPhotoUrl,
  upgradeWikimediaWidth,
} from '../data/curatedPhotos';
import { formatCategoryLabel } from '../utils/mlEngine';

const SAGE_CATEGORIES = new Set(['Cagar Alam', 'Bahari', 'Tempat Ibadah']);

const CATEGORY_META = {
  'Cagar Alam': { Icon: Trees, tone: 'sage' },
  Bahari: { Icon: Waves, tone: 'sage' },
  'Tempat Ibadah': { Icon: Sparkles, tone: 'sage' },
  Budaya: { Icon: Landmark, tone: 'peach' },
  'Taman Hiburan': { Icon: Ticket, tone: 'peach' },
  'Pusat Perbelanjaan': { Icon: ShoppingBag, tone: 'peach' },
};

function ContourPatternSvg({ strokeColor }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 200"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
    >
      <path
        d="M-20 40 C 40 10, 100 80, 170 45 C 235 15, 285 65, 340 35"
        fill="none"
        stroke={strokeColor}
        strokeWidth="1"
      />
      <path
        d="M-20 75 C 50 45, 115 115, 185 78 C 245 45, 290 95, 340 70"
        fill="none"
        stroke={strokeColor}
        strokeWidth="1"
      />
      <path
        d="M-20 112 C 45 85, 125 148, 195 112 C 255 82, 295 128, 340 106"
        fill="none"
        stroke={strokeColor}
        strokeWidth="1"
      />
      <path
        d="M-20 150 C 55 120, 120 185, 200 148 C 260 118, 300 164, 340 142"
        fill="none"
        stroke={strokeColor}
        strokeWidth="1"
      />
      <circle
        cx="255"
        cy="54"
        r="34"
        fill="none"
        stroke={strokeColor}
        strokeWidth="0.9"
      />
      <circle
        cx="255"
        cy="54"
        r="20"
        fill="none"
        stroke={strokeColor}
        strokeWidth="0.9"
      />
      <circle
        cx="58"
        cy="148"
        r="28"
        fill="none"
        stroke={strokeColor}
        strokeWidth="0.9"
      />
    </svg>
  );
}

export default function DestinationPhoto({
  name,
  city,
  category,
  imageUrl,
  variant = 'card',
  useCityHero = false,
  fallbackLabel,
  className = 'w-full h-full object-cover',
}) {
  const targetWidth = variant === 'hero' ? 1200 : 800;

  // Prioritas foto yang 100% spesifik tempatnya (tanpa foto landmark lain):
  // 1) Hero kota (hanya bila useCityHero=true)
  // 2) Kurasi spesifik berdasarkan nama tempat di curatedPhotos.js
  // 3) image_url dari destinations.json (lolos filter & upgrade ukuran bucket Wikimedia)
  const candidates = useMemo(() => {
    const list = [];

    if (useCityHero) {
      const heroUrl = getCityHeroPhoto(city);
      if (heroUrl && isValidPhotoUrl(heroUrl)) {
        list.push(upgradeWikimediaWidth(heroUrl, targetWidth));
      }
    }

    const curatedUrl = getCuratedDestinationPhoto(name);
    if (curatedUrl && isValidPhotoUrl(curatedUrl)) {
      const upgraded = upgradeWikimediaWidth(curatedUrl, targetWidth);
      if (!list.includes(upgraded)) {
        list.push(upgraded);
      }
    }

    if (imageUrl && isValidPhotoUrl(imageUrl)) {
      const upgraded = upgradeWikimediaWidth(imageUrl, targetWidth);
      if (!list.includes(upgraded)) {
        list.push(upgraded);
      }
    }

    return list;
  }, [name, city, imageUrl, targetWidth, useCityHero]);

  const candidatesKey = candidates.join('|');
  const [candidateIndex, setCandidateIndex] = useState(0);
  const [showEditorial, setShowEditorial] = useState(candidates.length === 0);

  useEffect(() => {
    setCandidateIndex(0);
    setShowEditorial(candidates.length === 0);
  }, [candidatesKey, candidates.length]);

  const activeSrc = candidates[candidateIndex];
  const altText = name || fallbackLabel || city || 'Destinasi wisata Indonesia';

  const handleError = () => {
    if (candidateIndex + 1 < candidates.length) {
      setCandidateIndex((prev) => prev + 1);
    } else {
      setShowEditorial(true);
    }
  };

  if (!showEditorial && activeSrc) {
    return (
      <img
        src={activeSrc}
        alt={altText}
        loading={variant === 'hero' ? 'eager' : 'lazy'}
        decoding="async"
        onError={handleError}
        className={className}
      />
    );
  }

  // Editorial Card Fallback (bukan foto tempat lain)
  const meta = CATEGORY_META[category] || {
    Icon: Compass,
    tone: SAGE_CATEGORIES.has(category) ? 'sage' : 'peach',
  };
  const isSage = meta.tone === 'sage';
  const Icon = meta.Icon;

  const bgHex = isSage ? '#E3EFEA' : '#FDEEE4';
  const accentClass = isSage ? 'text-primary' : 'text-cta';
  const strokeColor = isSage ? '#0F5C5C' : '#C95B6B';

  const categoryText = formatCategoryLabel(category) || fallbackLabel || '';
  const editorialLabel =
    categoryText && city
      ? `${categoryText} · ${city}`
      : categoryText || city || 'Destinasi Wisata';

  return (
    <div
      role="img"
      aria-label={altText}
      style={{ backgroundColor: bgHex }}
      className={`${className} relative overflow-hidden flex flex-col items-center justify-center text-center select-none px-2 py-2`}
    >
      <ContourPatternSvg strokeColor={strokeColor} />
      <div className="relative z-10 flex flex-col items-center justify-center gap-1 max-w-full">
        <span
          className={`w-8 h-8 rounded-full bg-white/75 border border-white flex items-center justify-center shrink-0 ${accentClass}`}
        >
          <Icon className="w-4 h-4" strokeWidth={1.8} />
        </span>
        <span className="font-heading font-semibold text-[10px] sm:text-[11px] leading-tight text-text-primary/85 line-clamp-1 max-w-full">
          {editorialLabel}
        </span>
      </div>
    </div>
  );
}
