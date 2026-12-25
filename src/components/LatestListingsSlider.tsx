import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Sparkles } from 'lucide-react';
import type { LanguageCode, ListingItem } from '../types';
import { formatEtb } from '../utils/format';

interface LatestListingsSliderProps {
  lang: LanguageCode;
  listings: ListingItem[];
  onOpenListing: (listing: ListingItem) => void;
  onSeeAll: () => void;
  intervalMs?: number;
}

export function LatestListingsSlider({
  lang,
  listings,
  onOpenListing,
  onSeeAll,
  intervalMs = 3500,
}: LatestListingsSliderProps) {
  const isAm = lang === 'am' || lang === 'ti';
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);

  const items = listings.slice(0, 10);

  const stepScroll = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = 280;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 4) return;
    if (dir === 1) {
      if (el.scrollLeft >= maxScroll - 8) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollTo({ left: Math.min(maxScroll, el.scrollLeft + step), behavior: 'smooth' });
      }
    } else {
      if (el.scrollLeft <= 8) {
        el.scrollTo({ left: maxScroll, behavior: 'smooth' });
      } else {
        el.scrollTo({ left: Math.max(0, el.scrollLeft - step), behavior: 'smooth' });
      }
    }
  };

  useEffect(() => {
    if (paused || hovered || items.length <= 1) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      stepScroll(1);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [paused, hovered, items.length, intervalMs]);

  if (items.length === 0) return null;

  return (
    <section
      aria-label={isAm ? 'አዳዲስ የተለጠፉ' : 'Latest Posts'}
      className="space-y-2.5"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setHovered(true)}
      onBlurCapture={() => setHovered(false)}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-mk-text flex items-center gap-1.5">
          <Sparkles className="h-4 w-4 text-mk-accent" aria-hidden="true" />
          <span>{isAm ? 'አዳዲስ የተለጠፉ ማስታወቂያዎች' : 'Latest New Listings'}</span>
        </h2>

        <div className="flex items-center gap-1.5">
          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => stepScroll(-1)}
                aria-label={isAm ? 'ቀዳሚ ማስታወቂያ' : 'Previous listing'}
                className="h-7 w-7 rounded-lg border border-mk-border bg-white hover:border-mk-primary text-mk-body flex items-center justify-center cursor-pointer transition-colors"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? (isAm ? 'አውቶ ስላይድ አስጀምር' : 'Play slider') : (isAm ? 'አውቶ ስላይድ አቁም' : 'Pause slider')}
                className="h-7 w-7 rounded-lg border border-mk-border bg-white hover:border-mk-primary text-mk-body flex items-center justify-center cursor-pointer transition-colors"
              >
                {paused ? <Play className="h-3 w-3" aria-hidden="true" /> : <Pause className="h-3 w-3" aria-hidden="true" />}
              </button>
              <button
                type="button"
                onClick={() => stepScroll(1)}
                aria-label={isAm ? 'ቀጣይ ማስታወቂያ' : 'Next listing'}
                className="h-7 w-7 rounded-lg border border-mk-border bg-white hover:border-mk-primary text-mk-body flex items-center justify-center cursor-pointer transition-colors"
              >
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onSeeAll}
            className="ml-1 text-xs font-semibold text-mk-primary hover:underline cursor-pointer whitespace-nowrap"
          >
            {isAm ? 'ሁሉንም እይ' : 'See all'}
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="flex gap-3 overflow-x-auto no-scrollbar pb-1 snap-x snap-mandatory scroll-smooth"
      >
        {items.map((item) => (
          <button
            key={`latest-${item.id}`}
            type="button"
            onClick={() => onOpenListing(item)}
            className="snap-start flex items-center gap-3 min-w-[248px] sm:min-w-[268px] max-w-[300px] shrink-0 rounded-xl border border-mk-border bg-white hover:border-mk-primary p-2 text-left transition-all cursor-pointer group"
          >
            <div className="h-14 w-16 rounded-lg overflow-hidden bg-mk-skeleton shrink-0 relative">
              {item.images?.[0] ? (
                <img
                  src={item.images[0]}
                  alt={isAm && item.titleAm ? item.titleAm : item.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center text-mk-primary/50">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                </div>
              )}
              <span className="absolute top-1 left-1 rounded bg-mk-accent px-1 py-0.5 text-[9px] font-extrabold text-[#1F1612] leading-none">
                {isAm ? 'አዲስ' : 'NEW'}
              </span>
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="text-xs font-bold text-mk-text truncate group-hover:text-mk-primary transition-colors">
                {isAm && item.titleAm ? item.titleAm : item.title}
              </p>
              <p className="text-xs font-extrabold text-mk-primary tabular-nums">
                {formatEtb(item.priceEtb, lang)}
              </p>
              <p className="text-[10px] text-mk-muted truncate">{item.locationLabel}</p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
