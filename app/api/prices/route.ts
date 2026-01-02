import { NextResponse } from "next/server";
import type { ItemQuote, Store, PriceLine } from "../../../lib/types";
import { krogerBestPriceForQuery } from "../../../lib/kroger";
import { walmartSearchBestPrice } from "../../../lib/walmart";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const zip = String(body.zip || "").trim();
    const items = Array.isArray(body.items) ? body.items.map((x:any)=>String(x).trim()).filter(Boolean) : [];
    const stores = Array.isArray(body.stores) ? body.stores as Store[] : [];

    if (!items.length) return NextResponse.json({ error: "No items provided" }, { status: 400 });
    if (!stores.length) return NextResponse.json({ error: "No stores provided" }, { status: 400 });

    const now = new Date().toISOString();

    const quotes: ItemQuote[] = [];
    for (const q of items) {
      const lines: PriceLine[] = [];

      for (const s of stores) {
        if (s.provider === "kroger" && s.locationId) {
          let note: string | undefined = undefined;
          try {
            const r = await krogerBestPriceForQuery(q, s.locationId);
            if (!r) {
              lines.push({ storeId: s.id, storeName: s.name, provider: "kroger", price: null, promoPrice: null, currency:"USD", lastUpdatedISO: now, note:"No match" });
            } else {
              lines.push({
                storeId: s.id,
                storeName: s.name,
                provider: "kroger",
                price: r.regular ?? null,
                promoPrice: r.promo ?? null,
                currency: "USD",
                productUrl: r.productUrl,
                lastUpdatedISO: now,
                note
              });
            }
          } catch (e:any) {
            lines.push({ storeId: s.id, storeName: s.name, provider: "kroger", price: null, promoPrice: null, currency:"USD", lastUpdatedISO: now, note: e?.message || "Error" });
          }
        }

        if (s.provider === "walmart") {
          try {
            const r = await walmartSearchBestPrice(q);
            if (!r) {
              lines.push({ storeId: s.id, storeName: s.name, provider: "walmart", price: null, currency:"USD", lastUpdatedISO: now, note: "Walmart API key missing or no match" });
            } else {
              lines.push({ storeId: s.id, storeName: s.name, provider: "walmart", price: r.price ?? null, currency:"USD", lastUpdatedISO: now, productUrl: r.url, note: r.name });
            }
          } catch (e:any) {
            lines.push({ storeId: s.id, storeName: s.name, provider: "walmart", price: null, currency:"USD", lastUpdatedISO: now, note: e?.message || "Error" });
          }
        }
      }

      quotes.push({ query: q, normalizedName: q, lines });
    }

    return NextResponse.json({ zip, quotes, lastUpdatedISO: now });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "prices failed" }, { status: 400 });
  }
}
