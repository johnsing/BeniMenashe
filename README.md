# N-MENASHE

A bilingual Tanakh library, weekly Parasha reader, Jewish calendar, Torah video library and community Q&A — a mobile-first web app built for the Bnei Menashe community.

## Features

- **Home** — localized landing page with a live weekly Parasha card, Tanakh stats and quick links to every part of the app.
- **Library** — all 39 books of the Tanakh (Torah, Nevi'im, Ketuvim). Pick a book, browse its chapters, and read every chapter with **verse-by-verse Hebrew (RTL) + English** from the Sefaria API.
- **Weekly Parasha** — this week's Torah portion, plus all 54 parashiyot with bilingual reading, text size, and language controls.
- **Calendar** — a monthly Hebrew calendar with holidays, Rosh Chodesh, parashot, candle lighting and Havdalah times from Hebcal. Choose a city (persisted in a cookie), browse months, tap a day for its events, and see what's coming up.
- **Videos** — a Torah teaching library stored in the browser: add a YouTube video ID with title, speaker, description and topics, then search, filter, sort, watch with privacy-enhanced embeds, or remove entries.
- **Q&A** — a community questions-and-answers feed stored in the browser: ask a question with tags, search and filter, sort by latest/top/unanswered, upvote questions, and open a question to read and post answers.
- **Site-wide refresh** — a header refresh button reloads the current page on every route and device while keeping the app shell in place.
- English and Hebrew routing (RTL) with light and dark themes.

## Tech Stack

- Next.js 16 (App Router, Turbopack) · React 19 · TypeScript
- Tailwind CSS v4 + CSS custom properties
- next-intl (English, Hebrew routing)
- Supabase (`@supabase/supabase-js` + `@supabase/ssr`) configured for future app data
- Vercel Speed Insights (Core Web Vitals on every route and device)
- Sefaria API (biblical text and weekly Parasha) · Hebcal API (Jewish calendar and Shabbat times)
- framer-motion · GSAP · Lenis · react-icons

## Getting Started

```bash
npm install
```

Create a `.env.local` file in the project root (ignored by git) and add your Supabase project values:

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

No auth or admin flows are enabled yet. Library, Weekly Parasha and Calendar do not use Supabase. Videos and Q&A currently save data in the browser's `localStorage`.

### Videos & Q&A schema

The database schema for shared Videos and Q&A content lives in:

```text
supabase/migrations/20261227000000_videos_and_qa.sql
```

Run it in the Supabase SQL Editor (or apply it with `supabase db push`). It creates:

- `videos` — YouTube ID, title, speaker, description, tags and timestamps
- `qa_questions` — title, body, author, tags, answer/vote/view counts and timestamps
- `qa_answers` — answers linked to a question, with automatic answer counts
- `qa_votes` — one upvote per visitor key per question, with automatic vote counts

Visitors can read public content and add videos, questions and answers. Voting, view counts and answer counts go through security-definer functions (`toggle_qa_vote`, `qa_my_votes`, `record_qa_view`), and updating or deleting rows is reserved for the service role. Applying the SQL does not switch the UI over to Supabase yet — the Videos and Q&A boards still use `localStorage` until their data layer is connected.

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
│   ├── page.tsx              # Localized homepage (weekly Parasha + quick links)
│   ├── library/              # Tanakh index → book → chapter reader
│   │   ├── [book]/           # Chapter list
│   │   ├── [book]/[chapter]/ # Bilingual chapter reader (Sefaria API)
│   │   └── parashat/         # This week's parasha (+ [slug] archive)
│   ├── calendar/             # Monthly Hebrew calendar (Hebcal)
│   ├── videos/               # Video library (+ [youtubeId] legacy redirects)
│   ├── watch/                # Video watch page
│   └── qa/                   # Q&A feed (+ [id] question and answers)
├── api/geo/                  # City search proxy for the calendar location picker
└── icon.svg
components/
├── Library/                  # Book browser, chapter select, reader shell
├── Calendar/                 # Month grid, location picker
├── Videos/                   # Video board, cards, add dialog, watch view
├── Qa/                       # Q&A board, cards, ask dialog, detail view
├── providers/                # SmoothScroll (Lenis + GSAP)
├── Avatar.tsx
├── LocaleSwitcher.tsx        # HE / EN switcher
├── MobileNav.tsx
├── SiteFooter.tsx
└── SiteHeader.tsx
content/                      # Static books and parashiyot metadata
lib/
├── sefaria.ts                # Sefaria API client + HTML sanitizer
├── hebcal.ts                 # Hebcal API client for the Jewish calendar
├── calendarLocation.ts       # Calendar city cookie + popular locations
├── calendarTone.ts           # Shared event colors + category labels
├── videos.ts                 # Browser-local video library store
├── qa.ts                     # Browser-local Q&A store
├── format.ts                 # Locale, relative time, initials, avatar hues
└── supabase/                 # Browser/server clients + env config
styles/                       # Single global stylesheet
supabase/migrations/          # Videos and Q&A schema
i18n/                         # next-intl routing, navigation, request config
messages/                     # en.json, he.json
proxy.ts                      # Locale middleware
```

## Data Sources

- [Sefaria](https://www.sefaria.org/) — biblical text (Hebrew + English translations) and the weekly Parasha
- [Hebcal](https://www.hebcal.com/) — calendar events, Shabbat times and city search
- [YouTube](https://www.youtube.com/) — video IDs, thumbnails (`i.ytimg.com`) and privacy-enhanced embeds (`youtube-nocookie.com`)
- [Supabase](https://supabase.com/) — configured for future app data

## Deployment

Vercel deploys are configured in `vercel.json`. The install and build commands drop the unsupported `npm_config_cache_dir` environment variable that Vercel injects into npm builds, which otherwise makes npm 11 log `Unknown env config "cache-dir"`. Local scripts are unchanged.

`<SpeedInsights />` is mounted in the locale layout, so Vercel Speed Insights collects Core Web Vitals for every route and device once deployed.

## License

MIT (add a `LICENSE` file if you want others to reuse this code)
