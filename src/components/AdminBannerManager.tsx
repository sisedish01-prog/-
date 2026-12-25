import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clock,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Youtube,
} from 'lucide-react';
import type { BannerSettings, BannerSlide, LanguageCode } from '../types';
import { HERO_BANNER_IMAGE } from '../data/seed';
import {
  buildYouTubeThumbnailUrl,
  clampSlideDurationSec,
  extractYouTubeId,
  sanitizeBannerImageUrl,
} from '../utils/youtube';

interface AdminBannerManagerProps {
  lang: LanguageCode;
  bannerSettings: BannerSettings;
  onSaveBannerSettings: (payload: BannerSettings) => Promise<{ ok: boolean; error?: string }>;
  onUploadBannerImage?: (file: File) => Promise<{ ok: boolean; url?: string; error?: string }>;
}

const BUILTIN_IMAGES = [
  { labelAm: 'አዲስ አበባ ገበያ', labelEn: 'Addis Marketplace', url: HERO_BANNER_IMAGE },
  {
    labelAm: 'የኢትዮጵያ ቡና',
    labelEn: 'Ethiopian Coffee',
    url: '/src/assets/images/listing_habesha_coffee_1797771892559.jpg',
  },
];

export function AdminBannerManager({
  lang,
  bannerSettings,
  onSaveBannerSettings,
  onUploadBannerImage,
}: AdminBannerManagerProps) {
  const isAm = lang === 'am' || lang === 'ti';

  const [autoSlideEnabled, setAutoSlideEnabled] = useState(bannerSettings.autoSlideEnabled);
  const [intervalUnit, setIntervalUnit] = useState<'sec' | 'min'>(
    bannerSettings.slideIntervalSec >= 60 && bannerSettings.slideIntervalSec % 60 === 0 ? 'min' : 'sec'
  );
  const [intervalValue, setIntervalValue] = useState(
    bannerSettings.slideIntervalSec >= 60 && bannerSettings.slideIntervalSec % 60 === 0
      ? String(bannerSettings.slideIntervalSec / 60)
      : String(bannerSettings.slideIntervalSec)
  );
  const [includeLatestListings, setIncludeLatestListings] = useState(bannerSettings.includeLatestListings);
  const [latestListingsCount, setLatestListingsCount] = useState(bannerSettings.latestListingsCount);
  const [slides, setSlides] = useState<BannerSlide[]>(bannerSettings.slides ?? []);

  // YouTube slide composer
  const [ytUrl, setYtUrl] = useState('');
  const [ytTitle, setYtTitle] = useState('');
  const [ytDurationMin, setYtDurationMin] = useState('1');
  const [ytError, setYtError] = useState('');

  // Image slide composer
  const [imgUrl, setImgUrl] = useState('');
  const [imgTitle, setImgTitle] = useState('');
  const [imgSubtitle, setImgSubtitle] = useState('');
  const [imgDurationSec, setImgDurationSec] = useState('');
  const [imgError, setImgError] = useState('');
  const [imgUploading, setImgUploading] = useState(false);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const previewYtId = extractYouTubeId(ytUrl);

  const computedIntervalSec = () => {
    const parsed = Number(intervalValue);
    if (!Number.isFinite(parsed) || parsed <= 0) return 8;
    const rawSec = intervalUnit === 'min' ? parsed * 60 : parsed;
    return clampSlideDurationSec(rawSec, 8);
  };

  function handleAddYouTubeSlide() {
    setYtError('');
    const videoId = extractYouTubeId(ytUrl);
    if (!videoId) {
      setYtError(
        isAm
          ? 'እባክዎ ትክክለኛ የYouTube ሊንክ (watch?v=... ወይም youtu.be/...) ይለጥፉ።'
          : 'Please paste a valid YouTube URL (youtube.com/watch?v=... or youtu.be/...).'
      );
      return;
    }
    const rawMin = Number(ytDurationMin);
    const durationSec = Number.isFinite(rawMin) && rawMin > 0 ? clampSlideDurationSec(rawMin * 60, 60) : 60;
    const newSlide: BannerSlide = {
      id: `bnr-yt-${Date.now()}`,
      kind: 'youtube',
      titleAm: ytTitle.trim() || (isAm ? 'ማራኪ ገበያ ቪዲዮ' : 'Maraki Gebeya Video'),
      titleEn: ytTitle.trim() || 'Maraki Gebeya Video',
      mediaUrl: `https://www.youtube.com/watch?v=${videoId}`,
      youtubeId: videoId,
      durationSec,
      active: true,
    };
    setSlides((prev) => [...prev, newSlide]);
    setYtUrl('');
    setYtTitle('');
    setFeedback({
      kind: 'ok',
      text: isAm
        ? 'YouTube ቪዲዮ ወደ ዝርዝሩ ተጨምሯል። ለማተም «ለውጦችን አስቀምጥ» የሚለውን ይጫኑ።'
        : 'YouTube video added to queue. Click "Save Changes" to publish live.',
    });
  }

  function handleAddImageSlide() {
    setImgError('');
    const safeUrl = sanitizeBannerImageUrl(imgUrl);
    if (!safeUrl) {
      setImgError(
        isAm
          ? 'እባክዎ ትክክለኛ የምስል ሊንክ (https://... ወይም /...) ያስገቡ።'
          : 'Please enter a valid image URL (https://... or relative /path).'
      );
      return;
    }
    const parsedSec = Number(imgDurationSec);
    const durationSec =
      imgDurationSec.trim() && Number.isFinite(parsedSec) && parsedSec > 0
        ? clampSlideDurationSec(parsedSec, computedIntervalSec())
        : undefined;
    const newSlide: BannerSlide = {
      id: `bnr-img-${Date.now()}`,
      kind: 'image',
      titleAm: imgTitle.trim() || 'ማራኪ ገበያ',
      titleEn: imgTitle.trim() || 'Maraki Gebeya',
      subtitleAm: imgSubtitle.trim() || undefined,
      subtitleEn: imgSubtitle.trim() || undefined,
      mediaUrl: safeUrl,
      durationSec,
      active: true,
    };
    setSlides((prev) => [...prev, newSlide]);
    setImgUrl('');
    setImgTitle('');
    setImgSubtitle('');
    setImgDurationSec('');
    setFeedback({
      kind: 'ok',
      text: isAm
        ? 'ምስል ባነር ተጨምሯል። ለማተም «ለውጦችን አስቀምጥ» የሚለውን ይጫኑ።'
        : 'Image slide added. Click "Save Changes" to publish live.',
    });
  }

  async function handleBannerFileSelect(file: File | null) {
    if (!file || !onUploadBannerImage) return;
    setImgError('');
    setImgUploading(true);
    const res = await onUploadBannerImage(file);
    setImgUploading(false);
    if (res.ok && res.url) {
      setImgUrl(res.url);
    } else {
      setImgError(
        res.error || (isAm ? 'ፎቶውን መጫን አልተቻለም።' : 'Failed to upload photo.')
      );
    }
  }

  function moveSlide(idx: number, dir: -1 | 1) {
    setSlides((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  }

  function toggleSlideActive(id: string) {
    setSlides((prev) => prev.map((s) => (s.id === id ? { ...s, active: !s.active } : s)));
  }

  function updateSlideDuration(id: string, secStr: string) {
    setSlides((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        if (!secStr.trim()) return { ...s, durationSec: undefined };
        const num = Number(secStr);
        if (!Number.isFinite(num) || num <= 0) return s;
        return { ...s, durationSec: clampSlideDurationSec(num, 8) };
      })
    );
  }

  function deleteSlide(id: string) {
    setSlides((prev) => prev.filter((s) => s.id !== id));
  }

  async function handleSave() {
    setSaving(true);
    setFeedback(null);
    const payload: BannerSettings = {
      autoSlideEnabled,
      slideIntervalSec: computedIntervalSec(),
      includeLatestListings,
      latestListingsCount: Math.max(1, Math.min(10, Math.round(latestListingsCount || 4))),
      slides,
    };
    const res = await onSaveBannerSettings(payload);
    setSaving(false);
    if (res.ok) {
      setFeedback({
        kind: 'ok',
        text: isAm
          ? 'የባነር እና የYouTube ቪዲዮ ቅንብሮች ተቀምጠው በመላው ድህረ-ገጽ ላይ ታትመዋል።'
          : 'Banner & YouTube settings saved and pushed live to all visitors.',
      });
    } else {
      setFeedback({
        kind: 'err',
        text: res.error || (isAm ? 'ማስቀመጥ አልተሳካም።' : 'Failed to save banner settings.'),
      });
    }
  }

  const formatDurationLabel = (sec: number) => {
    if (sec >= 60 && sec % 60 === 0) return `${sec / 60} ${isAm ? 'ደቂቃ' : 'min'}`;
    if (sec >= 60) return `${(sec / 60).toFixed(1)} ${isAm ? 'ደቂቃ' : 'min'} (${sec}s)`;
    return `${sec} ${isAm ? 'ሰከንድ' : 'sec'}`;
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-mk-border p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base sm:text-lg font-bold text-mk-text flex items-center gap-2">
            <Clock className="h-5 w-5 text-mk-primary" aria-hidden="true" />
            <span>{isAm ? 'የባነር እና አውቶ-ስላይድ YouTube ቁጥጥር (አድሚን ብቻ)' : 'Hero Banner & Auto-Slide YouTube Manager (Admin Only)'}</span>
          </h2>
          <p className="text-xs text-mk-muted">
            {isAm
              ? 'የባነር ስላይድ ሰዓት/ደቂቃ፣ አውቶ-ፕለይ YouTube ቪዲዮዎች እና አዳዲስ ፖስቶችን በባነሩ ላይ የሚቆጣጠረው አድሚኑ ብቻ ነው።'
              : 'Only Admins can configure slide timing, paste autoplay YouTube videos, and manage featured live posts on the banner.'}
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="inline-flex items-center gap-2 min-h-[40px] px-5 rounded-xl bg-mk-primary hover:bg-mk-primary-hover text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? (isAm ? 'በማስቀመጥ ላይ...' : 'Saving...') : (isAm ? 'ለውጦችን አስቀምጥ' : 'Save Changes')}</span>
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
            feedback.kind === 'ok'
              ? 'bg-[#E9F5EE] border-[#0D683A]/25 text-[#0D683A]'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Global Auto-Slide & Latest Listings Config */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-mk-border p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-mk-text">
                {isAm ? 'አውቶ ስላይድ እና የመቀየሪያ ጊዜ' : 'Auto-Slide & Duration'}
              </h3>
              <p className="text-xs text-mk-muted">
                {isAm ? 'ከ5 ሰከንድ እስከ 10 ደቂቃ (600 ሰከንድ) መሙላት ይችላሉ' : 'Set from 5 seconds up to 10 minutes (600s)'}
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-mk-text cursor-pointer">
              <input
                type="checkbox"
                checked={autoSlideEnabled}
                onChange={(e) => setAutoSlideEnabled(e.target.checked)}
                className="h-4 w-4 accent-mk-primary cursor-pointer"
              />
              <span>{autoSlideEnabled ? (isAm ? 'ንቁ' : 'ON') : (isAm ? 'ጠፍቷል' : 'OFF')}</span>
            </label>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[120px]">
              <label htmlFor="banner-interval-val" className="block text-xs font-medium text-mk-muted mb-1">
                {isAm ? 'ነባሪ የስላይድ ጊዜ' : 'Default slide duration'}
              </label>
              <input
                id="banner-interval-val"
                type="number"
                min={intervalUnit === 'min' ? '0.1' : '5'}
                max={intervalUnit === 'min' ? '10' : '600'}
                step={intervalUnit === 'min' ? '0.5' : '1'}
                value={intervalValue}
                onChange={(e) => setIntervalValue(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-xl border border-mk-border bg-mk-bg text-sm text-mk-text font-latin tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-primary"
              />
            </div>
            <div>
              <label htmlFor="banner-interval-unit" className="block text-xs font-medium text-mk-muted mb-1">
                {isAm ? 'መለኪያ' : 'Unit'}
              </label>
              <select
                id="banner-interval-unit"
                value={intervalUnit}
                onChange={(e) => {
                  const nextUnit = e.target.value === 'min' ? 'min' : 'sec';
                  const curSec = computedIntervalSec();
                  setIntervalUnit(nextUnit);
                  setIntervalValue(nextUnit === 'min' ? String(Number((curSec / 60).toFixed(1))) : String(curSec));
                }}
                className="min-h-[40px] px-3 rounded-xl border border-mk-border bg-mk-bg text-sm text-mk-text cursor-pointer"
              >
                <option value="sec">{isAm ? 'ሰከንድ (sec)' : 'Seconds'}</option>
                <option value="min">{isAm ? 'ደቂቃ (min)' : 'Minutes'}</option>
              </select>
            </div>
          </div>

          <p className="text-xs font-semibold text-mk-primary">
            {isAm ? 'እያንዳንዱ ስላይድ የሚቆይበት ጊዜ፡ ' : 'Active slide interval: '}
            {formatDurationLabel(computedIntervalSec())}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-mk-border p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-mk-text flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-mk-accent" aria-hidden="true" />
                <span>{isAm ? 'አዳዲስ ፖስቶች በባነሩ ላይ' : 'Latest Posts in Banner'}</span>
              </h3>
              <p className="text-xs text-mk-muted">
                {isAm
                  ? 'አዲስ ማስታወቂያ ሲለጠፍ በራስ-ሰር በባነሩ ስላይድ እና «አዳዲስ የተለጠፉ» ረድፍ ላይ ይታያል።'
                  : 'New active listings automatically rotate into the hero banner and the Latest Posts strip.'}
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-mk-text cursor-pointer">
              <input
                type="checkbox"
                checked={includeLatestListings}
                onChange={(e) => setIncludeLatestListings(e.target.checked)}
                className="h-4 w-4 accent-mk-primary cursor-pointer"
              />
              <span>{includeLatestListings ? (isAm ? 'ንቁ' : 'ON') : (isAm ? 'ጠፍቷል' : 'OFF')}</span>
            </label>
          </div>

          <div>
            <label htmlFor="banner-latest-count" className="block text-xs font-medium text-mk-muted mb-1">
              {isAm ? 'በባነሩ ላይ የሚታዩ የአዳዲስ ፖስቶች ብዛት (1–10)' : 'Number of latest posts in banner (1–10)'}
            </label>
            <input
              id="banner-latest-count"
              type="number"
              min={1}
              max={10}
              value={latestListingsCount}
              onChange={(e) => setLatestListingsCount(Math.max(1, Math.min(10, Number(e.target.value) || 4)))}
              className="w-32 min-h-[40px] px-3 rounded-xl border border-mk-border bg-mk-bg text-sm text-mk-text font-latin tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-primary"
            />
          </div>
        </div>
      </section>

      {/* Add YouTube Video Slide & Add Image Slide */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-mk-border p-5 space-y-3">
          <h3 className="text-sm font-bold text-mk-text flex items-center gap-2">
            <Youtube className="h-4 w-4 text-red-600" aria-hidden="true" />
            <span>{isAm ? 'የYouTube ቪዲዮ ሊንክ ጨምር (አውቶ-ፕለይ)' : 'Add YouTube Video Slide (Autoplay)'}</span>
          </h3>
          <div className="space-y-2.5">
            <div>
              <label htmlFor="yt-url-input" className="block text-xs font-medium text-mk-muted mb-1">
                {isAm ? 'የYouTube ሊንክ (Copy & Paste)' : 'YouTube URL (Copy & Paste)'}
              </label>
              <input
                id="yt-url-input"
                type="url"
                value={ytUrl}
                onChange={(e) => { setYtUrl(e.target.value); setYtError(''); }}
                placeholder="https://www.youtube.com/watch?v=... ወይም https://youtu.be/..."
                className="w-full min-h-[40px] px-3 rounded-xl border border-mk-border bg-mk-bg text-sm text-mk-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-primary"
              />
            </div>

            {previewYtId && (
              <div className="flex items-center gap-3 rounded-xl border border-mk-border bg-mk-bg/60 p-2.5">
                <img
                  src={buildYouTubeThumbnailUrl(previewYtId)}
                  alt="YouTube preview"
                  className="h-14 w-24 rounded-lg object-cover shrink-0 bg-black"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#0D683A]">
                    {isAm ? 'ሊንኩ ተረጋግጧል ✓' : 'Valid YouTube link ✓'}
                  </p>
                  <p className="text-[11px] text-mk-muted font-latin truncate">ID: {previewYtId}</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-2">
                <label htmlFor="yt-title-input" className="block text-xs font-medium text-mk-muted mb-1">
                  {isAm ? 'የቪዲዮው ርዕስ' : 'Video title'}
                </label>
                <input
                  id="yt-title-input"
                  type="text"
                  value={ytTitle}
                  onChange={(e) => setYtTitle(e.target.value)}
                  placeholder={isAm ? 'ለምሳሌ፡ የማራኪ ገበያ ማስታወቂያ' : 'e.g. Maraki Gebeya Promo'}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-mk-border bg-mk-bg text-sm text-mk-text"
                />
              </div>
              <div>
                <label htmlFor="yt-dur-input" className="block text-xs font-medium text-mk-muted mb-1">
                  {isAm ? 'ጊዜ (ደቂቃ)' : 'Duration (min)'}
                </label>
                <input
                  id="yt-dur-input"
                  type="number"
                  min="0.1"
                  max="10"
                  step="0.5"
                  value={ytDurationMin}
                  onChange={(e) => setYtDurationMin(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-mk-border bg-mk-bg text-sm text-mk-text font-latin tabular-nums"
                />
              </div>
            </div>

            {ytError && <p className="text-xs font-semibold text-red-600">{ytError}</p>}

            <button
              type="button"
              onClick={handleAddYouTubeSlide}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{isAm ? 'YouTube ቪዲዮ ወደ ባነሩ ጨምር' : 'Add YouTube Slide'}</span>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-mk-border p-5 space-y-3">
          <h3 className="text-sm font-bold text-mk-text flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-mk-primary" aria-hidden="true" />
            <span>{isAm ? 'የምስል ባነር ስላይድ ጨምር' : 'Add Image Banner Slide'}</span>
          </h3>
          <div className="space-y-2.5">
            {onUploadBannerImage && (
              <div>
                <label
                  htmlFor="banner-photo-upload"
                  className={`flex items-center justify-center gap-2 min-h-[56px] px-4 py-3 rounded-xl border-2 border-dashed transition-colors cursor-pointer ${
                    imgUploading
                      ? 'border-mk-primary/50 bg-mk-primary-soft/40 text-mk-primary'
                      : 'border-mk-border-strong bg-mk-bg/70 hover:border-mk-primary hover:bg-mk-primary-soft/30 text-mk-body'
                  }`}
                >
                  <Upload className="h-4 w-4 shrink-0 text-mk-primary" aria-hidden="true" />
                  <span className="text-xs font-bold text-center">
                    {imgUploading
                      ? (isAm ? 'ፎቶው እየተጫነ ነው...' : 'Uploading photo...')
                      : (isAm ? 'ፎቶ ከስልክ ወይም ከኮምፒውተር ይምረጡ (JPG / PNG / WebP)' : 'Upload photo from device (JPG / PNG / WebP, max 5MB)')}
                  </span>
                  <input
                    id="banner-photo-upload"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    disabled={imgUploading}
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0] ?? null;
                      e.target.value = '';
                      void handleBannerFileSelect(file);
                    }}
                  />
                </label>
              </div>
            )}

            {sanitizeBannerImageUrl(imgUrl) && (
              <div className="flex items-center gap-3 rounded-xl border border-mk-border bg-mk-bg/60 p-2">
                <img
                  src={sanitizeBannerImageUrl(imgUrl)}
                  alt={isAm ? 'የተመረጠ የባነር ፎቶ' : 'Selected banner preview'}
                  className="h-14 w-24 rounded-lg object-cover shrink-0 bg-black/10"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#0D683A]">
                    {isAm ? 'ፎቶው ተመርጧል ✓' : 'Photo ready ✓'}
                  </p>
                  <p className="text-[11px] text-mk-muted truncate font-latin">{imgUrl}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setImgUrl('')}
                  className="px-2 py-1 rounded-lg border border-mk-border bg-white text-[11px] font-semibold text-mk-muted hover:text-red-600 cursor-pointer"
                >
                  {isAm ? 'አጥፋ' : 'Clear'}
                </button>
              </div>
            )}

            <div>
              <label htmlFor="img-url-input" className="block text-xs font-medium text-mk-muted mb-1">
                {isAm ? 'ወይም የምስል ሊንክ ያስገቡ (https://...)' : 'Or paste image URL (https://...)'}
              </label>
              <input
                id="img-url-input"
                type="text"
                value={imgUrl}
                onChange={(e) => { setImgUrl(e.target.value); setImgError(''); }}
                placeholder="https://... ወይም /src/assets/images/..."
                className="w-full min-h-[40px] px-3 rounded-xl border border-mk-border bg-mk-bg text-sm text-mk-text"
              />
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {BUILTIN_IMAGES.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => setImgUrl(preset.url)}
                    className="px-2 py-1 rounded-md border border-mk-border bg-mk-bg hover:border-mk-primary text-[11px] font-medium text-mk-body cursor-pointer"
                  >
                    {isAm ? preset.labelAm : preset.labelEn}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-2">
                <label htmlFor="img-title-input" className="block text-xs font-medium text-mk-muted mb-1">
                  {isAm ? 'ርዕስ' : 'Title'}
                </label>
                <input
                  id="img-title-input"
                  type="text"
                  value={imgTitle}
                  onChange={(e) => setImgTitle(e.target.value)}
                  placeholder={isAm ? 'ለምሳሌ፡ የልዩ ቅናሽ ሳምንት' : 'e.g. Weekend Deals'}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-mk-border bg-mk-bg text-sm text-mk-text"
                />
              </div>
              <div>
                <label htmlFor="img-dur-input" className="block text-xs font-medium text-mk-muted mb-1">
                  {isAm ? 'ጊዜ (ሰከንድ)' : 'Time (sec)'}
                </label>
                <input
                  id="img-dur-input"
                  type="number"
                  min={5}
                  max={600}
                  value={imgDurationSec}
                  onChange={(e) => setImgDurationSec(e.target.value)}
                  placeholder={String(computedIntervalSec())}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-mk-border bg-mk-bg text-sm text-mk-text font-latin tabular-nums"
                />
              </div>
            </div>

            <input
              type="text"
              value={imgSubtitle}
              onChange={(e) => setImgSubtitle(e.target.value)}
              placeholder={isAm ? 'ንዑስ መግለጫ (አማራጭ)' : 'Subtitle (optional)'}
              aria-label={isAm ? 'ንዑስ መግለጫ' : 'Subtitle'}
              className="w-full min-h-[40px] px-3 rounded-xl border border-mk-border bg-mk-bg text-sm text-mk-text"
            />

            {imgError && <p className="text-xs font-semibold text-red-600">{imgError}</p>}

            <button
              type="button"
              onClick={handleAddImageSlide}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-xl bg-mk-primary hover:bg-mk-primary-hover text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{isAm ? 'ምስል ባነር ጨምር' : 'Add Image Slide'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Slides Queue */}
      <section className="bg-white rounded-2xl border border-mk-border p-5 space-y-3">
        <h3 className="text-sm font-bold text-mk-text">
          {isAm ? `የባነር ስላይዶች ቅደም ተከተል (${slides.length})` : `Active Banner Slide Order (${slides.length})`}
        </h3>

        {slides.length === 0 ? (
          <p className="text-xs text-mk-muted py-4 text-center">
            {isAm
              ? 'ምንም የተጨመረ ባነር የለም። አዳዲስ ፖስቶች ከነቁ በራስ-ሰር በባነሩ ላይ ይታያሉ።'
              : 'No custom slides yet. Latest active listings will still rotate automatically if enabled.'}
          </p>
        ) : (
          <div className="space-y-2.5">
            {slides.map((slide, idx) => {
              const ytId = slide.kind === 'youtube' ? extractYouTubeId(slide.youtubeId || slide.mediaUrl) : null;
              const thumb = ytId ? buildYouTubeThumbnailUrl(ytId) : sanitizeBannerImageUrl(slide.mediaUrl);
              return (
                <div
                  key={slide.id}
                  className={`flex flex-wrap sm:flex-nowrap items-center gap-3 rounded-xl border p-3 transition-colors ${
                    slide.active ? 'border-mk-border bg-mk-bg/40' : 'border-dashed border-mk-border opacity-60 bg-mk-bg/20'
                  }`}
                >
                  <div className="h-14 w-24 rounded-lg overflow-hidden bg-black/10 shrink-0 relative">
                    {thumb && (
                      <img src={thumb} alt={slide.titleAm} className="h-full w-full object-cover" />
                    )}
                    {slide.kind === 'youtube' && (
                      <span className="absolute bottom-1 right-1 rounded bg-red-600 px-1 py-0.5 text-[9px] font-bold text-white">
                        YT
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-[160px] space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-mk-text truncate">{slide.titleAm}</span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        slide.kind === 'youtube'
                          ? 'bg-red-50 text-red-700'
                          : 'bg-mk-primary-soft text-mk-primary'
                      }`}>
                        {slide.kind === 'youtube' ? 'YouTube Auto-Play' : (isAm ? 'ምስል' : 'Image')}
                      </span>
                    </div>
                    <p className="text-[11px] text-mk-muted truncate font-latin">{slide.mediaUrl}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex flex-col">
                      <label htmlFor={`dur-${slide.id}`} className="text-[10px] text-mk-muted">
                        {isAm ? 'ሰከንድ' : 'sec'}
                      </label>
                      <input
                        id={`dur-${slide.id}`}
                        type="number"
                        min={5}
                        max={600}
                        placeholder={String(computedIntervalSec())}
                        value={slide.durationSec ?? ''}
                        onChange={(e) => updateSlideDuration(slide.id, e.target.value)}
                        className="w-16 px-2 py-1 rounded-lg border border-mk-border bg-white text-xs text-mk-text font-latin tabular-nums"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => moveSlide(idx, -1)}
                      disabled={idx === 0}
                      aria-label={isAm ? 'ወደ ላይ' : 'Move up'}
                      className="h-8 w-8 rounded-lg border border-mk-border bg-white hover:border-mk-primary disabled:opacity-40 flex items-center justify-center cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSlide(idx, 1)}
                      disabled={idx === slides.length - 1}
                      aria-label={isAm ? 'ወደ ታች' : 'Move down'}
                      className="h-8 w-8 rounded-lg border border-mk-border bg-white hover:border-mk-primary disabled:opacity-40 flex items-center justify-center cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSlideActive(slide.id)}
                      aria-label={slide.active ? (isAm ? 'ደብቅ' : 'Hide') : (isAm ? 'አሳይ' : 'Show')}
                      className="h-8 w-8 rounded-lg border border-mk-border bg-white hover:border-mk-primary flex items-center justify-center cursor-pointer"
                    >
                      {slide.active ? <Eye className="h-3.5 w-3.5 text-[#0D683A]" aria-hidden="true" /> : <EyeOff className="h-3.5 w-3.5 text-mk-muted" aria-hidden="true" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSlide(slide.id)}
                      aria-label={isAm ? 'ሰርዝ' : 'Delete'}
                      className="h-8 w-8 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-600 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
