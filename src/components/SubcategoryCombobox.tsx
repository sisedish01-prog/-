import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Plus, Tag, X } from 'lucide-react';
import type { LanguageCode, ListingType } from '../types';
import { localizeSubcategoryLabel } from '../i18n/serviceStrings';
import { localizeBookSubcategory } from '../i18n/catalogStrings';
import { CUSTOM_SUBCATEGORY_ID, normalizeSearchText } from '../utils/search';

export interface SubcategoryOption {
  id: string;
  labelEn: string;
  labelAm: string;
}

const SUBCAT_COPY: Record<
  LanguageCode,
  {
    placeholder: string;
    helper: string;
    useCustom: (text: string) => string;
    customTag: string;
    clear: string;
    noMatches: string;
  }
> = {
  am: {
    placeholder: 'ንዑስ ምድብ ይምረጡ ወይም ይፃፉ...',
    helper: 'ከዝርዝሩ ይምረጡ ወይም ከሌለ ንዑስ ምድቡን በቀጥታ ይፃፉ።',
    useCustom: (text) => `“${text}” እንደ ንዑስ ምድብ ተጠቀም`,
    customTag: 'ብጁ ንዑስ ምድብ',
    clear: 'አጽዳ',
    noMatches: 'በዝርዝሩ አልተገኘም — ከላይ በመንካት መጠቀም ይችላሉ።',
  },
  en: {
    placeholder: 'Select or type a subcategory...',
    helper: 'Choose from the list or type any subcategory not listed.',
    useCustom: (text) => `Use “${text}”`,
    customTag: 'Custom',
    clear: 'Clear',
    noMatches: 'Not in list — tap above to use what you typed.',
  },
  om: {
    placeholder: 'Ramaddii xiqqaa filadhu ykn barreessi...',
    helper: 'Tarree keessaa filadhu ykn kan hin jirre kallattiin barreessi.',
    useCustom: (text) => `“${text}” fayyadami`,
    customTag: 'Kan barreeffame',
    clear: 'Haqi',
    noMatches: 'Tarree keessatti hin argamne — kan barreessite fayyadami.',
  },
  ti: {
    placeholder: 'ንኡስ ምድብ ምረጽ ወይ ጸሓፍ...',
    helper: 'ካብ ዝርዝር ምረጽ ወይ ዘየለ ንኡስ ምድብ ብቀጥታ ጸሓፍ።',
    useCustom: (text) => `“${text}” ከም ንኡስ ምድብ ተጠቐም`,
    customTag: 'ብጁ ንኡስ ምድብ',
    clear: 'ኣጽሪ',
    noMatches: 'ኣብ ዝርዝር የለን — ዝጸሓፍካዮ ተጠቐም።',
  },
  so: {
    placeholder: 'Dooro ama qor qayb-hoosaad...',
    helper: 'Ka dooro liiska ama qor qayb-hoosaad aan ku jirin.',
    useCustom: (text) => `Isticmaal “${text}”`,
    customTag: 'Gaar ah',
    clear: 'Nadiifi',
    noMatches: 'Liiska kuma jiro — isticmaal waxaad qortay.',
  },
};

export interface SubcategoryComboboxProps {
  id?: string;
  lang: LanguageCode;
  listingType: ListingType;
  subcategories: SubcategoryOption[];
  valueId: string;
  customLabel?: string;
  generalLabel: string;
  onChange: (next: { subcategoryId: string; customLabel: string }) => void;
}

function getSubLabel(sub: SubcategoryOption, listingType: ListingType, lang: LanguageCode): string {
  return listingType === 'books'
    ? localizeBookSubcategory(sub, lang)
    : localizeSubcategoryLabel(sub, lang);
}

