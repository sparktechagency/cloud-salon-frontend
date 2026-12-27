import { importLibrary, setOptions } from "@googlemaps/js-api-loader";
import { envConfig } from "@/envConfig";

export interface AddressParts {
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface PlaceDetails extends AddressParts {
  address: string;
  lat: number;
  lng: number;
}

interface SearchOptions {
  sessionToken?: google.maps.places.AutocompleteSessionToken;
  country?: string;
  citiesOnly?: boolean;
}

let ready: Promise<void> | null = null;

/** Sets the API key once for the whole site: the loader reports an error when it is set again. */
export const prepareGoogleMaps = () => {
  ready ??= envConfig()
    .then(({ googleMapsApiKey }) => {
      if (!googleMapsApiKey) throw new Error("The Google Maps key is missing");
      setOptions({ key: googleMapsApiKey, v: "weekly" });
    })
    .catch((err) => {
      ready = null;
      throw err;
    });
  return ready;
};

export const readAddressParts = (parts: { name: string; types: string[] }[]): AddressParts => {
  const find = (...types: string[]) => {
    for (const type of types) {
      const match = parts.find((part) => part.types.includes(type));
      if (match?.name) return match.name;
    }
    return "";
  };

  return {
    street: [find("street_number"), find("route")].filter(Boolean).join(" "),
    city: find("locality", "postal_town", "sublocality", "administrative_area_level_2"),
    state: find("administrative_area_level_1"),
    postalCode: find("postal_code"),
    country: find("country"),
  };
};

/**
 * Address suggestions from Places API (New). The older Autocomplete widget is not used on purpose:
 * it is not enabled for this project, and it leaves its dropdown on screen after the page changes.
 */
export const searchPlaces = async (input: string, { sessionToken, country, citiesOnly }: SearchOptions = {}) => {
  await prepareGoogleMaps();
  const { AutocompleteSuggestion } = await importLibrary("places");
  const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
    input,
    sessionToken,
    ...(country && { includedRegionCodes: [country] }),
    ...(citiesOnly && { includedPrimaryTypes: ["(cities)"] }),
  });
  return suggestions.flatMap((s) => (s.placePrediction ? [s.placePrediction] : []));
};

export const createSearchSession = async () => {
  await prepareGoogleMaps();
  const { AutocompleteSessionToken } = await importLibrary("places");
  return new AutocompleteSessionToken();
};

export const loadPlaceDetails = async (prediction: google.maps.places.PlacePrediction): Promise<PlaceDetails> => {
  const place = prediction.toPlace();
  await place.fetchFields({ fields: ["formattedAddress", "location", "addressComponents"] });
  if (!place.location) throw new Error("The place has no location");

  const parts = readAddressParts(
    (place.addressComponents || []).map((c) => ({ name: c.longText || "", types: c.types }))
  );
  return {
    ...parts,
    address: place.formattedAddress || parts.street || prediction.text.text,
    lat: place.location.lat(),
    lng: place.location.lng(),
  };
};
