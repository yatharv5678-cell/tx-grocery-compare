import { appleMapsSearchUrl } from "./appleMaps";

type TokenCache = { accessToken: string; expiresAtMs: number } | null;
let tokenCache: TokenCache = null;

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env ${name}`);
  return v;
}

async function getAccessToken(): Promise<string> {
  const now = Date.now();
  if (tokenCache && tokenCache.expiresAtMs - 30_000 > now) return tokenCache.accessToken;

  const clientId = requireEnv("KROGER_CLIENT_ID");
  const clientSecret = requireEnv("KROGER_CLIENT_SECRET");
  const scope = process.env.KROGER_SCOPE || "product.compact";

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");

  const resp = await fetch("https://api.kroger.com/v1/connect/oauth2/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Authorization": `Basic ${basic}`,
    },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      scope
    }).toString(),
    cache: "no-store",
  });

  const j = await resp.json();
  if (!resp.ok) {
    throw new Error(`Kroger token failed: ${j?.error || resp.status} ${j?.error_description || ""}`.trim());
  }
  const accessToken = j.access_token as string;
  const expiresIn = (j.expires_in as number) || 1800;
  tokenCache = { accessToken, expiresAtMs: now + expiresIn * 1000 };
  return accessToken;
}

export async function krogerLocationsByZip(zip: string, limit = 12) {
  const token = await getAccessToken();
  const url = new URL("https://api.kroger.com/v1/locations");
  url.searchParams.set("filter.zipCode.near", zip);
  url.searchParams.set("filter.limit", String(limit));
  // optionally: url.searchParams.set("filter.radiusInMiles", "15");

  const resp = await fetch(url.toString(), {
    headers: { "Authorization": `Bearer ${token}` },
    cache: "no-store",
  });
  const j = await resp.json();
  if (!resp.ok) throw new Error(`Kroger locations failed: ${j?.error || resp.status}`);

  const data = (j.data || []) as any[];
  return data.map((x) => {
    const addr = x.address || {};
    const city = addr.city || "";
    const state = addr.state || "";
    const postalCode = addr.zipCode || "";
    const street = [addr.addressLine1, addr.addressLine2].filter(Boolean).join(" ");
    const name = x.name || x.chain || "Kroger";
    const distanceMiles = x.distance ? Number(x.distance) : undefined;

    return {
      id: `kroger:${x.locationId}`,
      name,
      provider: "kroger" as const,
      locationId: x.locationId as string,
      address: street,
      city,
      state,
      postalCode,
      distanceMiles,
      mapUrl: appleMapsSearchUrl(`${name} ${street} ${city} ${state} ${postalCode}`.trim()),
    };
  });
}

export async function krogerBestPriceForQuery(query: string, locationId: string) {
  const token = await getAccessToken();
  const url = new URL("https://api.kroger.com/v1/products");
  url.searchParams.set("filter.term", query);
  url.searchParams.set("filter.locationId", locationId);
  url.searchParams.set("filter.limit", "5");

  const resp = await fetch(url.toString(), {
    headers: { "Authorization": `Bearer ${token}` },
    cache: "no-store",
  });
  const j = await resp.json();
  if (!resp.ok) throw new Error(`Kroger products failed: ${j?.error || resp.status}`);

  const items = (j.data || []) as any[];
  if (!items.length) return null;

  // Pick the "best" match by having a price object, then lowest effective price.
  const candidates = items.map((p) => {
    const desc = p.description || "";
    const itemsArr = p.items || [];
    const item0 = itemsArr[0] || {};
    const price = item0.price || {};
    const regular = price.regular != null ? Number(price.regular) : null;
    const promo = price.promo != null ? Number(price.promo) : null;
    const effective = promo ?? regular;
    return { p, desc, regular, promo, effective };
  }).filter(c => c.effective != null);

  if (!candidates.length) return null;
  candidates.sort((a,b)=> (a.effective! - b.effective!));
  const best = candidates[0];

  // Some responses provide a "productId" you can link to kroger.com pages (not guaranteed)
  const productId = best.p.productId;
  const productUrl = productId ? `https://www.kroger.com/p/${encodeURIComponent(productId)}` : undefined;

  return {
    description: best.desc,
    regular: best.regular,
    promo: best.promo,
    productUrl,
  };
}
