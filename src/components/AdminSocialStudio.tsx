import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Megaphone,
  Plus,
  Send,
  Settings2,
  Trash2,
} from 'lucide-react';
import type {
  LanguageCode,
  ListingItem,
  SocialChannelConfig,
  SocialPlatform,
  SocialPostQueueItem,
} from '../types';
import { formatEtb } from '../utils/format';

interface AdminSocialStudioProps {
  lang: LanguageCode;
  listings: ListingItem[];
  socialAutoQueue: boolean;
  socialChannels: SocialChannelConfig[];
  socialQueue: SocialPostQueueItem[];
  onSaveSocialSettings: (payload: {
    socialAutoQueue: boolean;
    socialChannels: SocialChannelConfig[];
  }) => Promise<{ ok: boolean; error?: string }>;
  onQueuePost: (payload: {
    listingId?: string;
    title?: string;
    caption?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onUpdateQueueStatus: (
    id: string,
    platform: SocialPlatform,
    status: 'pending' | 'posted' | 'skipped'
  ) => Promise<void>;
  onDeleteQueuePost: (id: string) => Promise<void>;
}

const PLATFORM_STYLE: Record<SocialPlatform, { badge: string; short: string }> = {
  telegram: { badge: 'bg-[#229ED9]/12 text-[#1272A0] border-[#229ED9]/30', short: 'TG' },
  facebook: { badge: 'bg-[#1877F2]/12 text-[#1053AB] border-[#1877F2]/30', short: 'FB' },
  instagram: { badge: 'bg-[#E1306C]/12 text-[#A61B4C] border-[#E1306C]/30', short: 'IG' },
  tiktok: { badge: 'bg-[#111827]/10 text-[#111827] border-[#111827]/25', short: 'TT' },
};

export function AdminSocialStudio({
  lang,
  listings,
  socialAutoQueue,
  socialChannels,
  socialQueue,
  onSaveSocialSettings,
  onQueuePost,
  onUpdateQueueStatus,
  onDeleteQueuePost,
}: AdminSocialStudioProps) {
  const isAm = lang === 'am' || lang === 'ti';
  const [showSettings, setShowSettings] = useState(false);
  const [draftChannels, setDraftChannels] = useState<SocialChannelConfig[]>(socialChannels);
  const [draftAutoQueue, setDraftAutoQueue] = useState(socialAutoQueue);

  const [selectedListingId, setSelectedListingId] = useState(listings[0]?.id || '');
  const [customTitle, setCustomTitle] = useState('');
  const [customCaption, setCustomCaption] = useState('');
  const [mode, setMode] = useState<'listing' | 'custom'>('listing');
  const [copiedKey, setCopiedKey] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setDraftChannels(socialChannels);
    setDraftAutoQueue(socialAutoQueue);
  }, [socialChannels, socialAutoQueue]);

  function getChannel(platform: SocialPlatform): SocialChannelConfig | undefined {
    return socialChannels.find((c) => c.platform === platform);
  }

  function buildShareUrl(platform: SocialPlatform, item: SocialPostQueueItem): string {
    const ch = getChannel(platform);
    const encUrl = encodeURIComponent(item.listingUrl);
    const encText = encodeURIComponent(item.caption);
    if (platform === 'telegram') {
      return `https://t.me/share/url?url=${encUrl}&text=${encText}`;
    }
    if (platform === 'facebook') {
      return `https://www.facebook.com/sharer/sharer.php?u=${encUrl}&quote=${encText}`;
    }
    return ch?.channelUrl || (platform === 'instagram' ? 'https://www.instagram.com/' : 'https://www.tiktok.com/upload');
  }

