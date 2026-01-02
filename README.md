# TX Grocery Compare (Real Prices MVP)

This is a **deployable** web app that compares **real prices** near a Texas ZIP using:
- **Kroger Public APIs**: store locations + store-specific product pricing (best match per item).
- **Walmart Affiliate Search API (optional)**: online price best match.
- **OpenAI (optional)**: item list normalization.

## Why not H-E-B / Target / etc?
H‑E‑B doesn't offer a public consumer pricing API. Many other retailers require partnerships or paid data sources.
This MVP stays **legal + reliable** by using official APIs where available.

## Deploy (recommended)
1. Create a free Kroger developer account and get:
   - KROGER_CLIENT_ID
   - KROGER_CLIENT_SECRET
2. (Optional) Get a Walmart affiliate API key:
   - WALMART_AFFILIATE_API_KEY
3. Deploy to Vercel:
   - Import this project
   - Add env vars (see .env.example)
   - Deploy

## Local run (optional)
- npm i
- npm run dev

## Notes
- If a store shows “—”, the API couldn’t find a confident match for that item name.
- Using AI normalization greatly improves match quality.
