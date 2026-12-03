# LeadLine

LeadLine is a small lead tracker for service businesses (think tree care or
landscaping): track every quote from the first call to a closed job.

## Features

- **Leads list** at `/leads` with status filters, sorting (newest, quote,
  name, custom order) and a list or board (by status) view
- **Add, edit and delete** leads; changes go through the API and the UI
  updates once the server confirms
- **Inline rename** (double-click a name) and **drag to reorder** in custom order
- **Lead detail page** at `/leads/[id]`
- REST-style **API routes**: `GET`/`POST /api/leads` and
  `GET`/`PUT`/`DELETE /api/leads/[id]`

## Stack

- [Next.js 16](https://nextjs.org) App Router with
  [Cache Components](https://nextjs.org/docs/app/getting-started/caching)
  (`cacheComponents: true`)
- React 19 and TypeScript
- Plain CSS (`app/globals.css`), no CSS framework
- ESLint via `eslint-config-next`

## Run it locally

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000) (the leads list is at
[/leads](http://localhost:3000/leads)).

Other scripts:

```bash
npm run build   # production build
npm start       # serve the production build
npm run lint    # lint the project
```

## Data storage

Leads are kept **in memory** on the server (`lib/leads.ts`), seeded with six
sample leads, so changes reset when the server restarts. The browser also
saves the list to `localStorage`. On a serverless host such as Vercel, memory
isn't shared between function instances, so a real database is needed before
changes can be relied on there.

## Project layout

```
app/
  layout.tsx            root layout: top nav and footer
  page.tsx              dashboard
  leads/                leads list, detail page and client components
  api/leads/            route handlers
lib/
  leads.ts              in-memory lead store
  types.ts              Lead type
```

Preview branch test.