  async function copyCaption(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((curr) => (curr === key ? '' : curr)), 2200);
    } catch {
      // ignore clipboard errors
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    const res = await onSaveSocialSettings({
      socialAutoQueue: draftAutoQueue,
      socialChannels: draftChannels,
    });
    if (res.ok) {
      setShowSettings(false);
      setFeedback({
        ok: true,
        text: isAm ? 'የማራኪ ሶሻል ሚዲያ ቻናሎች ተቀምጠዋል።' : 'Maraki social channel settings saved.',
      });
    } else {
      setFeedback({ ok: false, text: res.error || (isAm ? 'ማስቀመጥ አልተቻለም።' : 'Save failed.') });
    }
  }

  async function handleAddPost(e: React.FormEvent) {
    e.preventDefault();
    const res =
      mode === 'listing'
        ? await onQueuePost({ listingId: selectedListingId })
        : await onQueuePost({ title: customTitle.trim(), caption: customCaption.trim() });
    if (res.ok) {
      setCustomTitle('');
      setCustomCaption('');
      setFeedback({
        ok: true,
        text: isAm
          ? 'ፖስቱ ለ4ቱም ቻናሎች (Telegram, Facebook, Instagram, TikTok) ተዘጋጅቷል!'
          : 'Post prepared for Telegram, Facebook, Instagram, and TikTok!',
      });
    } else {
      setFeedback({ ok: false, text: res.error || (isAm ? 'መጨመር አልተቻለም።' : 'Could not prepare post.') });
    }
  }

  const enabledChannels = socialChannels.filter((c) => c.enabled);

  return (
    <section className="bg-white rounded-xl border border-mk-border p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <h2 className="text-lg font-semibold text-mk-text flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-mk-primary" aria-hidden="true" />
            <span>
              {isAm
                ? 'ያለ API የማራኪ ሶሻል ሚዲያ ፖስት ማረጊያ (አድሚን ብቻ)'
                : 'No-API Social Media Auto-Queue & Publisher (Admin Only)'}
            </span>
          </h2>
          <p className="text-xs text-mk-muted leading-relaxed">
            {isAm
              ? 'Telegram፣ Facebook፣ Instagram እና TikTok ላይ ያለ ምንም API ቁልፍ በ1 ጠቅታ ለመፖስት ፅሁፉንና ሊንኩን በራሱ ያዘጋጃል። (Instagram እና TikTok ላይ ቀጥተኛ ፖስት በAPI ብቻ ስለሚፈቀድ ፅሁፉን ኮፒ አድርጎ ቻናልዎን ወዲያውኑ ይከፍታል።)'
              : 'Prepares ready-to-post Amharic/English captions and links for your Maraki channels on Telegram, Facebook, Instagram, and TikTok without any API keys. (Telegram/Facebook launch direct share sheets; Instagram/TikTok copy the caption and open your channel directly.)'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowSettings((prev) => !prev)}
          className="px-3.5 py-2 rounded-lg border border-mk-border-strong bg-white text-xs font-semibold text-mk-text hover:border-mk-primary inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isAm ? 'የማራኪ ቻናሎችን አስተካክል' : 'Configure Channels'}</span>
        </button>
      </div>

      {/* Quick channel links bar */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {socialChannels.map((ch) => (
          <a
            key={ch.platform}
            href={ch.channelUrl}
            target="_blank"
            rel="noreferrer"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-semibold transition-opacity ${PLATFORM_STYLE[ch.platform].badge} ${
              ch.enabled ? '' : 'opacity-45 line-through'
            }`}
          >
            <span>{ch.label}</span>
            <span className="font-latin font-normal opacity-80">{ch.handle}</span>
            <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
          </a>
        ))}
        <span className="ml-auto text-[11px] font-medium text-mk-muted">
          {socialAutoQueue
            ? (isAm ? '● አዲስ ፖስት ሲወጣ በራሱ ወደ ዝርዝር ይገባል' : '● Auto-queue active on new posts')
            : (isAm ? '○ Auto-queue ቆሟል' : '○ Auto-queue paused')}
        </span>
      </div>

      {feedback && (
        <p className={`rounded-lg px-3.5 py-2 text-xs font-medium ${feedback.ok ? 'bg-mk-primary-soft text-mk-primary' : 'bg-mk-warn-bg text-mk-warn-text'}`}>
          {feedback.text}
        </p>
      )}

      {showSettings && (
        <form onSubmit={handleSaveSettings} className="rounded-xl border border-mk-primary/30 bg-mk-bg/60 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-mk-text">
              {isAm ? 'የማራኪ ቻናል አድራሻዎች (ያለ API)' : 'Maraki Social Channel URLs (No API Required)'}
            </p>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-mk-text cursor-pointer">
              <input
                type="checkbox"
                checked={draftAutoQueue}
                onChange={(e) => setDraftAutoQueue(e.target.checked)}
                className="accent-mk-primary h-4 w-4"
              />
              <span>
                {isAm ? 'አዲስ ማስታወቂያ ሲለጠፍ በራሱ ለፖስት አዘጋጅ' : 'Auto-queue every new listing'}
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {draftChannels.map((ch, idx) => (
              <div key={ch.platform} className="rounded-lg bg-white border border-mk-border p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-mk-text">{ch.label}</span>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ch.enabled}
                      onChange={(e) =>
                        setDraftChannels((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, enabled: e.target.checked } : item))
                        )
                      }
                      className="accent-mk-secondary h-4 w-4"
                    />
                    <span>{ch.enabled ? (isAm ? 'አክቲቭ' : 'Enabled') : (isAm ? 'ዲአክቲቭ' : 'Disabled')}</span>
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={ch.handle}
                    onChange={(e) =>
                      setDraftChannels((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, handle: e.target.value } : item))
                      )
                    }
                    placeholder="@marakigebeya"
                    className="rounded-lg border border-mk-border-strong px-2.5 py-1.5 font-latin"
                  />
                  <input
                    type="url"
                    value={ch.channelUrl}
                    onChange={(e) =>
                      setDraftChannels((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, channelUrl: e.target.value } : item))
                      )
                    }
                    placeholder="https://..."
                    className="rounded-lg border border-mk-border-strong px-2.5 py-1.5 font-latin"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button type="submit" className="px-4 py-2 rounded-lg bg-mk-primary text-white text-xs font-semibold cursor-pointer">
              {isAm ? 'ቻናሎችን አስቀምጥ' : 'Save Channels'}
            </button>
            <button type="button" onClick={() => setShowSettings(false)} className="px-3.5 py-2 rounded-lg border border-mk-border-strong bg-white text-xs font-medium cursor-pointer">
              {isAm ? 'ዝጋ' : 'Close'}
            </button>
          </div>
        </form>
      )}

      {/* Prepare new social post */}
      <form onSubmit={handleAddPost} className="rounded-xl border border-mk-border bg-mk-bg/50 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-mk-text">
            {isAm ? 'አዲስ የሶሻል ሚዲያ ፖስት አዘጋጅ' : 'Prepare a Social Media Post'}
          </p>
          <div className="inline-flex rounded-lg bg-mk-skeleton p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setMode('listing')}
              className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${mode === 'listing' ? 'bg-white text-mk-text shadow-xs' : 'text-mk-muted'}`}
            >
              {isAm ? 'ከማስታወቂያ ምረጥ' : 'From Listing'}
            </button>
            <button
              type="button"
              onClick={() => setMode('custom')}
              className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${mode === 'custom' ? 'bg-white text-mk-text shadow-xs' : 'text-mk-muted'}`}
            >
              {isAm ? 'ብጁ ማስታወቂያ' : 'Custom Post'}
            </button>
          </div>
        </div>

        {mode === 'listing' ? (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedListingId}
              onChange={(e) => setSelectedListingId(e.target.value)}
              className="flex-1 min-w-[240px] rounded-lg border border-mk-border-strong bg-white px-3 py-2 text-xs text-mk-text"
            >
              {listings.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.listingCode} — {item.titleAm || item.title} ({formatEtb(item.priceEtb, lang)})
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={!selectedListingId}
              className="px-4 py-2 rounded-lg bg-mk-accent hover:bg-mk-accent-hover text-[#1F1612] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
              <span>{isAm ? 'ለ4ቱም ቻናሎች አዘጋጅ' : 'Prepare for 4 Channels'}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2 text-xs">
            <input
              type="text"
              required
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder={isAm ? 'ርዕስ (ለምሳሌ፡ የሳምንቱ ልዩ ቅናሽ!)' : 'Title (e.g. Weekend Special on Maraki Gebeya!)'}
              className="w-full rounded-lg border border-mk-border-strong bg-white px-3 py-2"
            />
            <textarea
              rows={3}
              required
              value={customCaption}
              onChange={(e) => setCustomCaption(e.target.value)}
              placeholder={isAm ? 'በTelegram / Facebook / Instagram / TikTok የሚለጠፍ ፅሁፍ...' : 'Write caption to post on Telegram, Facebook, Instagram, and TikTok...'}
              className="w-full rounded-lg border border-mk-border-strong bg-white px-3 py-2"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-mk-accent hover:bg-mk-accent-hover text-[#1F1612] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
              <span>{isAm ? 'ወደ ፖስት ዝርዝር ጨምር' : 'Add to Social Queue'}</span>
            </button>
          </div>
        )}
      </form>

      {/* Social Publish Queue */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-mk-text">
            {isAm ? `ለመፖስት የተዘጋጁ (${socialQueue.length})` : `Ready-to-Post Queue (${socialQueue.length})`}
          </p>
        </div>

        {socialQueue.length === 0 ? (
          <div className="rounded-xl border border-dashed border-mk-border-strong p-8 text-center text-xs text-mk-muted">
            {isAm
              ? 'ከላይ ማስታወቂያ ይምረጡ ወይም አዲስ ፖስት ሲወጣ በራሱ እዚህ እንዲዘጋጅ Auto-queue ያብሩ።'
              : 'Select a listing above to prepare a post, or keep Auto-queue enabled so every new listing appears here automatically.'}
          </div>
        ) : (
          <div className="space-y-3">
            {socialQueue.slice(0, 12).map((item) => {
              const allCopied = copiedKey === item.id;
              return (
                <div key={item.id} className="rounded-xl border border-mk-border p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-mk-text">
                        {item.title}{' '}
                        {item.listingCode && <span className="text-xs font-latin font-normal text-mk-muted">({item.listingCode})</span>}
                      </p>
                      <p className="text-[11px] text-mk-muted font-latin">{item.createdAt.slice(0, 16).replace('T', ' ')}</p>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => copyCaption(item.id, item.caption)}
                        className="px-2.5 py-1 rounded-lg border border-mk-border-strong hover:border-mk-primary inline-flex items-center gap-1 cursor-pointer font-medium"
                      >
                        {allCopied ? <Check className="h-3.5 w-3.5 text-mk-secondary" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{allCopied ? (isAm ? 'ተቀድቷል!' : 'Copied!') : (isAm ? 'ፅሁፍ ኮፒ' : 'Copy Caption')}</span>
                      </button>
                      {item.imageUrl && (
                        <a
                          href={item.imageUrl}
                          download
                          className="px-2.5 py-1 rounded-lg border border-mk-border-strong hover:border-mk-primary inline-flex items-center gap-1 font-medium"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>{isAm ? 'ምስል' : 'Image'}</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteQueuePost(item.id)}
                        aria-label={isAm ? 'አስወግድ' : 'Remove'}
                        className="p-1.5 rounded-lg text-mk-warn-text hover:bg-mk-warn-bg cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <pre className="whitespace-pre-wrap break-words rounded-lg bg-mk-bg border border-mk-divider p-3 text-xs text-mk-body font-sans leading-relaxed max-h-40 overflow-y-auto">
                    {item.caption}
                  </pre>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {enabledChannels.map((ch) => {
                      const st = item.platforms[ch.platform];
                      const isPosted = st === 'posted';
                      const shareUrl = buildShareUrl(ch.platform, item);
                      const needsCopyFirst = ch.platform === 'instagram' || ch.platform === 'tiktok';
                      return (
                        <div key={ch.platform} className={`rounded-lg border p-2.5 space-y-2 text-xs ${PLATFORM_STYLE[ch.platform].badge}`}>
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold">{ch.label}</span>
                            {isPosted ? (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-mk-secondary">
                                <CheckCircle2 className="h-3 w-3" />
                                {isAm ? 'ተለጥፏል' : 'Posted'}
                              </span>
                            ) : (
                              <span className="text-[10px] opacity-75">{isAm ? 'ዝግጁ' : 'Pending'}</span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <a
                              href={shareUrl}
                              target="_blank"
                              rel="noreferrer"
                              onClick={() => {
                                if (needsCopyFirst) copyCaption(`${item.id}-${ch.platform}`, item.caption);
                              }}
                              className="flex-1 px-2 py-1 rounded bg-white text-mk-text font-semibold inline-flex items-center justify-center gap-1 hover:bg-mk-bg border border-black/10"
                            >
                              <Send className="h-3 w-3" />
                              <span>{needsCopyFirst ? (isAm ? 'ኮፒ + ክፈት' : 'Copy & Open') : (isAm ? 'ፖስት አድርግ' : 'Share')}</span>
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateQueueStatus(item.id, ch.platform, isPosted ? 'pending' : 'posted')
                              }
                              className={`px-2 py-1 rounded font-semibold cursor-pointer ${
                                isPosted
                                  ? 'bg-mk-secondary text-white'
                                  : 'bg-white/80 text-mk-text border border-black/10 hover:bg-white'
                              }`}
                              title={isAm ? 'ተለጥፏል ምልክት አድርግ' : 'Mark as posted'}
                            >
                              <Check className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
