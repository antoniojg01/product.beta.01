# produtos-eon01

Simple web app to search products across multiple sources and rank by
"best cost benefit" (price vs quality signals).

## Run

- Install deps: `npm install`
- Start: `npm run dev`
- Open: http://localhost:3000

## Notes

- Mercado Livre and Magalu use public search pages (best-effort parsing).
- Shopee, AliExpress, Amazon are placeholders that require official APIs,
  affiliate feeds, or user-provided product URLs.
- Respect each platform terms of use and robots rules.
