'use client';

import Link from 'next/link';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import {
  AlertCircle,
  ArrowRight,
  Loader2,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import {
  isAllowedShortMapsUrl,
  parseCoordinatesOrMapsUrl,
} from '@/features/risk-analysis/locationParser';
import {
  LocationSearchResponseSchema,
  type AnalyzeRequest,
  type LocationSuggestion,
} from '@/features/risk-analysis/types';
import {
  buildAnalyzePayload,
  DEMO_PRESETS,
  type DemoPreset,
} from './mapHelpers';

const AUTOCOMPLETE_DEBOUNCE_MS = 300;
const MIN_AUTOCOMPLETE_LENGTH = 3;
const MAPS_URL_OR_SCHEME_REGEX =
  /(?:^https?:\/\/|maps\.app\.goo\.gl|goo\.gl\/maps|google\.com\/maps)/i;

function shouldFetchAutocomplete(rawQuery: string): boolean {
  const trimmed = rawQuery.trim();
  if (trimmed.length < MIN_AUTOCOMPLETE_LENGTH) {
    return false;
  }
  if (
    MAPS_URL_OR_SCHEME_REGEX.test(trimmed) ||
    isAllowedShortMapsUrl(trimmed)
  ) {
    return false;
  }
  return parseCoordinatesOrMapsUrl(trimmed) === null;
}

export interface LocationModalProps {
  onAnalyze: (request: AnalyzeRequest) => Promise<void> | void;
  isLoading: boolean;
  error: string | null;
  onClose?: () => void;
  variant?: 'landing' | 'overlay';
  isDark?: boolean;
}

export function LocationModal({
  onAnalyze,
  isLoading,
  error,
  onClose,
  variant = 'landing',
  isDark = false,
}: LocationModalProps) {
  const [query, setQuery] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isSearchingSuggestions, setIsSearchingSuggestions] = useState(false);

  const baseId = useId();
  const inputId = `${baseId}-location-input`;
  const listboxId = `${baseId}-location-listbox`;
  const errorId = `${baseId}-location-error`;
  const getOptionId = (index: number) => `${baseId}-location-option-${index}`;

  const inputRef = useRef<HTMLInputElement | null>(null);
  const comboboxContainerRef = useRef<HTMLDivElement | null>(null);
  const suppressNextFetchRef = useRef(false);

  const canAutocomplete = shouldFetchAutocomplete(query);
  const isDropdownOpen =
    isOpen && canAutocomplete && suggestions.length > 0 && !isLoading;
  const showSearchSpinner =
    isSearchingSuggestions && canAutocomplete && !isLoading;
  const activeOptionId =
    isDropdownOpen && activeIndex >= 0 && suggestions[activeIndex]
      ? getOptionId(activeIndex)
      : undefined;

  useEffect(() => {
    if (isLoading) {
      return;
    }

    if (suppressNextFetchRef.current) {
      suppressNextFetchRef.current = false;
      return;
    }

    const trimmed = query.trim();
    if (!shouldFetchAutocomplete(trimmed)) {
      return;
    }

    let controller: AbortController | null = null;
    let isCancelled = false;

    const timer = setTimeout(() => {
      if (isCancelled || suppressNextFetchRef.current) {
        setIsSearchingSuggestions(false);
        return;
      }

      controller = new AbortController();
      setIsSearchingSuggestions(true);

      fetch(`/api/locations/search?q=${encodeURIComponent(trimmed)}`, {
        signal: controller.signal,
      })
        .then(async (response) => {
          if (!response.ok) {
            return { suggestions: [] as LocationSuggestion[] };
          }
          const payload: unknown = await response.json();
          const parsed = LocationSearchResponseSchema.safeParse(payload);
          return parsed.success
            ? parsed.data
            : { suggestions: [] as LocationSuggestion[] };
        })
        .then((data) => {
          if (isCancelled || suppressNextFetchRef.current) {
            setIsSearchingSuggestions(false);
            return;
          }
          setSuggestions(data.suggestions);
          setIsOpen(data.suggestions.length > 0);
          setActiveIndex(-1);
          setIsSearchingSuggestions(false);
        })
        .catch((err: unknown) => {
          if (isCancelled) {
            return;
          }
          if (err instanceof DOMException && err.name === 'AbortError') {
            setIsSearchingSuggestions(false);
            return;
          }
          setSuggestions([]);
          setIsOpen(false);
          setActiveIndex(-1);
          setIsSearchingSuggestions(false);
        });
    }, AUTOCOMPLETE_DEBOUNCE_MS);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
      controller?.abort();
      setIsSearchingSuggestions(false);
    };
  }, [query, isLoading]);

  useEffect(() => {
    if (!isDropdownOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      const container = comboboxContainerRef.current;
      if (container && !container.contains(event.target as Node)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isDropdownOpen]);

  const handleSelectSuggestion = (suggestion: LocationSuggestion) => {
    suppressNextFetchRef.current = true;
    setQuery(suggestion.label);
    setSuggestions([]);
    setIsOpen(false);
    setActiveIndex(-1);
    setIsSearchingSuggestions(false);
    setValidationError(null);
    void onAnalyze({
      lat: suggestion.lat,
      lng: suggestion.lng,
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setValidationError(
        'Ingresá un link de Google Maps, coordenadas o el nombre de una zona.',
      );
      inputRef.current?.focus();
      return;
    }
    suppressNextFetchRef.current = true;
    setValidationError(null);
    setIsOpen(false);
    setActiveIndex(-1);
    setIsSearchingSuggestions(false);
    void onAnalyze(buildAnalyzePayload(trimmed));
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) {
      return;
    }

    if (event.key === 'ArrowDown') {
      if (suggestions.length === 0) {
        return;
      }
      event.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setActiveIndex(0);
      } else {
        setActiveIndex((prev) => (prev + 1) % suggestions.length);
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      if (suggestions.length === 0) {
        return;
      }
      event.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setActiveIndex(suggestions.length - 1);
      } else {
        setActiveIndex((prev) =>
          prev <= 0 ? suggestions.length - 1 : prev - 1,
        );
      }
      return;
    }

    if (event.key === 'Escape') {
      if (isOpen) {
        event.preventDefault();
        setIsOpen(false);
        setActiveIndex(-1);
      }
      return;
    }

    if (event.key === 'Enter' && isDropdownOpen && activeIndex >= 0) {
      const selected = suggestions[activeIndex];
      if (selected) {
        event.preventDefault();
        handleSelectSuggestion(selected);
      }
    }
  };

  const handlePresetClick = (preset: DemoPreset) => {
    suppressNextFetchRef.current = true;
    setValidationError(null);
    setSuggestions([]);
    setIsOpen(false);
    setActiveIndex(-1);
    setIsSearchingSuggestions(false);
    setQuery(preset.label);
    void onAnalyze({ lat: preset.lat, lng: preset.lng });
  };

  const displayError = validationError ?? error;

  return (
    <section
      aria-label="Buscador de ubicación"
      className={`relative w-full max-w-2xl rounded-2xl border p-5 transition-colors duration-200 sm:p-7 ${
        isDark
          ? 'border-[#1F2937] bg-[#111827] shadow-[0_16px_48px_rgba(0,0,0,0.45)]'
          : 'border-[#E2E8F0] bg-white shadow-[0_16px_48px_rgba(15,23,42,0.08)]'
      }`}
    >
      {variant === 'overlay' && onClose ? (
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar buscador"
          className={`absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-xl border transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
            isDark
              ? 'border-[#334155] bg-[#1E293B] text-[#94A3B8] hover:border-[#475569] hover:bg-[#334155] hover:text-[#F8FAFC] focus-visible:outline-[#3B82F6]'
              : 'border-[#E2E8F0] bg-[#F7F8FA] text-[#475569] hover:border-[#CBD5E1] hover:bg-[#F1F5F9] hover:text-[#0F172A] focus-visible:outline-[#1D4ED8]'
          }`}
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      ) : null}

      <div className="pr-10">
        <h1
          className={`text-2xl font-bold tracking-tight sm:text-3xl ${
            isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
          }`}
        >
          ¿Da para ir?
        </h1>
        <p
          className={`mt-1.5 text-sm leading-relaxed ${
            isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
          }`}
        >
          Pegá un link de Google Maps o escribí una zona para saber cómo está
          antes de salir.
        </p>
      </div>

      <search>
        <form onSubmit={handleSubmit} className="mt-5 space-y-3" noValidate>
          <label htmlFor={inputId} className="sr-only">
            Buscar barrio, dirección o enlace de Google Maps
          </label>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div ref={comboboxContainerRef} className="relative flex-1">
              <Search
                aria-hidden="true"
                className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${
                  isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
                }`}
              />
              <input
                ref={inputRef}
                id={inputId}
                name="location"
                type="search"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={isDropdownOpen}
                aria-controls={listboxId}
                aria-activedescendant={activeOptionId}
                aria-invalid={Boolean(displayError)}
                aria-describedby={displayError ? errorId : undefined}
                enterKeyHint="search"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={query}
                onChange={(event) => {
                  const nextValue = event.target.value;
                  suppressNextFetchRef.current = false;
                  setQuery(nextValue);
                  setIsSearchingSuggestions(false);
                  if (validationError) {
                    setValidationError(null);
                  }
                  if (!shouldFetchAutocomplete(nextValue)) {
                    setSuggestions([]);
                    setIsOpen(false);
                    setActiveIndex(-1);
                  }
                }}
                onKeyDown={handleInputKeyDown}
                onFocus={() => {
                  if (suggestions.length > 0 && !isLoading) {
                    setIsOpen(true);
                  }
                }}
                disabled={isLoading}
                placeholder="Pegá un link de Maps o escribí un barrio"
                className={`min-h-[48px] w-full rounded-xl border pl-10 pr-10 text-base transition focus:outline-none focus:ring-3 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 ${
                  displayError
                    ? isDark
                      ? 'border-[#FB7185] bg-[#090E1A] text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#FB7185] focus:ring-[#FB7185]/25 focus-visible:outline-[#FB7185]'
                      : 'border-[#E11D48] bg-white text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#E11D48] focus:ring-[#E11D48]/15 focus-visible:outline-[#E11D48]'
                    : isDark
                      ? 'border-[#334155] bg-[#090E1A] text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#3B82F6] focus:bg-[#090E1A] focus:ring-[#3B82F6]/25 focus-visible:outline-[#3B82F6]'
                      : 'border-[#E2E8F0] bg-[#F7F8FA] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:bg-white focus:ring-[#1D4ED8]/15 focus-visible:outline-[#1D4ED8]'
                }`}
              />
              {showSearchSpinner ? (
                <Loader2
                  aria-hidden="true"
                  className={`pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin ${
                    isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
                  }`}
                />
              ) : null}

              <ul
                id={listboxId}
                role="listbox"
                aria-label="Sugerencias de ubicación"
                hidden={!isDropdownOpen}
                className={
                  isDropdownOpen
                    ? `absolute left-0 right-0 z-30 max-h-64 overflow-y-auto rounded-xl border py-1.5 ${
                        variant === 'landing'
                          ? 'bottom-full mb-2'
                          : 'top-full mt-2'
                      } ${
                        isDark
                          ? 'border-[#334155] bg-[#0F172A] shadow-[0_12px_32px_rgba(0,0,0,0.6)]'
                          : 'border-[#E2E8F0] bg-white shadow-[0_12px_32px_rgba(15,23,42,0.12)]'
                      }`
                    : 'hidden'
                }
              >
                {suggestions.map((suggestion, index) => {
                  const isActive = index === activeIndex;
                  return (
                    <li
                      key={suggestion.id}
                      id={getOptionId(index)}
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setActiveIndex(index)}
                      onMouseDown={(event) => {
                        event.preventDefault();
                      }}
                      onClick={() => handleSelectSuggestion(suggestion)}
                      className={`flex min-h-[44px] cursor-pointer items-center gap-2.5 px-3.5 py-2 text-left text-sm transition ${
                        isActive
                          ? isDark
                            ? 'bg-[#1E293B] text-[#F8FAFC]'
                            : 'bg-[#EFF6FF] text-[#1D4ED8]'
                          : isDark
                            ? 'text-[#E2E8F0] hover:bg-[#1E293B]'
                            : 'text-[#0F172A] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <MapPin
                        aria-hidden="true"
                        className={`h-4 w-4 shrink-0 ${
                          isActive
                            ? isDark
                              ? 'text-[#60A5FA]'
                              : 'text-[#1D4ED8]'
                            : isDark
                              ? 'text-[#64748B]'
                              : 'text-[#94A3B8]'
                        }`}
                      />
                      <span className="min-w-0 flex-1 truncate font-medium">
                        {suggestion.label}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className={`inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold text-white shadow-sm transition focus:outline-none focus:ring-3 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
                isDark
                  ? 'bg-[#3B82F6] hover:bg-[#2563EB] focus:ring-[#3B82F6]/35 focus-visible:outline-[#3B82F6]'
                  : 'bg-[#1D4ED8] hover:bg-[#1E40AF] focus:ring-[#1D4ED8]/30 focus-visible:outline-[#1D4ED8]'
              }`}
            >
              {isLoading ? (
                <>
                  <Loader2
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin"
                  />
                  Analizando
                </>
              ) : (
                <>
                  <span>Analizar</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </>
              )}
            </button>
          </div>

          <div
            id={errorId}
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className={
              displayError
                ? `flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                    isDark
                      ? 'border-[#FB7185]/30 bg-[#4C0519]/50 text-[#FDA4AF]'
                      : 'border-[#E11D48]/25 bg-[#FFF1F2] text-[#BE123C]'
                  }`
                : 'sr-only'
            }
          >
            {displayError ? (
              <>
                <AlertCircle
                  aria-hidden="true"
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    isDark ? 'text-[#FB7185]' : 'text-[#E11D48]'
                  }`}
                />
                <span>{displayError}</span>
              </>
            ) : null}
          </div>
        </form>
      </search>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {DEMO_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            disabled={isLoading}
            onClick={() => handlePresetClick(preset)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
              isDark
                ? 'border-[#1F2937] bg-[#090E1A] text-[#E2E8F0] hover:border-[#3B82F6]/50 hover:bg-[#1E293B] hover:text-[#93C5FD] focus-visible:outline-[#3B82F6]'
                : 'border-[#E2E8F0] bg-[#F7F8FA] text-[#0F172A] hover:border-[#1D4ED8]/40 hover:bg-[#EFF6FF] hover:text-[#1D4ED8] focus-visible:outline-[#1D4ED8]'
            }`}
          >
            <MapPin
              aria-hidden="true"
              className={`h-3.5 w-3.5 ${
                isDark ? 'text-[#3B82F6]' : 'text-[#1D4ED8]'
              }`}
            />
            <span>{preset.label}</span>
          </button>
        ))}
      </div>

      <div
        className={`mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-xs ${
          isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
        }`}
      >
        <p>Info orientativa. Ante emergencias, llamá al 911.</p>
        <Link
          href="/terminos"
          className={`font-medium underline underline-offset-4 transition focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 ${
            isDark
              ? 'text-[#CBD5E1] hover:text-[#F8FAFC] focus-visible:outline-[#3B82F6]'
              : 'text-[#475569] hover:text-[#0F172A] focus-visible:outline-[#1D4ED8]'
          }`}
        >
          Términos y privacidad
        </Link>
      </div>
    </section>
  );
}
