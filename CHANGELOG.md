# 📋 Changelog — Mamak City

All notable updates and fixes for **Mamak City** ([mamakcity.wanji.my](https://mamakcity.wanji.my)).

---

## [v8.0] — 2026-12-27
### Added
- **🧪 Makmal Resipi Viral (Custom Secret Menu Lab):** Mix any active dish with a Malaysian viral topping (*🧀 Cheese Leleh, 🌶️ Sambal Petai, 🥚 Telur Masin, 🍫 Milo Tabur Kaw*), name your creation, and launch it for **+50% RM Viral Orders**.
- **🏸 Malam Final Watch Party (Badminton & Harimau Malaya):** Timed live finals (*Thomas Cup MAS vs INA, Piala AFF Final, Olympic Badminton Final*) with waving Malaysian flags outside your shop and an interactive **📣 SORAK!!** cheer challenge rewarding **+RM 420–520**, **+2★ Popularity**, **+25% Fever**, and a free **🏆 Piala Juara Malaysia** trophy.
- **🛵 Permanent Rider Fleet:** Hire and upgrade permanent parked delivery motorbikes outside your shop (**Kapcai EX5 → Y15ZR Ysuku → Superbike Express**) for automatic passive Tapau RM payouts.
- **👑 Buka Empayar Mamak (Franchise Prestige Mode):** Reach Lv.12+ to Prestige (`1★ → 5★`), keeping unlocked dishes, branches, mascots & Rider Fleet while gaining permanent **+25% RM & +15% Speed** per star, a **Golden Signboard**, and an exclusive **👑 VIP Sultan Booth** (`+11.5★ Pop`).

---

## [v7.2 — UI Polish & Stability] — 2026-12-26
### Improved
- **📱 Slimmer Mobile Top HUD & Quick-Tray:** Tucked secondary controls into an expandable frosted-glass tray on mobile, plus a **single-row scrollable Build Drawer** tab bar.
- **✨ Kopitiam Glassmorphism & Event Countdowns:** Added frosted-glass HUD pills, tactile button press feedback, smooth modal rise animations, and live shrinking countdown bars on timed event banners.
- **🌟 Canvas Depth & Lighting:** Added soft 2.5D ground contact shadows under furniture, animated rising steam wisps over active stoves & Teh Tarik stations, and warm daylight / golden lantern nighttime vignettes.
- **👁️ 1-Tap Clean View & Onboarding Hints:** Added Clean View mode to admire your shop clutter-free, plus contextual first-time player tips.
- **Clearer Wording:** Polished Renovation Mode, Shop Paused, Pause/Resume, and Fever labels across EN / BM / Manglish.

### Fixed
- **All-Furniture Rotation:** Visually rotated/flipped all furniture items across the isometric grid with a golden facing direction arrow (`SE / SW / NW / NE`) while keeping text labels (`TANDAS`, `24 JAM`, `MILO`) readable.
- **Build Mode Crowd & Frozen FX:** Temporarily hid customers, staff, speech bubbles & status badges while decorating (restored immediately on **Done**), and kept floating texts & particles animating/fading cleanly while paused or building.
- **Tingkat 2 (2F) Support:** Fixed 2F furniture hit-testing, popover inspection, rotation, moving, storing, selling, and popularity calculation.
- **Entity Safety & Audio Sync:** Released staff/customers safely when moving/storing/selling furniture; stopped rain/ambience/music audio on Start Screen & Reset; synced saved audio on **Continue Shop**.
- **Daily Spin & Mini-Game Safety:** Fixed Roda Mamak to reset at **local Malaysia midnight** instead of UTC, prevented mid-spin close exploits, cleaned up mini-game completion timers on unmount, and prevented double-hiring staff or overwriting Cloud Save codes on shop reset.
- **Mobile WebView Clipboard Fallback:** Added safe clipboard copy fallback for Threads / Instagram in-app browsers, fixed Leaderboard shop badge code format (`SHOP-XXXX`), auto-cleared orphaned ready dishes on stoves, synced Set Jimat drink changes, and respected `ribut_petir` rain on uncovered Kaki Lima seats.

---

## [v7.0] — 2026-12-26
### Added
- **🎪 Pop-Up Pasar Malam Rush:** 32-second sidewalk frenzy along the Kaki Lima — tap the striped stall or banner to sling *Air Balang, Satay & Murtabak* up to a `10×` combo streak.
- **📦 Tempahan Kenduri & Office Catering Contracts:** Timed group catering orders (*KLCC Office Lunch, Kenduri Kahwin Taman, Bank Negara Breakfast, Universiti Malaya Supper*) with a parked **Mamak Catering Van** and RM 520–1,050 payouts.
- **🐾 Shop Mascot Squad:** Adopt **🐈‍⬛ Kucing Tompok** (patrols floor & auto-swats Lalat flies for `+RM 4`) and **🐦 Burung Murai** (golden songbird cage on Kaki Lima that slows customer impatience).
- **⛈️ Dynamic Malaysian Weather & Rain-on-Zinc-Roof Sound:** Cycles between Clear, **☀️ Panas Terik** (`2× RM` on cold drinks & desserts), and **⛈️ Ribut Petir** (rain streaks, lightning flashes, thunder rumble, continuous zinc-roof rain audio, `+35% RM` on hot dishes).

---

## [v6.5 — Cross-Device Save Codes] — 2026-12-26
### Added
- **📲 Transfer Save Between Phone & Laptop:** Added instant **Offline Save Codes (`MC6-...`)** plus short **6-letter Cloudflare KV Cloud Codes (`MAMAK-XXXXXX`)** powered by `worker/index.ts` and KV namespace `MAMAK_SAVES`.

---

## [v6.0] — 2026-12-26
### Added
- **🛣️ Malaysian Vibe Road & Neighbours:** Added neighbouring *Kedai Runcit* (with Tong Gas) & *Gunting Rambut* (spinning barber pole + red *POS* mailbox), black/white curb, Bonggol speed bump, *JLN MAKAN* signpost, TNB streetlamp, Teksi & Lori Milo.
- **🎡 Daily Roda Mamak Lucky Spin & 7-Day Streak**
- **⚔️ Perang Mamak Rival Showdown & Top Kedai Mamak Leaderboard**
- **📖 Buku Koleksi & VIP Regulars** (*Uncle Tan, Kak Ros, Bro Amir, Mat Salleh Sam*)
- **🏢 Tingkat 2 VIP Rooftop Deck** (1F/2F floor switcher with passive VIP income)
- **🗣️ EN / BM / Manglish Language Switcher & PWA Support** (`manifest.webmanifest`, `sw.js`, `icon.svg`)

---

## [v5.0] — 2026-12-25
### Added
- **☕ Authentic Mamak Shop Ambience Audio:** Procedural wok sizzle, cup clinks, and warm kopitiam chatter.
- **10 Malaysian Interactive Features:** *Roti Canai Terbang* mini-game, *Nasi Kandar Kuah Banjir* mini-game, *Boss Kira* 0.5s bill tap, *Double-Park Myvi* mic announcement, *Bola GOOOAL* cheer, *Midnight Konvoi Motor* supper rush, *Abang Tisu & Mak Cik Karipap* peddlers, *Lalat* fly swatting, *Mamak Polaroid Photo Mode & Customer Reviews*, and **4 Regional Branches** (*KL, Penang, Johor, Sarawak* — 30 dishes total).

---

## [v4.0] — 2026-12-25
### Added
- **🏮 4 Malaysian Festivals:** *Bazar Ramadan, CNY Prosperity (Lion Dance), Deepavali Lights (Kolam), Bulan Merdeka (Jalur Gemilang)*.
- **Expanded Catalog:** 8 new dishes (24 total), 9 new furniture items (*Satay Grill, Tandoori Oven, Auto-Milo Dispenser, Robot Mop*, etc.), 6 new crew (14 total) with **Lv.1–5 Staff Leveling & Malaysian Outfits** (*Kopitiam, Batik, Harimau Malaya*).
- **📦 Free Storeroom** & **🎵 Cozy Kopitiam Lo-Fi Music**.

---

## [v3.0] — 2026-12-25
### Added
- **Tapau Delivery Riders**, **Teh Tarik Pull Mini-Game** (up to `3× RM` Fever), **Signature Set Jimat Combos**, **Mak Cik Bawang**, **Kaki Lima Acoustic Busker**, **Kucing Oyen Adoption**, **TNB Blackout Fuse Box**, **Manual Pause / Auto Renovation Pause**, and **Mobile 2-Finger Pinch-to-Zoom**.

---

## [v2.0] — 2026-12-25
### Added
- **Malaysian Day/Night Cycle** (*Pagi → Tengahari → Petang → Malam → Supper 2AM*), **Permit Kaki Lima & Khemah Kanopi**, **Kucing Oyen**, **DBKL Hygiene Gred A**, **Malaysian Street Traffic**, and **Realistic Backlit Mamak Lightbox Start Screen** with 3 starter modes.

---

## [v1.0] — 2026-12-25
### Added
- Initial release of **Mamak City** — isometric 2.5D Malaysian Kopitiam & Mamak restaurant simulation web game with React, TypeScript, HTML5 Canvas, Vite, and Cloudflare Workers deployment.
