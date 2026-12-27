"use client";

import { useEffect, useRef, useState } from "react";
import { importLibrary } from "@googlemaps/js-api-loader";
import { MapPin, Loader2, X } from "lucide-react";
import {
  createSearchSession,
  loadPlaceDetails,
  prepareGoogleMaps,
  readAddressParts,
  searchPlaces,
} from "@/utils/googleMaps";

export interface GoogleLocationData {
  lat: number;
  lng: number;
  line1: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

interface GoogleMapPickerProps {
  lat: number;
  lng: number;
  addressLine1?: string;
  onAddressLine1Change?: (val: string) => void;
  addressLine2?: string;
  onAddressLine2Change?: (val: string) => void;
  children?: React.ReactNode;
  onLocationSelect: (data: GoogleLocationData) => void;
}

export default function GoogleMapPicker({
  lat,
  lng,
  addressLine1 = "",
  onAddressLine1Change,
  addressLine2 = "",
  onAddressLine2Change,
  children,
  onLocationSelect,
}: GoogleMapPickerProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>(addressLine1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isGeocoding, setIsGeocoding] = useState<boolean>(false);
  const [suggestions, setSuggestions] = useState<google.maps.places.PlacePrediction[]>([]);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [notice, setNotice] = useState<string>("");

  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchIdRef = useRef(0);
  const locationIdRef = useRef(0);
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);

  // The map listeners are attached once, so they read the latest values from here.
  const latestRef = useRef({ searchQuery, onLocationSelect });
  latestRef.current = { searchQuery, onLocationSelect };

