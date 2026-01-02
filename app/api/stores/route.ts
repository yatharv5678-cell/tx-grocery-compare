import { NextResponse } from "next/server";
import { krogerLocationsByZip } from "../../../lib/kroger";
import { appleMapsSearchUrl } from "../../../lib/appleMaps";
import type { Store } from "../../../lib/types";

function isValidTexasZip(zip: string) {
  return /^\d{5}$/.test(zip) && zip.startsWith("7");
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const zip = (searchParams.get("zip") || "").trim();

    if (!isValidTexasZip(zip)) {
      return NextResponse.json({ error: "ZIP must be a Texas ZIP (5 digits, starts with 7)" }, { status: 400 });
    }

    // Kroger: real nearby store locations
    const krogerStores = await krogerLocationsByZip(zip, 12);

    // Walmart: we don't have a free official public store-locator API here; keep a "virtual" provider entry.
    // You still get real online prices from Walmart Search API (if you add WALMART_AFFILIATE_API_KEY).
    const walmart: Store = {
      id: "walmart:online",
      name: "Walmart (Online)",
      provider: "walmart",
      mapUrl: appleMapsSearchUrl(`Walmart near ${zip} Texas`)
    };

    const stores: Store[] = [...krogerStores, walmart];
    return NextResponse.json({ zip, stores });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "stores failed" }, { status: 400 });
  }
}
