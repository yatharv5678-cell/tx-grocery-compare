"use client";

import { useEffect, useMemo, useState } from "react";
import type { ItemQuote, Store } from "../lib/types";
import { money } from "../lib/money";

function Icon({ path }: { path: string }) {
  return (
    <span style={{ width: 18, height: 18, display: "inline-block" }} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d={path} />
      </svg>
    </span>
  );
}

function appleMaps(q: string) {
  return `https://maps.apple.com/?q=${encodeURIComponent(q)}`;
}

export default function Page() {
  const [zip, setZip] = useState("");
  const [zipOk, setZipOk] = useState(false);

  const [rawList, setRawList] = useState("milk 1 gallon\nbananas 2 lb\ncoke 12 pack");
  const [items, setItems] = useState<string[]>(["milk 1 gallon", "bananas 2 lb", "coke 12 pack"]);
  const [stores, setStores] = useState<Store[]>([]);
  const [quotes, setQuotes] = useState<ItemQuote[] | null>(null);

  const [error, setError] = useState<string>("");
  const [busy, setBusy] = useState(false);

  const totals = useMemo(() => {
    if (!quotes?.length) return [];
    const m = new Map<string, { name: string; total: number; provider: string }>();

    for (const q of quotes) {
      for (const l of q.lines) {
        const effective = (l.promoPrice ?? l.price);
        if (effective == null) continue;
        const cur = m.get(l.storeId) || { name: l.storeName, total: 0, provider: l.provider };
        cur.total += effective;
        m.set(l.storeId, cur);
      }
    }
    return [...m.entries()].map(([storeId, v]) => ({
      storeId, storeName: v.name, provider: v.provider, total: +v.total.toFixed(2)
    })).sort((a,b)=>a.total-b.total);
  }, [quotes]);

  async function useZip() {
    setError("");
    const z = zip.trim();
    const ok = /^\d{5}$/.test(z) && z.startsWith("7");
    setZipOk(ok);
    if (!ok) {
      setStores([]);
      setQuotes(null);
      setError("ZIP must be a Texas ZIP (5 digits, starts with 7). Example: 78701, 77002, 75201");
      return;
    }

    setBusy(true);
    try {
      const r = await fetch(`/api/stores?zip=${encodeURIComponent(z)}`, { cache: "no-store" });
      const j = await r.json();
      if (!r.ok) throw new Error(j?.error || "stores failed");
      setStores(j.stores || []);
    } catch (e: any) {
      setError(e?.message || "Failed to load stores");
      setStores([]);
    } finally {
      setBusy(false);
    }
  }

  async function normalize() {
    setError("");
    setBusy(true);
    try {
      const r = await fetch("/api/normalize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raw: rawList })
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j?.error || "normalize failed");
      setItems(j.items || []);
    } catch (e:any) {
      setError(e?.message || "Normalize failed");
    } finally {
      setBusy(false);
    }
  }

  async function compare() {
    setError("");
    setBusy(true);
    try {
      if (!stores.length) {
        throw new Error("Load stores first (enter ZIP → Use ZIP).");
      }
      const r = await fetch("/api/prices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ zip, items, stores })
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j?.error || "prices failed");
      setQuotes(j.quotes || []);
    } catch (e:any) {
      setError(e?.message || "Compare failed");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    // initial chips
    setItems(rawList.split(/\n|,/g).map(s=>s.trim()).filter(Boolean));
  }, []);

  const bestBasket = totals[0];

  return (
    <div className="wrap">
      <div className="row">
        <div className="pill glass">
          <Icon path="M6 6h15l-2 9H8L6 6Z M6 6 5 3H3 M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z M17 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" />
          <span style={{ fontSize: 13, opacity: .9 }}>TX Grocery Compare</span>
          <span className="badge">real prices (where supported)</span>
        </div>
      </div>

      <h1>Real prices near your Texas ZIP <span style={{ color: "var(--muted)" }}>(Kroger stores + Walmart online)</span></h1>
      <p>Kroger: store-specific pricing via locationId • Walmart: online pricing via affiliate search • Apple Maps links for navigation</p>

      <div className="space" />

      <div className="grid">
        <section className="card glass">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div className="row" style={{ gap: 10 }}>
              <Icon path="M12 21s7-4.4 7-11a7 7 0 1 0-14 0c0 6.6 7 11 7 11Z M12 10m-2.3 0a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0-4.6 0" />
              <h2>ZIP + list</h2>
            </div>
            <div className="sub">Texas only</div>
          </div>

          <div className="box" style={{ marginTop: 12 }}>
            <div className="small">Texas ZIP</div>
            <div className="row" style={{ gap: 10, marginTop: 8 }}>
              <input
                className="input mono"
                style={{ marginTop: 0, width: 140, borderRadius: 999 }}
                placeholder="78701"
                value={zip}
                onChange={(e)=>setZip(e.target.value.replace(/\D/g,"").slice(0,5))}
                onKeyDown={(e)=>{ if(e.key==="Enter"){ e.preventDefault(); useZip(); } }}
              />
              <button className="btn" onClick={useZip} disabled={busy}>
                <Icon path="M20 20l-3.2-3.2 M11 4a7 7 0 1 1 0 14a7 7 0 0 1 0-14Z" />
                Use ZIP
              </button>
            </div>
            <div className="small" style={{ marginTop: 10 }}>
              {stores.length ? `${stores.length} store options loaded` : "Loads nearby Kroger-owned stores + Walmart (online)"}
            </div>
          </div>

          <textarea value={rawList} onChange={(e)=>setRawList(e.target.value)} spellCheck={false} />

          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn" onClick={normalize} disabled={busy}>
              <Icon path="M12 2v4 M12 18v4 M4.9 4.9l2.8 2.8 M16.3 16.3l2.8 2.8 M2 12h4 M18 12h4 M4.9 19.1l2.8-2.8 M16.3 7.7l2.8-2.8" />
              Normalize (optional AI)
            </button>
            <button className="btn primary" onClick={compare} disabled={busy}>
              <Icon path="M11 4a7 7 0 1 1 0 14a7 7 0 0 1 0-14Z M20 20l-3.2-3.2" />
              Find best prices
            </button>
          </div>

          <div className="box" style={{ marginTop: 14 }}>
            <div className="small">Normalized items</div>
            <div className="chips">
              {items.map((it, idx)=>(
                <span className="chip" key={idx}>{it}</span>
              ))}
            </div>
            <div className="small" style={{ marginTop: 10 }}>
              Tip: set <span className="mono">OPENAI_API_KEY</span> on the server for AI normalization.
            </div>
          </div>

          {!!error && <div className="err">{error}</div>}
        </section>

        <section className="card glass">
          <div className="row" style={{ gap: 10 }}>
            <Icon path="M12 1v22 M17 5H9.5a3.5 3.5 0 0 0 0 7H14a3.5 3.5 0 0 1 0 7H6" />
            <h2>Results</h2>
          </div>

          <div className="box" style={{ marginTop: 12 }}>
            <div className="small">Map</div>
            <div style={{ marginTop: 6, fontSize: 14, fontWeight: 650 }}>
              {zipOk ? `Stores near ${zip}` : "Enter a Texas ZIP"}
            </div>
            <div className="links" style={{ marginTop: 10 }}>
              {stores.slice(0, 8).map((s)=>(
                <a className="linkpill" key={s.id} href={s.mapUrl || appleMaps(`${s.name} near ${zip} Texas`)} target="_blank" rel="noreferrer">
                  Apple Maps: {s.name}
                </a>
              ))}
            </div>
          </div>

          {!quotes?.length ? (
            <div className="box" style={{ marginTop: 12 }}>
              <div className="small">Tap <b>Find best prices</b> to fetch real prices.</div>
              <div className="small" style={{ marginTop: 10 }}>
                Kroger price data is store-specific (best match per item). Walmart is online best-match.
              </div>
            </div>
          ) : (
            <div style={{ marginTop: 12 }}>
              <div className="box">
                <div className="small">Best basket (total)</div>
                <div style={{ marginTop: 6, fontSize: 20, fontWeight: 680 }}>
                  {bestBasket ? `${bestBasket.storeName} • ${money(bestBasket.total)}` : "—"}
                </div>
                <div className="list">
                  {totals.slice(0, 8).map((t)=>(
                    <div className="rowline" key={t.storeId}>
                      <div className="k">{t.storeName}</div>
                      <div className="v">{money(t.total)}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space" />

              <div className="box">
                <div className="small">Cheapest per item</div>
                <div className="list">
                  {quotes.map((q, idx)=>{
                    const best = [...q.lines]
                      .map(l => ({ l, eff: (l.promoPrice ?? l.price) }))
                      .filter(x=>x.eff != null)
                      .sort((a,b)=> (a.eff! - b.eff!))[0];

                    return (
                      <div className="rowline" key={idx}>
                        <div style={{ minWidth: 0 }}>
                          <div className="k" style={{ fontWeight: 650, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", maxWidth: 360 }}>
                            {q.normalizedName}
                          </div>
                          <div className="small">
                            Best: {best ? best.l.storeName : "No matches"}
                          </div>
                        </div>
                        <div className="v">{best ? money(best.eff!) : "—"}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {quotes?.length ? (
        <>
          <div className="space" />
          <section className="card glass">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <h2>Breakdown + direct links</h2>
              <div className="sub">ZIP: <span className="mono">{zip || "(none)"}</span></div>
            </div>

            <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", marginTop: 12 }}>
              {quotes.map((q, idx)=>(
                <div className="box" key={idx}>
                  <div className="row" style={{ justifyContent:"space-between" }}>
                    <div className="k" style={{ fontWeight: 700 }}>{q.normalizedName}</div>
                    <a className="linkpill" href={appleMaps(`${q.normalizedName} near ${zip} Texas`)} target="_blank" rel="noreferrer">Apple Maps</a>
                  </div>

                  <div className="links">
                    {q.lines.map((l, j)=>(
                      l.productUrl ? (
                        <a className="linkpill" key={j} href={l.productUrl} target="_blank" rel="noreferrer">
                          {l.storeName}
                        </a>
                      ) : (
                        <a className="linkpill" key={j} href={l.provider==="kroger" ? `https://www.kroger.com/search?query=${encodeURIComponent(q.normalizedName)}` : `https://www.walmart.com/search?q=${encodeURIComponent(q.normalizedName)}`} target="_blank" rel="noreferrer">
                          {l.storeName}
                        </a>
                      )
                    ))}
                  </div>

                  <div className="list" style={{ marginTop: 10 }}>
                    {q.lines.map((l, j)=>{
                      const eff = l.promoPrice ?? l.price;
                      const label = eff == null ? "—" : money(eff);
                      const extra = l.promoPrice != null && l.price != null ? ` (reg ${money(l.price)})` : "";
                      return (
                        <div className="rowline" key={j}>
                          <div className="k">{l.storeName}</div>
                          <div className="v" title={l.note || ""}>{label}{extra}</div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="small" style={{ marginTop: 10 }}>
                    If a store shows “—”, the API didn’t find a confident match for this item name.
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : null}

      <div className="space" />
      <div className="box">
        <div className="small">
          Setup: Add env vars on Vercel for Kroger + (optional) Walmart + (optional) OpenAI.
          No keys are ever exposed to the browser.
        </div>
      </div>
    </div>
  );
}