  useEffect(
    () => () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    },
    []
  );

  // Sync searchQuery when addressLine1 prop changes externally (e.g. from API response)
  useEffect(() => {
    if (addressLine1) {
      setSearchQuery(addressLine1);
    }
  }, [addressLine1]);

  const cancelSearch = () => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchIdRef.current += 1;
    setSuggestions([]);
  };

  const reverseGeocode = async (latitude: number, longitude: number) => {
    cancelSearch();
    const requestId = ++locationIdRef.current;
    setNotice("");
    setIsGeocoding(true);

    let result: google.maps.GeocoderResult | undefined;
    try {
      const { Geocoder } = await importLibrary("geocoding");
      const response = await new Geocoder().geocode({ location: { lat: latitude, lng: longitude } });
      result = response.results[0];
    } catch (err) {
      console.warn("Could not look up the address of this pin:", err);
    }

    setIsGeocoding(false);
    // A newer pin, search or edit has replaced this one.
    if (requestId !== locationIdRef.current) return;

    const parts = readAddressParts(
      (result?.address_components || []).map((c) => ({ name: c.long_name, types: c.types }))
    );
    const line1 = result?.formatted_address || latestRef.current.searchQuery;
    if (result) {
      setSearchQuery(line1);
    } else {
      setNotice("Pin saved, but its address could not be found. Please type or check the address yourself.");
    }

    latestRef.current.onLocationSelect({
      lat: latitude,
      lng: longitude,
      line1,
      city: parts.city,
      state: parts.state,
      postalCode: parts.postalCode,
      country: parts.country,
    });
  };

  const handleQueryChange = (value: string) => {
    cancelSearch();
    locationIdRef.current += 1;
    setSearchQuery(value);
    setNotice("");
    onAddressLine1Change?.(value);

    const input = value.trim();
    if (input.length < 3 || !mapRef.current) return;

    const requestId = searchIdRef.current;
    searchTimerRef.current = setTimeout(async () => {
      try {
        sessionTokenRef.current ??= await createSearchSession();
        const found = await searchPlaces(input, { sessionToken: sessionTokenRef.current });
        if (requestId !== searchIdRef.current) return;
        setSuggestions(found);
        setActiveIndex(0);
        if (found.length === 0) setNotice("No matching address found. Click the map to set the pin.");
      } catch (err) {
        console.warn("Address search failed:", err);
        if (requestId === searchIdRef.current) {
          setNotice("Address search is not available right now. Click the map to set the pin.");
        }
      }
    }, 300);
  };

  const handleSuggestionSelect = async (prediction: google.maps.places.PlacePrediction) => {
    cancelSearch();
    const requestId = ++locationIdRef.current;
    setSearchQuery(prediction.text.text);
    setNotice("");
    setIsGeocoding(true);

    try {
      const place = await loadPlaceDetails(prediction);
      sessionTokenRef.current = null;
      if (requestId !== locationIdRef.current) return;

      const position = { lat: place.lat, lng: place.lng };
      mapRef.current?.setCenter(position);
      mapRef.current?.setZoom(16);
      markerRef.current?.setPosition(position);
      markerRef.current?.setVisible(true);

      setSearchQuery(place.address);
      onLocationSelect({
        ...position,
        line1: place.address,
        city: place.city,
        state: place.state,
        postalCode: place.postalCode,
        country: place.country,
      });
    } catch (err) {
      console.warn("Could not load the selected place:", err);
      if (requestId === locationIdRef.current) {
        setNotice("Could not load this address. Click the map to set the pin.");
      }
    } finally {
      setIsGeocoding(false);
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (suggestions[activeIndex]) handleSuggestionSelect(suggestions[activeIndex]);
    } else if (e.key === "Escape") {
      cancelSearch();
    } else if (suggestions.length > 0 && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((prev) => (prev + step + suggestions.length) % suggestions.length);
    }
  };

  useEffect(() => {
    let cancelled = false;

    prepareGoogleMaps()
      .then(() => Promise.all([importLibrary("maps"), importLibrary("marker")]))
      .then(([{ Map }]) => {
        if (cancelled || !mapContainerRef.current) return;

        // Without a chosen location show the world map: never invent an address.
        const hasLocation = Boolean(lat && lng);
        const center = hasLocation ? { lat, lng } : { lat: 25, lng: 0 };

        const map = new Map(mapContainerRef.current, {
          center,
          zoom: hasLocation ? 14 : 2,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
          styles: [
            { elementType: "geometry", stylers: [{ color: "#242f3e" }] },
            { elementType: "labels.text.stroke", stylers: [{ color: "#242f3e" }] },
            { elementType: "labels.text.fill", stylers: [{ color: "#746855" }] },
            { featureType: "water", elementType: "geometry", stylers: [{ color: "#17263c" }] },
          ],
        });

        const marker = new google.maps.Marker({
          position: center,
          visible: hasLocation,
          map,
          draggable: true,
          animation: google.maps.Animation.DROP,
        });

        mapRef.current = map;
        markerRef.current = marker;
        setIsLoading(false);

        // If no initial addressLine1 text was provided, reverse geocode to fill location name in search input
        if (!addressLine1 && hasLocation) {
          reverseGeocode(lat, lng);
        }

        // Marker dragend event
        marker.addListener("dragend", () => {
          const pos = marker.getPosition();
          if (pos) {
            reverseGeocode(pos.lat(), pos.lng());
          }
        });

        // Map click event
        map.addListener("click", (e: google.maps.MapMouseEvent) => {
          if (e.latLng) {
            marker.setPosition(e.latLng);
            marker.setVisible(true);
            reverseGeocode(e.latLng.lat(), e.latLng.lng());
          }
        });
      })
      .catch((err) => {
        console.error("Failed to load Google Maps JS API:", err);
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // The map is created once; the effect below follows later position changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync marker when props change externally
  useEffect(() => {
    if (mapRef.current && markerRef.current && lat && lng) {
      const currentPos = markerRef.current.getPosition();
      if (!currentPos || Math.abs(currentPos.lat() - lat) > 0.0001 || Math.abs(currentPos.lng() - lng) > 0.0001) {
        const newPos = { lat, lng };
        markerRef.current.setPosition(newPos);
        markerRef.current.setVisible(true);
        mapRef.current.panTo(newPos);
      }
    }
  }, [lat, lng]);

  return (
    <div className="space-y-4">
      {/* 1. Address Line 1 */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-foreground flex items-center justify-between">
          <span>Address Line 1</span>
          <span className="text-[11px] text-muted-foreground font-normal">Search or pin on map</span>
        </label>
        <div className="relative flex flex-col sm:flex-row items-center gap-2">
          <div className="relative flex-1 w-full">
            <MapPin className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleQueryChange(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              onBlur={cancelSearch}
              autoComplete="off"
              role="combobox"
              aria-label="Address Line 1"
              aria-expanded={suggestions.length > 0}
              aria-controls="map-address-suggestions"
              placeholder="Search address or location"
              className="w-full bg-accent/60 border border-border rounded-xl pl-10 pr-9 py-3 text-xs sm:text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary shadow-xs transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear address"
                onClick={() => handleQueryChange("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer z-10"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            {suggestions.length > 0 && (
              <ul
                id="map-address-suggestions"
                role="listbox"
                className="absolute left-0 right-0 top-full mt-1 z-30 bg-card border border-border rounded-xl shadow-lg overflow-hidden"
              >
                {suggestions.map((prediction, index) => (
                  <li
                    key={prediction.placeId}
                    role="option"
                    aria-selected={index === activeIndex}
                    // Keeps the input focused, so its blur does not close the list before the click.
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => handleSuggestionSelect(prediction)}
                    className={`px-4 py-2.5 text-xs sm:text-sm text-foreground cursor-pointer ${
                      index === activeIndex ? "bg-accent" : ""
                    }`}
                  >
                    {prediction.text.text}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        {notice && <p className="text-[11px] text-muted-foreground" role="status">{notice}</p>}
      </div>

      {/* 2. Address Line 2 */}
      {onAddressLine2Change !== undefined ? (
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground flex items-center justify-between">
            <span>Address Line 2 (Suite / Unit / Floor)</span>
            <span className="text-[11px] text-muted-foreground font-normal">Optional</span>
          </label>
          <input
            type="text"
            value={addressLine2 || ""}
            onChange={(e) => onAddressLine2Change(e.target.value)}
            placeholder="e.g. Suite 3B, Level 4"
            className="w-full bg-accent/60 border border-border rounded-xl px-4 py-3 text-xs sm:text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary shadow-xs transition-all"
          />
        </div>
      ) : children ? (
        children
      ) : null}

      {/* 3. Google Map Canvas */}
      <div className="space-y-1.5 pt-1">
        <label className="text-xs font-semibold text-foreground flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-primary" />
            <span>Map Location</span>
          </span>
          <span className="text-[11px] text-muted-foreground font-normal italic">
            Click map or drag marker to pinpoint
          </span>
        </label>
        <div className="relative rounded-2xl overflow-hidden border border-border shadow-md h-[300px] sm:h-[360px] w-full bg-accent/30">
          <div ref={mapContainerRef} className="w-full h-full" />
          {(isLoading || isGeocoding) && (
            <div className="absolute inset-0 bg-background/60 backdrop-blur-xs flex items-center justify-center z-20">
              <div className="bg-card border border-border px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2 text-xs font-medium text-foreground">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                <span>{isLoading ? "Loading Google Map..." : "Fetching location details..."}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
