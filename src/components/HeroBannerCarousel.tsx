import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Pause,
  Play,
  Sparkles,
  Youtube,
} from 'lucide-react';
import type { BannerSettings, LanguageCode, ListingItem } from '../types';
import { HERO_BANNER_IMAGE } from '../data/seed';
import { formatEtb } from '../utils/format';
import {
  buildYouTubeEmbedUrl,
  buildYouTubeWatchUrl,
  clampSlideDurationSec,
  extractYouTubeId,
  sanitizeBannerImageUrl,
} from '../utils/youtube';
import { localizeListingType } from '../i18n/uiStrings';

const HERO_COFFEE_IMAGE = '/src/assets/images/listing_habesha_coffee_1797771892559.jpg';

interface HeroBannerCarouselProps {
  lang: LanguageCode;
  bannerSettings: BannerSettings;
  latestListings: ListingItem[];
  heroImageAlt: string;
  onOpenListing: (listing: ListingItem) => void;
}

type ResolvedSlide =
  | {
      key: string;
      kind: 'dual-default';
      title: string;
      subtitle?: string;
      primaryImg: string;
      secondaryImg: string;
      durationSec: number;
    }
  | {
      key: string;
      kind: 'image';
      title: string;
      subtitle?: string;
      mediaUrl: string;
      durationSec: number;
    }
  | {
      key: string;
      kind: 'youtube';
      title: string;
      subtitle?: string;
      videoId: string;
      durationSec: number;
    }
  | {
      key: string;
      kind: 'listing';
      listing: ListingItem;
      durationSec: number;
    };

