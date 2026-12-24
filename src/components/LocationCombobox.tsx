import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, MapPin, Plus, X } from 'lucide-react';
import type { LanguageCode, LocationNode } from '../types';
import { CUSTOM_LOCATION_ID, normalizeSearchText } from '../utils/search';

const COMBOBOX_COPY: Record<
  LanguageCode,
  {
    typeOrSelect: string;
    helper: string;
    useCustom: (text: string) => string;
    filterByCustom: (text: string) => string;
    customTag: string;
    clear: string;
    noMatches: string;
  }
> = {
  am: {
    typeOrSelect: 'አካባቢ ይምረጡ ወይም ይፃፉ...',
    helper: 'ከዝርዝሩ ይምረጡ ወይም ከሌለ አካባቢ / ቦታውን በቀጥታ ይፃፉ።',
    useCustom: (text) => `“${text}” እንደ አካባቢ ተጠቀም`,
    filterByCustom: (text) => `በ“${text}” ፈልግ`,
    customTag: 'ብጁ አካባቢ',
    clear: 'አጽዳ',
    noMatches: 'በዝርዝሩ አልተገኘም — ከላይ በመንካት መጠቀም ይችላሉ።',
  },
  en: {
    typeOrSelect: 'Select or type a location...',
    helper: 'Choose from the list or type any location/area not listed.',
    useCustom: (text) => `Use “${text}”`,
    filterByCustom: (text) => `Filter by “${text}”`,
    customTag: 'Custom',
    clear: 'Clear',
    noMatches: 'Not in list — tap above to use what you typed.',
  },
  om: {
    typeOrSelect: 'Iddoo filadhu ykn barreessi...',
    helper: 'Tarree keessaa filadhu ykn iddoo hin jirre kallattiin barreessi.',
    useCustom: (text) => `“${text}” fayyadami`,
    filterByCustom: (text) => `“${text}” tiin barbaadi`,
    customTag: 'Kan barreeffame',
    clear: 'Haqi',
    noMatches: 'Tarree keessatti hin argamne — kan barreessite fayyadami.',
  },
  ti: {
    typeOrSelect: 'ቦታ ምረጽ ወይ ጸሓፍ...',
    helper: 'ካብ ዝርዝር ምረጽ ወይ ዘየለ ቦታ ብቀጥታ ጸሓፍ።',
    useCustom: (text) => `“${text}” ከም ቦታ ተጠቐም`,
    filterByCustom: (text) => `ብ“${text}” ድለ`,
    customTag: 'ብጁ ቦታ',
    clear: 'ኣጽሪ',
    noMatches: 'ኣብ ዝርዝር የለን — ዝጸሓፍካዮ ተጠቐም።',
  },
  so: {
    typeOrSelect: 'Dooro ama qor goob...',
    helper: 'Ka dooro liiska ama qor goob aan ku jirin.',
    useCustom: (text) => `Isticmaal “${text}”`,
    filterByCustom: (text) => `Ku raadi “${text}”`,
    customTag: 'Gaar ah',
    clear: 'Nadiifi',
    noMatches: 'Liiska kuma jiro — isticmaal waxaad qortay.',
  },
};

export interface LocationComboboxProps {
  id?: string;
  lang: LanguageCode;
  locations: LocationNode[];
  valueId: string;
  customLabel?: string;
  mode: 'select' | 'filter';
  allLabel?: string;
  placeholder?: string;
  ariaLabel?: string;
  showHelper?: boolean;
  showIcon?: boolean;
  className?: string;
  inputClassName?: string;
  onChange: (next: { locationId: string; customLabel: string }) => void;
}

function displayNodeLabel(node: LocationNode, lang: LanguageCode): string {
  return lang === 'am' || lang === 'ti' ? node.labelAm : node.labelEn;
}

