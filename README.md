# N-MENASHE

A bilingual Tanakh library and weekly Parasha reader — a mobile-first web app built for the Bnei Menashe community.

## Features

- **Library** — all 39 books of the Tanakh (Torah, Nevi'im, Ketuvim). Pick a book, browse its chapters, and read every chapter with **verse-by-verse Hebrew (RTL) + English** from the Sefaria API.
- **Weekly Parasha** — this week's Torah portion, plus all 54 parashiyot with bilingual reading, text size, and language controls.
- English and Hebrew routing (RTL) with light and dark themes.

## Tech Stack

- Next.js 16 (App Router, Turbopack) · React 19 · TypeScript
- Tailwind CSS v4 + CSS custom properties
- next-intl (English, Hebrew routing)
- Supabase (`@supabase/supabase-js` + `@supabase/ssr`) for future app data
- Sefaria API (biblical text and weekly Parasha)
- framer-motion · GSAP · Lenis · react-icons

## Getting Started

```bash
npm install
```

Create a local environment file and add your Supabase project values:

```bash
cp .env.example .env.local
```

On PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Then start the dev server and open http://localhost:3000:

```bash
npm run dev
```

## Supabase

Supabase client helpers are ready in `lib/supabase/`:

- `client.ts` — browser client
- `server.ts` — server client for Server Components, Server Actions, and Route Handlers
- `config.ts` — shared environment validation

Set these variables in `.env.local` (from **Project Settings → API**):

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon/public key |

No tables, auth flows, or data features are enabled yet. The app starts clean so new Supabase-backed features can be added later.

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
├── [locale]/
│   ├── layout.tsx            # Locale shell (header, footer, mobile nav)
│   ├── page.tsx              # Redirects to /library
│   └── library/              # Tanakh index → book → chapter reader
│       ├── [book]/           # Chapter list
│       ├── [book]/[chapter]/ # Bilingual chapter reader (Sefaria API)
│       └── parashat/         # This week's parasha (+ [slug] archive)
└── icon.svg
components/
├── Library/                  # Book browser, chapter select, reader shell
├── providers/                # SmoothScroll (Lenis + GSAP)
├── LocaleSwitcher.tsx        # HE / EN switcher
├── MobileNav.tsx
├── SiteFooter.tsx
└── SiteHeader.tsx
content/                      # Static books and parashiyot metadata
lib/
├── sefaria.ts                # Sefaria API client + HTML sanitizer
└── supabase/                 # Browser/server clients + env config
styles/                       # Single global stylesheet
i18n/                         # next-intl routing, navigation, request config
messages/                     # en.json, he.json
proxy.ts                      # Locale middleware
```

## Data Sources

- [Sefaria](https://www.sefaria.org/) — biblical text (Hebrew + English translations) and the weekly Parasha
- [Supabase](https://supabase.com/) — configured for future app data

## License

MIT (add a `LICENSE` file if you want others to reuse this code)