export function SubcategoryCombobox({
  id,
  lang,
  listingType,
  subcategories,
  valueId,
  customLabel = '',
  generalLabel,
  onChange,
}: SubcategoryComboboxProps) {
  const copy = SUBCAT_COPY[lang] ?? SUBCAT_COPY.am;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isTyping, setIsTyping] = useState(false);

  const selectedNode = useMemo(
    () => (valueId && valueId !== CUSTOM_SUBCATEGORY_ID ? subcategories.find((s) => s.id === valueId) : undefined),
    [subcategories, valueId]
  );

  const syncedLabel = useMemo(() => {
    if (customLabel) return customLabel;
    if (selectedNode) return getSubLabel(selectedNode, listingType, lang);
    return '';
  }, [customLabel, selectedNode, listingType, lang]);

  const [inputText, setInputText] = useState(syncedLabel);

  useEffect(() => {
    if (!isTyping) setInputText(syncedLabel);
  }, [syncedLabel, isTyping]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
        setIsTyping(false);
        setActiveIndex(-1);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const trimmed = inputText.trim();
  const normalizedInput = normalizeSearchText(trimmed);

  const filteredSubs = useMemo(() => {
    if (!normalizedInput) return subcategories;
    if (!isTyping && selectedNode && trimmed === getSubLabel(selectedNode, listingType, lang)) {
      return subcategories;
    }
    return subcategories.filter((sub) => {
      const localized = getSubLabel(sub, listingType, lang);
      const hay = normalizeSearchText(`${localized} ${sub.labelEn} ${sub.labelAm}`);
      return hay.includes(normalizedInput);
    });
  }, [subcategories, normalizedInput, isTyping, selectedNode, trimmed, listingType, lang]);

  const exactMatch = useMemo(() => {
    if (!normalizedInput) return undefined;
    return subcategories.find((sub) => {
      const localized = getSubLabel(sub, listingType, lang);
      return (
        normalizeSearchText(localized) === normalizedInput ||
        normalizeSearchText(sub.labelEn) === normalizedInput ||
        normalizeSearchText(sub.labelAm) === normalizedInput
      );
    });
  }, [subcategories, normalizedInput, listingType, lang]);

  const showCustomOption = Boolean(trimmed) && !exactMatch;
  const isCustomActive = Boolean(trimmed) && valueId === CUSTOM_SUBCATEGORY_ID;

  type Item =
    | { kind: 'general' }
    | { kind: 'custom'; label: string }
    | { kind: 'sub'; sub: SubcategoryOption };

  const items: Item[] = useMemo(() => {
    const out: Item[] = [];
    if (showCustomOption) out.push({ kind: 'custom', label: trimmed });
    out.push({ kind: 'general' });
    for (const sub of filteredSubs) out.push({ kind: 'sub', sub });
    return out;
  }, [showCustomOption, trimmed, filteredSubs]);

  function commitGeneral() {
    setInputText('');
    setIsTyping(false);
    setOpen(false);
    setActiveIndex(-1);
    onChange({ subcategoryId: '', customLabel: '' });
  }

  function commitSub(sub: SubcategoryOption) {
    setInputText(getSubLabel(sub, listingType, lang));
    setIsTyping(false);
    setOpen(false);
    setActiveIndex(-1);
    onChange({ subcategoryId: sub.id, customLabel: '' });
  }

  function commitCustom(label: string) {
    const clean = label.trim();
    if (!clean) return commitGeneral();
    setInputText(clean);
    setIsTyping(false);
    setOpen(false);
    setActiveIndex(-1);
    onChange({ subcategoryId: CUSTOM_SUBCATEGORY_ID, customLabel: clean });
  }

  function handleInputChange(nextVal: string) {
    setInputText(nextVal);
    setIsTyping(true);
    setOpen(true);
    setActiveIndex(-1);
    const clean = nextVal.trim();
    if (!clean) {
      onChange({ subcategoryId: '', customLabel: '' });
      return;
    }
    const norm = normalizeSearchText(clean);
    const matched = subcategories.find((sub) => {
      const localized = getSubLabel(sub, listingType, lang);
      return (
        normalizeSearchText(localized) === norm ||
        normalizeSearchText(sub.labelEn) === norm ||
        normalizeSearchText(sub.labelAm) === norm
      );
    });
    if (matched) {
      onChange({ subcategoryId: matched.id, customLabel: '' });
    } else {
      onChange({ subcategoryId: CUSTOM_SUBCATEGORY_ID, customLabel: clean });
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(0);
      } else if (items.length) {
        setActiveIndex((prev) => (prev + 1) % items.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (open && items.length) {
        setActiveIndex((prev) => (prev <= 0 ? items.length - 1 : prev - 1));
      }
    } else if (e.key === 'Enter' && open) {
      e.preventDefault();
      if (activeIndex >= 0 && items[activeIndex]) {
        const it = items[activeIndex];
        if (it.kind === 'general') commitGeneral();
        else if (it.kind === 'custom') commitCustom(it.label);
        else commitSub(it.sub);
      } else if (exactMatch) {
        commitSub(exactMatch);
      } else if (trimmed) {
        commitCustom(trimmed);
      } else {
        commitGeneral();
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
      setIsTyping(false);
      setActiveIndex(-1);
    }
  }

  return (
    <div ref={wrapperRef}>
      <div className="relative flex items-center">
        <Tag
          className="h-4 w-4 text-mk-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-controls={id ? `${id}-listbox` : undefined}
          value={inputText}
          placeholder={`${generalLabel} — ${copy.placeholder}`}
          onFocus={() => {
            setOpen(true);
            setIsTyping(false);
          }}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          className={`w-full pl-9 ${inputText ? 'pr-12' : 'pr-8'} py-2.5 rounded-lg border border-mk-border-strong bg-white text-sm text-mk-text placeholder:text-mk-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-primary`}
        />
        <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
          {inputText && (
            <button
              type="button"
              tabIndex={-1}
              aria-label={copy.clear}
              onClick={() => {
                commitGeneral();
                inputRef.current?.focus();
              }}
              className="p-1 rounded-md text-mk-muted hover:text-mk-text hover:bg-mk-bg cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            aria-label={copy.placeholder}
            onClick={() => {
              const next = !open;
              setOpen(next);
              if (next) inputRef.current?.focus();
            }}
            className="p-1 rounded-md text-mk-muted hover:text-mk-text cursor-pointer"
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>

        {open && (
          <ul
            id={id ? `${id}-listbox` : undefined}
            role="listbox"
            className="absolute top-full left-0 w-full mt-1.5 z-50 max-h-64 overflow-y-auto rounded-xl border border-mk-border-strong bg-white shadow-lg py-1 text-sm"
          >
            {items.map((item, idx) => {
              const isHighlighted = idx === activeIndex;
              if (item.kind === 'custom') {
                return (
                  <li key="__custom__" role="option" aria-selected={isCustomActive}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => commitCustom(item.label)}
                      className={`w-full px-3 py-2.5 text-left flex items-center gap-2 transition-colors cursor-pointer border-b border-mk-border ${
                        isHighlighted ? 'bg-mk-primary-soft text-mk-primary' : 'bg-mk-primary/[0.04] text-mk-primary hover:bg-mk-primary-soft'
                      }`}
                    >
                      <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="font-semibold truncate">{copy.useCustom(item.label)}</span>
                    </button>
                  </li>
                );
              }
              if (item.kind === 'general') {
                const selected = !valueId && !customLabel;
                return (
                  <li key="__general__" role="option" aria-selected={selected}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={commitGeneral}
                      className={`w-full px-3 py-2 text-left transition-colors cursor-pointer ${
                        isHighlighted
                          ? 'bg-mk-bg text-mk-text'
                          : selected
                            ? 'bg-mk-primary-soft/60 text-mk-primary font-semibold'
                            : 'text-mk-body hover:bg-mk-bg'
                      }`}
                    >
                      {generalLabel}
                    </button>
                  </li>
                );
              }
              const sub = item.sub;
              const selected = valueId === sub.id && !customLabel;
              const primary = getSubLabel(sub, listingType, lang);
              const secondary = lang === 'am' || lang === 'ti' ? sub.labelEn : sub.labelAm;
              return (
                <li key={sub.id} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => commitSub(sub)}
                    className={`w-full px-3 py-2 text-left flex flex-col gap-0.5 transition-colors cursor-pointer ${
                      isHighlighted
                        ? 'bg-mk-bg text-mk-text'
                        : selected
                          ? 'bg-mk-primary-soft/60 text-mk-primary'
                          : 'text-mk-text hover:bg-mk-bg'
                    }`}
                  >
                    <span className={`leading-snug ${selected ? 'font-semibold' : 'font-medium'}`}>{primary}</span>
                    {secondary && secondary !== primary && (
                      <span className="text-[11px] text-mk-muted leading-tight">{secondary}</span>
                    )}
                  </button>
                </li>
              );
            })}
            {filteredSubs.length === 0 && showCustomOption && (
              <li className="px-3 py-2 text-[11px] text-mk-muted">{copy.noMatches}</li>
            )}
          </ul>
        )}
      </div>

      <div className={`mt-1 flex items-center justify-between gap-2 text-[11px] text-mk-muted ${open ? 'invisible' : ''}`}>
        <span>{copy.helper}</span>
        {isCustomActive && <span className="shrink-0 font-semibold text-mk-primary">{copy.customTag}</span>}
      </div>
    </div>
  );
}