export function LocationCombobox({
  id,
  lang,
  locations,
  valueId,
  customLabel = '',
  mode,
  allLabel,
  placeholder,
  ariaLabel,
  showHelper = false,
  showIcon = true,
  className = '',
  inputClassName = '',
  onChange,
}: LocationComboboxProps) {
  const copy = COMBOBOX_COPY[lang] ?? COMBOBOX_COPY.am;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isTyping, setIsTyping] = useState(false);

  const selectedNode = useMemo(
    () => (valueId && valueId !== 'all' && valueId !== CUSTOM_LOCATION_ID ? locations.find((l) => l.id === valueId) : undefined),
    [locations, valueId]
  );

  const syncedLabel = useMemo(() => {
    if (mode === 'filter' && valueId === 'all' && !customLabel) return '';
    if (customLabel) return customLabel;
    if (selectedNode) return displayNodeLabel(selectedNode, lang);
    return '';
  }, [mode, valueId, customLabel, selectedNode, lang]);

  const [inputText, setInputText] = useState(syncedLabel);

  useEffect(() => {
    if (!isTyping) {
      setInputText(syncedLabel);
    }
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

  const filteredLocations = useMemo(() => {
    if (!normalizedInput) return locations;
    // When focused with the exact label of the already-selected node, show all options so user can switch easily
    if (!isTyping && selectedNode && trimmed === displayNodeLabel(selectedNode, lang)) {
      return locations;
    }
    return locations.filter((loc) => {
      const hay = normalizeSearchText(`${loc.labelAm} ${loc.labelEn} ${loc.city} ${loc.subCity} ${loc.region}`);
      return hay.includes(normalizedInput);
    });
  }, [locations, normalizedInput, isTyping, selectedNode, trimmed, lang]);

  const exactMatch = useMemo(() => {
    if (!normalizedInput) return undefined;
    return locations.find(
      (loc) =>
        normalizeSearchText(loc.labelAm) === normalizedInput ||
        normalizeSearchText(loc.labelEn) === normalizedInput
    );
  }, [locations, normalizedInput]);

  const showCustomOption = Boolean(trimmed) && !exactMatch;
  const isCustomActive = Boolean(trimmed) && valueId === CUSTOM_LOCATION_ID;

  type DropdownItem =
    | { kind: 'all' }
    | { kind: 'custom'; label: string }
    | { kind: 'node'; node: LocationNode };

  const dropdownItems: DropdownItem[] = useMemo(() => {
    const items: DropdownItem[] = [];
    if (showCustomOption) {
      items.push({ kind: 'custom', label: trimmed });
    }
    if (mode === 'filter') {
      items.push({ kind: 'all' });
    }
    for (const node of filteredLocations) {
      items.push({ kind: 'node', node });
    }
    return items;
  }, [showCustomOption, trimmed, mode, filteredLocations]);

  function commitNode(node: LocationNode) {
    const label = displayNodeLabel(node, lang);
    setInputText(label);
    setIsTyping(false);
    setOpen(false);
    setActiveIndex(-1);
    onChange({ locationId: node.id, customLabel: '' });
  }

  function commitCustom(label: string) {
    const clean = label.trim();
    if (!clean) {
      commitReset();
      return;
    }
    setInputText(clean);
    setIsTyping(false);
    setOpen(false);
    setActiveIndex(-1);
    onChange({ locationId: CUSTOM_LOCATION_ID, customLabel: clean });
  }

  function commitReset() {
    setInputText('');
    setIsTyping(false);
    setOpen(false);
    setActiveIndex(-1);
    onChange({ locationId: mode === 'filter' ? 'all' : '', customLabel: '' });
  }

  function handleInputChange(nextVal: string) {
    setInputText(nextVal);
    setIsTyping(true);
    setOpen(true);
    setActiveIndex(-1);
    const clean = nextVal.trim();
    if (!clean) {
      onChange({ locationId: mode === 'filter' ? 'all' : '', customLabel: '' });
      return;
    }
    const norm = normalizeSearchText(clean);
    const matched = locations.find(
      (loc) =>
        normalizeSearchText(loc.labelAm) === norm ||
        normalizeSearchText(loc.labelEn) === norm
    );
    if (matched) {
      onChange({ locationId: matched.id, customLabel: '' });
    } else {
      // Automatically treat typed location as custom so user doesn't even need to click dropdown
      onChange({ locationId: CUSTOM_LOCATION_ID, customLabel: clean });
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(0);
      } else {
        setActiveIndex((prev) => (dropdownItems.length ? (prev + 1) % dropdownItems.length : -1));
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (open && dropdownItems.length) {
        setActiveIndex((prev) => (prev <= 0 ? dropdownItems.length - 1 : prev - 1));
      }
    } else if (e.key === 'Enter' && open) {
      if (activeIndex >= 0 && dropdownItems[activeIndex]) {
        e.preventDefault();
        const item = dropdownItems[activeIndex];
        if (item.kind === 'all') commitReset();
        else if (item.kind === 'custom') commitCustom(item.label);
        else commitNode(item.node);
      } else if (mode === 'select') {
        e.preventDefault();
        if (exactMatch) commitNode(exactMatch);
        else if (trimmed) commitCustom(trimmed);
      } else {
        setOpen(false);
        setIsTyping(false);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
      setIsTyping(false);
      setActiveIndex(-1);
    }
  }

  const effectivePlaceholder = placeholder ?? (mode === 'filter' ? allLabel ?? copy.typeOrSelect : copy.typeOrSelect);

  return (
    <div ref={wrapperRef} className={className}>
      <div className="relative flex items-center">
        {showIcon && (
          <MapPin
            className="h-4 w-4 text-mk-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
        )}
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-controls={id ? `${id}-listbox` : undefined}
          aria-label={ariaLabel ?? effectivePlaceholder}
          value={inputText}
          placeholder={effectivePlaceholder}
          onFocus={() => {
            setOpen(true);
            setIsTyping(false);
          }}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          className={`w-full ${showIcon ? 'pl-9' : 'pl-3.5'} ${inputText ? 'pr-12' : 'pr-8'} ${inputClassName}`}
        />
        <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
          {inputText && (
            <button
              type="button"
              tabIndex={-1}
              aria-label={copy.clear}
              onClick={() => {
                commitReset();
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
            aria-label={effectivePlaceholder}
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
            className={`absolute top-full left-0 mt-1.5 z-50 max-h-64 overflow-y-auto rounded-xl border border-mk-border-strong bg-white shadow-lg py-1 text-sm ${
              mode === 'filter' ? 'min-w-full sm:min-w-[300px]' : 'w-full'
            }`}
          >
          {dropdownItems.map((item, idx) => {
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
                    <span className="font-semibold truncate">
                      {mode === 'filter' ? copy.filterByCustom(item.label) : copy.useCustom(item.label)}
                    </span>
                  </button>
                </li>
              );
            }
            if (item.kind === 'all') {
              const selected = valueId === 'all' && !customLabel;
              return (
                <li key="__all__" role="option" aria-selected={selected}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={commitReset}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isHighlighted
                        ? 'bg-mk-bg text-mk-text'
                        : selected
                          ? 'bg-mk-primary-soft/60 text-mk-primary font-semibold'
                          : 'text-mk-body hover:bg-mk-bg'
                    }`}
                  >
                    <span>{allLabel ?? copy.typeOrSelect}</span>
                  </button>
                </li>
              );
            }
            const loc = item.node;
            const selected = valueId === loc.id && !customLabel;
            const primary = displayNodeLabel(loc, lang);
            const secondary = lang === 'am' || lang === 'ti' ? loc.labelEn : loc.labelAm;
            return (
              <li key={loc.id} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => commitNode(loc)}
                  className={`w-full px-3 py-2 text-left flex flex-col gap-0.5 transition-colors cursor-pointer ${
                    isHighlighted
                      ? 'bg-mk-bg text-mk-text'
                      : selected
                        ? 'bg-mk-primary-soft/60 text-mk-primary'
                        : 'text-mk-text hover:bg-mk-bg'
                  }`}
                >
                  <span className={`leading-snug ${selected ? 'font-semibold' : 'font-medium'}`}>{primary}</span>
                  <span className="text-[11px] text-mk-muted leading-tight">{secondary}</span>
                </button>
              </li>
            );
          })}
          {filteredLocations.length === 0 && showCustomOption && (
            <li className="px-3 py-2 text-[11px] text-mk-muted">{copy.noMatches}</li>
          )}
        </ul>
        )}
      </div>

      {showHelper && (
        <div className={`mt-1 flex items-center justify-between gap-2 text-[11px] text-mk-muted ${open ? 'invisible' : ''}`}>
          <span>{copy.helper}</span>
          {isCustomActive && (
            <span className="shrink-0 font-semibold text-mk-primary">{copy.customTag}</span>
          )}
        </div>
      )}
    </div>
  );
}
