'use client';

import { cn } from '@/lib/utils';
import { MapPin, Loader2, Navigation, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createSearchSession, loadPlaceDetails, searchPlaces } from '@/utils/googleMaps';

export interface GooglePlaceResult {
  address: string;
  lat: number;
  lng: number;
  city?: string;
}

interface GooglePlacesInputProps {
  placeholder?: string;
  value?: string;
  /** Called when the user picks a suggestion from the Google dropdown */
  onPlaceSelectAction: (result: GooglePlaceResult) => void;
  /** Called on every keystroke — lets the parent fall back to a plain keyword search */
  onTextChange?: (value: string) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  className?: string;
  /** ISO 3166-1 alpha-2 country code to restrict suggestions to, e.g. "et". Omit for worldwide suggestions. */
  country?: string;
  /** Google Places types to restrict suggestions, e.g. ['(cities)']. Omit for all types. */
  types?: string[];
  error?: boolean;
  variant?: 'light' | 'dark';
}

interface Suggestion {
  key: string;
  title: string;
  detail: string;
  load: () => Promise<GooglePlaceResult>;
}

// Free search, used only when Google cannot answer.
const searchOpenStreetMap = async (text: string): Promise<Suggestion[]> => {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(text)}&limit=5&addressdetails=1`
  );
  if (!response.ok) return [];
  const items: { place_id: number; display_name: string; lat: string; lon: string; address?: Record<string, string> }[] =
    await response.json();
  return items.map((item) => ({
    key: String(item.place_id),
    title: item.display_name.split(',')[0],
    detail: item.display_name,
    load: async () => ({
      address: item.display_name,
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
      city: item.address?.city || item.address?.town || item.address?.village || item.address?.state,
    }),
  }));
};

export function GooglePlacesInput({
  placeholder = 'Search address or location...',
  value = '',
  onPlaceSelectAction,
  onTextChange,
  onKeyDown,
  className,
  country,
  types = ['geocode'],
  error,
  variant = 'light',
}: GooglePlacesInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [inputVal, setInputVal] = useState(value);

  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestIdRef = useRef(0);
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const citiesOnly = types.includes('(cities)');

  const isInternalChangeRef = useRef(false);

  useEffect(() => {
    if (!isInternalChangeRef.current) {
      setInputVal(value);
    }
    isInternalChangeRef.current = false;
  }, [value]);

  const cancelSearch = () => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    requestIdRef.current += 1;
    setIsSearching(false);
    setShowSuggestions(false);
  };

  // Drop a pending search when the input goes away.
  useEffect(
    () => () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      requestIdRef.current += 1;
    },
    []
  );

  const isOpen = showSuggestions && suggestions.length > 0;

  // The list is drawn over the page, because the sections around this input cut off what overflows them.
  const [listPosition, setListPosition] = useState<{ top: number; left: number; width: number } | null>(null);
  useLayoutEffect(() => {
    if (!isOpen) return;
    const place = () => {
      const rect = inputRef.current?.getBoundingClientRect();
      if (rect) setListPosition({ top: rect.bottom + 4, left: rect.left, width: rect.width });
    };
    place();
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [isOpen]);

  // Handle click outside dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchGoogle = async (text: string): Promise<Suggestion[]> => {
    sessionTokenRef.current ??= await createSearchSession();
    const predictions = await searchPlaces(text, { sessionToken: sessionTokenRef.current, country, citiesOnly });
    return predictions.map((prediction) => ({
      key: prediction.placeId,
      title: prediction.mainText?.text || prediction.text.text,
      detail: prediction.text.text,
      load: async () => {
        const place = await loadPlaceDetails(prediction);
        sessionTokenRef.current = null;
        const city = place.city || undefined;
        return { address: citiesOnly && city ? city : place.address, lat: place.lat, lng: place.lng, city };
      },
    }));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const text = e.target.value;
    isInternalChangeRef.current = true;
    setInputVal(text);
    onTextChange?.(text);

    cancelSearch();
    if (text.trim().length < 2) {
      setSuggestions([]);
      return;
    }

    const requestId = requestIdRef.current;
    debounceTimerRef.current = setTimeout(async () => {
      setIsSearching(true);
      let found: Suggestion[] = [];
      try {
        found = await searchGoogle(text.trim());
      } catch (err) {
        console.warn('Google address search failed, using the free search:', err);
        found = await searchOpenStreetMap(text.trim()).catch(() => []);
      }
      if (requestId !== requestIdRef.current) return;
      setIsSearching(false);
      setSuggestions(found);
      setActiveIndex(-1);
      setShowSuggestions(found.length > 0);
    }, 350);
  };

  const handleSelect = async (item: Suggestion) => {
    cancelSearch();
    const requestId = requestIdRef.current;
    isInternalChangeRef.current = true;
    setInputVal(item.detail);
    try {
      const place = await item.load();
      if (requestId !== requestIdRef.current) return;
      isInternalChangeRef.current = true;
      setInputVal(place.address);
      onPlaceSelectAction(place);
    } catch (err) {
      console.warn('Could not load the selected place:', err);
      if (requestId === requestIdRef.current) onTextChange?.(item.detail);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const step = e.key === 'ArrowDown' ? 1 : -1;
        setActiveIndex((prev) => (prev < 0 && step < 0 ? suggestions.length - 1 : (prev + step + suggestions.length) % suggestions.length));
        return;
      }
      if (e.key === 'Enter' && suggestions[activeIndex]) {
        e.preventDefault();
        handleSelect(suggestions[activeIndex]);
        return;
      }
    }
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === 'Tab') cancelSearch();
    onKeyDown?.(e);
  };

  const isDark = variant === 'dark';

  return (
    <div className="relative w-full">
      <MapPin
        size={16}
        className={cn(
          'absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10 transition-colors',
          isDark ? 'text-zinc-400' : 'text-muted-foreground'
        )}
      />

      <input
        ref={inputRef}
        value={inputVal}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        onFocus={() => {
          if (suggestions.length > 0) setShowSuggestions(true);
        }}
        placeholder={placeholder}
        autoComplete="off"
        className={cn(
          'w-full h-11 rounded-xl pl-10 pr-9 font-medium text-xs sm:text-sm outline-none transition-all border',
          isDark
            ? 'bg-white/10 text-white placeholder:text-zinc-400 border-white/15 focus:border-[#D99722] focus:ring-1 focus:ring-[#D99722]/50'
            : 'bg-card text-foreground placeholder:text-muted-foreground border-border focus:border-primary focus:ring-2 focus:ring-primary/20',
          error && 'border-red-500 focus:ring-red-400',
          className
        )}
      />

      {isSearching && (
        <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-muted-foreground z-10" />
      )}

      {inputVal && !isSearching && (
        <button
          type="button"
          onClick={() => {
            isInternalChangeRef.current = true;
            setInputVal('');
            cancelSearch();
            setSuggestions([]);
            onTextChange?.('');
          }}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 cursor-pointer z-10"
          title="Clear location"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}

      {/* Suggestions */}
      {isOpen && listPosition && createPortal(
        <div
          ref={dropdownRef}
          style={listPosition}
          className={cn(
            'fixed z-50 rounded-xl shadow-xl border overflow-hidden backdrop-blur-md max-h-60 overflow-y-auto',
            isDark ? 'bg-[#252320]/95 border-white/20 text-white' : 'bg-card/95 border-border text-card-foreground'
          )}
        >
          {suggestions.map((item, index) => (
            <button
              key={item.key}
              type="button"
              onClick={() => handleSelect(item)}
              onMouseEnter={() => setActiveIndex(index)}
              className={cn(
                index === activeIndex && (isDark ? 'bg-white/10' : 'bg-accent'),
                'w-full text-left px-3.5 py-2.5 text-xs flex items-start gap-2.5 transition-colors border-b last:border-b-0 cursor-pointer',
                isDark
                  ? 'border-white/10 hover:bg-white/10 text-zinc-200 hover:text-white'
                  : 'border-border/50 hover:bg-accent text-foreground'
              )}
            >
              <Navigation size={13} className="text-[#D99722] shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold truncate">{item.title}</p>
                <p className={cn('text-[10px] truncate', isDark ? 'text-zinc-400' : 'text-muted-foreground')}>
                  {item.detail}
                </p>
              </div>
            </button>
          ))}
        </div>,
        document.body
      )}
    </div>
  );
}