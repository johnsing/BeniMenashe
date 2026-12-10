# N-MENASHE

Torah, zmanim, and community — a mobile-first web app. A trilingual community platform with posts, comments, tags and profiles, alongside daily prayer times as a live "train board," the full Tanakh as a bilingual reader, weekly parasha pages, curated video teachings, and a community Q&A.

## Features

- **Community** — a DEV-style feed with accounts, Markdown posts, tags, reactions, comments, bookmarks, follows, profiles and search, in Thadou (default), Hebrew (RTL) and English.
- **Explore** — the portal section map for the wider N-MENASHE project.
- **Zmanim Train** — daily zmanim (dawn → nightfall) on an animated transit-board: live clock, countdown pills, status indicators, and a location picker (Israeli cities + browser geolocation). On Fridays it shows **candle lighting**, on Saturdays **havdalah**, and the weekly **parasha** in the header.
- **Library** — all 39 books of the Tanakh (Torah, Nevi'im, Ketuvim). Click a book → see all its chapters → read any chapter with **verse-by-verse Hebrew (RTL) + English**, powered by the free Sefaria API (no key required).
- **Parashat** — weekly Torah portion pages, linked from the zmanim board.
- **Videos** — curated Torah & holiday teachings (privacy-enhanced YouTube embeds).
- **Q&A** — community question feed with detail pages.
- Dark theme, mobile-first with a responsive social shell and bottom navigation.

## Tech Stack

- Next.js 16 (App Router, Turbopack) · React 19 · TypeScript
- Tailwind CSS v4 + CSS custom properties
- next-intl (Thadou, Hebrew, English routing)
- SQLite via Node's built-in `node:sqlite` — local database in `data/`, seeded automatically
- React Markdown + remark-gfm for post rendering
- Hebcal API (zmanim & shabbat times) · Sefaria API (biblical text)
- framer-motion (animations) · react-icons

## Getting Started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

The community database is created on first run at `data/community.db` (gitignored). In read-only or serverless environments it falls back to the OS temp directory; set `COMMUNITY_DB_PATH` to use a custom path. Seeded demo accounts have no password, so sign up a new account to use authenticated features.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint |

## Project Structure

```javascript
app/
├── [locale]/                 # Route files only
│   ├── layout.tsx            # Locale shell (top bar, footer, mobile nav)
│   ├── page.tsx              # Community feed
│   ├── explore/              # Portal section map
│   ├── posts/                # Post detail + edit
│   ├── write/                # Post editor
│   ├── u/[username]/         # Profiles
│   ├── tags/                 # Tag index + tag feeds
│   ├── bookmarks/            # Saved posts
│   ├── search/               # Search results
│   ├── settings/             # Profile settings
│   ├── login/ · signup/      # Auth pages
│   ├── [section]/            # Placeholder sections (history, yeshiva)
│   ├── calendar/             # Zmanim Train timetable
│   ├── library/              # Tanakh index → book → chapter reader
│   │   ├── [book]/           # Chapter list
│   │   ├── [book]/[chapter]/ # Bilingual chapter reader (Sefaria API)
│   │   └── parashat/         # This week's parasha (+ [slug] archive)
│   ├── videos/               # Video teachings
│   └── qa/                   # Community Q&A (+ [id] detail pages)
└── icon.svg                  # App icon
components/
├── Social/                   # Feed, posts, editor, profile, nav, auth UI
├── Library/                  # Book browser, reader shell, chapter select
├── Zmanim/                   # Transit board (app, header, stations)
├── icons/                    # Animated WiFi status icon
├── providers/                # SmoothScroll (Lenis + GSAP)
├── LocaleSwitcher.tsx        # TD / HE / EN switcher
└── VideoGallery.tsx          # Video teachings gallery
content/                      # Static content (books, parashiyot, Q&A seed)
lib/
├── actions/                  # Server actions (auth, posts, social)
├── auth.ts · community.ts · db.ts · seed.ts · password.ts · slug.ts
├── format.ts                 # Dates, initials, avatar hues
├── qa.ts                     # Q&A storage helpers
├── sefaria.ts                # Sefaria API client + HTML sanitizer
├── wifiStatus.ts             # Zmanim board status logic
├── zmanim.ts                 # Hebcal API client + stations
└── zmanimLocations.ts        # Preset cities + geolocation
styles/                       # Global, library, Q&A, videos, zmanim CSS
i18n/                         # next-intl routing, navigation, request config
messages/                     # td.json, he.json, en.json
proxy.ts                      # Locale middleware
```

## Data Sources

- [Hebcal](https://www.hebcal.com/) — zmanim, shabbat times, Hebrew calendar
- [Sefaria](https://www.sefaria.org/) — biblical text (Hebrew + English translations)

Both are free, no API key required.

## License

MIT (add a `LICENSE` file if you want others to reuse this code)
