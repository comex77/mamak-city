# 🧋 Mamak City

Play live at **[mamakcity.wanji.my](https://mamakcity.wanji.my)** 🇲🇾

An isometric 2.5D Malaysian Kopitiam & Mamak restaurant simulation web game inspired by *Restaurant City* — built with React, TypeScript, HTML5 Canvas, Vite, and Cloudflare Workers + KV.

## Highlights (v8.0)
- **Authentic Malaysian Neighbourhood:** Isometric 24-jam Mamak shoplot with neighbouring *Kedai Runcit* & *Gunting Rambut*, *Kaki Lima* outdoor seating & rain canopy, Tingkat 2 VIP Rooftop Deck, passing Malaysian traffic, and dynamic **Panas Terik / Ribut Petir** weather with rain-on-zinc-roof sound.
- **30+ Malaysian Dishes & Viral Menu Lab:** Upgrade *Roti Canai, Nasi Lemak, Char Kway Teow, Nasi Kandar, Satay, Cendol, Teh Tarik, Milo Dinosaur* (Lv.1–10), unlock 4 Regional Branches (*KL, Penang, Johor, Sarawak*), and invent custom **Makmal Resipi Viral** specials (*Cheese Leleh, Sambal Petai, Telur Masin, Milo Tabur*).
- **Interactive Mini-Games & Events:** *Teh Tarik Pull Fever*, *Roti Canai Terbang*, *Kuah Banjir*, *Pop-Up Pasar Malam Rush*, *Malam Final Watch Party*, *Tempahan Kenduri Catering*, *Perang Mamak Rival Showdown*, *Daily Roda Mamak Spin*, *Double-Park Myvi*, *TNB Blackout*, and *DBKL Gred A* spot checks.
- **Mascots, Crew & Rider Fleet:** Level up 14 crew with Malaysian outfits (*Batik, Harimau Malaya*), adopt **Kucing Oyen, Kucing Tompok & Burung Murai**, upgrade your **Kapcai → Y15ZR → Superbike** Tapau fleet, and Prestige into a **5★ Empayar Mamak**.
- **Cross-Device Save & PWA:** Play on phone or laptop with offline `MC6-...` Save Codes or 6-letter Cloudflare KV Cloud Codes (`MAMAK-XXXXXX`), plus EN / BM / Manglish language support.

See [CHANGELOG.md](./CHANGELOG.md) for full release history.

## Development & Build
```bash
npm install
npm run dev
npm run build
```

## Deployment (Cloudflare Workers + KV)
- Configured via `wrangler.jsonc` and `worker/index.ts` (serves static Vite assets from `dist` + `/api/cloud-save` endpoints backed by KV binding `MAMAK_SAVES`).
