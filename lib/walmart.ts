// Walmart "real prices" for online items is available via Walmart affiliate search API.
// Note: this is online catalog pricing; not always store-specific.
// Docs: https://walmart.io/docs/affiliates/v1/search

export async function walmartSearchBestPrice(query: string) {
  const apiKey = process.env.WALMART_AFFILIATE_API_KEY;
  if (!apiKey) return null;

  const url = new URL("https://api.walmartlabs.com/v1/search");
  url.searchParams.set("query", query);
  url.searchParams.set("format", "json");
  url.searchParams.set("apiKey", apiKey);

  const resp = await fetch(url.toString(), { cache: "no-store" });
  const j = await resp.json();
  if (!resp.ok) throw new Error(`Walmart search failed: ${j?.errors?.[0]?.message || resp.status}`);

  const items = (j.items || []) as any[];
  if (!items.length) return null;

  // pick lowest salePrice
  const candidates = items.map((it)=>({
    name: it.name as string,
    price: it.salePrice != null ? Number(it.salePrice) : null,
    url: it.productUrl as string | undefined
  })).filter(x=>x.price != null);

  if(!candidates.length) return null;
  candidates.sort((a,b)=>a.price!-b.price!);
  return candidates[0];
}
