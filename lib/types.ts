export type Store = {
  id: string;
  name: string;
  provider: "kroger" | "walmart";
  locationId?: string; // Kroger
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  distanceMiles?: number;
  mapUrl?: string;
};

export type PriceLine = {
  storeId: string;
  storeName: string;
  provider: Store["provider"];
  price: number | null;
  promoPrice?: number | null;
  unitPrice?: number | null;
  currency: "USD";
  productUrl?: string;
  lastUpdatedISO: string;
  note?: string;
};

export type ItemQuote = {
  query: string;
  normalizedName: string;
  lines: PriceLine[];
};