export function HeroBannerCarousel({
  lang,
  bannerSettings,
  latestListings,
  heroImageAlt,
  onOpenListing,
}: HeroBannerCarouselProps) {
  const isAm = lang === 'am' || lang === 'ti';
  const defaultInterval = clampSlideDurationSec(bannerSettings.slideIntervalSec, 8);

  const slides = useMemo<ResolvedSlide[]>(() => {
    const queue: ResolvedSlide[] = [];
    const activeAdminSlides = (bannerSettings.slides ?? []).filter((s) => s.active !== false);

    activeAdminSlides.forEach((slide, idx) => {
      const durationSec = clampSlideDurationSec(slide.durationSec ?? defaultInterval, defaultInterval);
      const title = (isAm ? slide.titleAm : slide.titleEn || slide.titleAm) || '';
      const subtitle = isAm ? slide.subtitleAm : slide.subtitleEn || slide.subtitleAm;

      if (slide.kind === 'youtube') {
        const videoId = extractYouTubeId(slide.youtubeId || slide.mediaUrl);
        if (videoId) {
          queue.push({
            key: `yt-${slide.id}`,
            kind: 'youtube',
            title: title || (isAm ? 'ማራኪ ገበያ ቪዲዮ' : 'Maraki Gebeya Video'),
            subtitle,
            videoId,
            durationSec,
          });
        }
        return;
      }

      const safeUrl = sanitizeBannerImageUrl(slide.mediaUrl);
      if (!safeUrl) return;

      if (idx === 0 && safeUrl === HERO_BANNER_IMAGE) {
        queue.push({
          key: `img-${slide.id}`,
          kind: 'dual-default',
          title,
          subtitle,
          primaryImg: HERO_BANNER_IMAGE,
          secondaryImg: HERO_COFFEE_IMAGE,
          durationSec,
        });
      } else {
        queue.push({
          key: `img-${slide.id}`,
          kind: 'image',
          title,
          subtitle,
          mediaUrl: safeUrl,
          durationSec,
        });
      }
    });

    if (bannerSettings.includeLatestListings && latestListings.length > 0) {
      const limit = Math.max(1, Math.min(10, Math.round(bannerSettings.latestListingsCount || 4)));
      latestListings.slice(0, limit).forEach((listing) => {
        queue.push({
          key: `lst-${listing.id}`,
          kind: 'listing',
          listing,
          durationSec: defaultInterval,
        });
      });
    }

    if (queue.length === 0) {
      queue.push({
        key: 'fallback-default',
        kind: 'dual-default',
        title: isAm ? 'ማራኪ ገበያ' : 'Maraki Gebeya',
        primaryImg: HERO_BANNER_IMAGE,
        secondaryImg: HERO_COFFEE_IMAGE,
        durationSec: defaultInterval,
      });
    }

    return queue;
  }, [bannerSettings, defaultInterval, isAm, latestListings]);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeIndex = slides.length > 0 ? index % slides.length : 0;
  const activeSlide = slides[safeIndex];
  const autoPlay = bannerSettings.autoSlideEnabled && !paused && slides.length > 1;

  useEffect(() => {
    if (!autoPlay || !activeSlide) return;
    const ms = activeSlide.durationSec * 1000;
    const timer = window.setTimeout(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, ms);
    return () => window.clearTimeout(timer);
  }, [autoPlay, activeSlide, slides.length, safeIndex]);

  const goPrev = () => setIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const goNext = () => setIndex((prev) => (prev + 1) % slides.length);

  const formatBadgeDuration = (sec: number) => {
    if (sec >= 60 && sec % 60 === 0) return `${sec / 60}${isAm ? ' ደቂቃ' : 'm'}`;
    if (sec >= 60) return `${(sec / 60).toFixed(1)}${isAm ? ' ደቂቃ' : 'm'}`;
    return `${sec}${isAm ? ' ሰ' : 's'}`;
  };

  return (
    <div className="lg:col-span-5 relative min-h-[240px] sm:min-h-[280px] lg:min-h-full overflow-hidden rounded-b-2xl lg:rounded-b-none lg:rounded-r-2xl group">
      {/* Golden diagonal accent bar matching Merkato & Emerald hero geometry */}
      <div
        aria-hidden="true"
        className="hidden lg:block absolute inset-y-0 -left-10 w-24 bg-mk-accent -skew-x-12 z-[1] pointer-events-none"
      />

      <div className="relative h-full w-full lg:merkato-slash-panel bg-mk-primary-hover overflow-hidden">
        {activeSlide.kind === 'dual-default' && (
          <div className="relative h-full w-full">
            <img
              src={activeSlide.primaryImg}
              alt={heroImageAlt}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="hidden sm:block absolute inset-y-0 right-0 w-[44%] border-l-[5px] border-white merkato-photo-slice overflow-hidden shadow-lg"
            >
              <img
                src={activeSlide.secondaryImg}
                alt=""
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            {(activeSlide.title || activeSlide.subtitle) && (
              <div className="absolute left-3 sm:left-16 lg:left-24 bottom-9 max-w-[260px] rounded-xl bg-black/60 backdrop-blur-sm px-3 py-2 text-white pointer-events-none">
                {activeSlide.title && (
                  <p className="text-xs font-bold leading-snug line-clamp-1">{activeSlide.title}</p>
                )}
                {activeSlide.subtitle && (
                  <p className="text-[11px] text-white/85 leading-snug line-clamp-1">{activeSlide.subtitle}</p>
                )}
              </div>
            )}
          </div>
        )}

        {activeSlide.kind === 'image' && (
          <div className="relative h-full w-full">
            <img
              src={activeSlide.mediaUrl}
              alt={activeSlide.title || heroImageAlt}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/70 via-black/30 to-transparent pointer-events-none" />
            {(activeSlide.title || activeSlide.subtitle) && (
              <div className="absolute left-3 sm:left-16 lg:left-24 right-4 bottom-9 text-white pointer-events-none">
                {activeSlide.title && (
                  <p className="text-sm font-bold leading-snug line-clamp-1 drop-shadow">{activeSlide.title}</p>
                )}
                {activeSlide.subtitle && (
                  <p className="text-xs text-white/90 line-clamp-1 drop-shadow">{activeSlide.subtitle}</p>
                )}
              </div>
            )}
          </div>
        )}

        {activeSlide.kind === 'youtube' && (
          <div className="relative h-full w-full bg-black">
            <iframe
              key={activeSlide.videoId}
              src={buildYouTubeEmbedUrl(activeSlide.videoId)}
              title={activeSlide.title || 'YouTube Video'}
              className="h-full w-full border-0"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              sandbox="allow-scripts allow-same-origin allow-presentation"
            />
            <div className="absolute top-3 left-3 sm:left-16 lg:left-24 right-3 flex items-center justify-between gap-2 pointer-events-none">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/70 backdrop-blur-sm px-2.5 py-1 text-[11px] font-semibold text-white">
                <Youtube className="h-3.5 w-3.5 text-red-500" aria-hidden="true" />
                <span className="truncate max-w-[160px]">{activeSlide.title}</span>
              </span>
              <a
                href={buildYouTubeWatchUrl(activeSlide.videoId)}
                target="_blank"
                rel="noopener noreferrer"
                className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-black/70 hover:bg-black/90 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors"
              >
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                <span>YouTube</span>
              </a>
            </div>
          </div>
        )}

        {activeSlide.kind === 'listing' && (
          <button
            type="button"
            onClick={() => onOpenListing(activeSlide.listing)}
            className="relative block h-full w-full text-left cursor-pointer"
          >
            {activeSlide.listing.images?.[0] ? (
              <img
                src={activeSlide.listing.images[0]}
                alt={isAm ? activeSlide.listing.titleAm || activeSlide.listing.title : activeSlide.listing.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.02]"
              />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-mk-primary-hover to-mk-primary flex items-center justify-center">
                <Sparkles className="h-12 w-12 text-white/60" aria-hidden="true" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/20" />
            <div className="absolute top-3 left-3 sm:left-16 lg:left-24 inline-flex items-center gap-1.5 rounded-full bg-mk-accent px-2.5 py-1 text-[11px] font-extrabold text-[#1F1612] shadow-sm">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>{isAm ? 'አዲስ ፖስት' : 'NEW POST'}</span>
              <span className="opacity-70">·</span>
              <span>{localizeListingType(activeSlide.listing.listingType, lang)}</span>
            </div>
            <div className="absolute left-3 sm:left-16 lg:left-24 right-4 bottom-10 text-white space-y-1">
              <p className="text-sm sm:text-base font-extrabold leading-snug line-clamp-2 drop-shadow">
                {isAm && activeSlide.listing.titleAm ? activeSlide.listing.titleAm : activeSlide.listing.title}
              </p>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-extrabold text-mk-accent tabular-nums">
                  {formatEtb(activeSlide.listing.priceEtb, lang)}
                </span>
                <span className="text-white/80">·</span>
                <span className="text-white/90 truncate max-w-[200px]">
                  {activeSlide.listing.locationLabel}
                </span>
              </div>
            </div>
          </button>
        )}

        {/* Controls: prev / next / pause / pagination dots */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label={isAm ? 'ቀዳሚ ስላይድ' : 'Previous slide'}
              className="absolute left-2 sm:left-12 lg:left-16 top-1/2 -translate-y-1/2 z-10 h-8 w-8 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={isAm ? 'ቀጣይ ስላይድ' : 'Next slide'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 h-8 w-8 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="absolute bottom-2.5 left-3 sm:left-16 lg:left-24 right-3 z-10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5" role="tablist" aria-label={isAm ? 'የባነር ስላይዶች' : 'Banner slides'}>
                {slides.map((s, idx) => (
                  <button
                    key={s.key}
                    type="button"
                    role="tab"
                    aria-selected={idx === safeIndex}
                    aria-label={`${isAm ? 'ስላይድ' : 'Slide'} ${idx + 1}`}
                    onClick={() => setIndex(idx)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === safeIndex ? 'w-6 bg-mk-accent' : 'w-2 bg-white/55 hover:bg-white/85'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <span className="rounded-full bg-black/50 backdrop-blur-sm px-2 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                  {safeIndex + 1}/{slides.length} · {formatBadgeDuration(activeSlide.durationSec)}
                </span>
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  aria-label={paused ? (isAm ? 'አስጀምር' : 'Play auto-slide') : (isAm ? 'አቁም' : 'Pause auto-slide')}
                  className="h-6 w-6 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center backdrop-blur-sm cursor-pointer"
                >
                  {paused ? <Play className="h-3 w-3" aria-hidden="true" /> : <Pause className="h-3 w-3" aria-hidden="true" />}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
