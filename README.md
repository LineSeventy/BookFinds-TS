# BookFinds

**BookFinds** is a responsive book discovery and price comparison application built with React, TypeScript, and Supabase. It helps users search a catalog, explore book details, compare listings from National Book Store and Fully Booked, and save favorite books behind authentication.

[View the live application](https://book-finds-ts-mu.vercel.app)

## Highlights

- Search books by title, author, or ISBN with direct and typo-tolerant matching
- Compare PHP prices, availability, and retailer links across two bookstores
- Browse paginated results and open shareable ISBN detail pages
- Authenticate users with Supabase and protect profile and bookmark routes
- Save and remove bookmarks with user-scoped Supabase queries
- Persist search state in the URL for refreshable and shareable results
- Support loading, error, empty, and not-found states
- Provide responsive layouts and light/dark themes

## Technology

| Area | Tools |
| --- | --- |
| Interface | React 19, TypeScript, Tailwind CSS |
| Routing | React Router |
| Backend and auth | Supabase |
| Build tooling | Vite |
| Testing | Vitest, Testing Library, jsdom |
| Quality | ESLint, TypeScript |

## Engineering overview

- Centralized catalog queries in `src/lib/books.ts` for search, pagination, ISBN lookup, and retailer result merging.
- Added normalized ISBN handling and search fallback logic to improve matching across inconsistent catalog values.
- Used Supabase row filtering and batched reads to retrieve active catalog entries and reduce repeated client-side work.
- Combined duplicate retailer rows by ISBN into one catalog entry, with source-aware price and stock selection.
- Added React context providers for authentication and bookmark state across protected and public pages.
- Kept search criteria and pagination in URL query parameters so navigation and browser refreshes preserve context.
- Covered catalog parsing, price formatting, bookmark behavior, and page rendering with automated tests.

## Application routes

| Route | Page | Access |
| --- | --- | --- |
| `/` | Home | Public |
| `/books` | Catalog and search | Public |
| `/books/:isbnNumber` | ISBN details and price comparison | Public |
| `/bookmark` | Saved books | Authentication required |
| `/profile` | User profile | Authentication required |
| `/signUp` | Account registration | Public |
| `/login` | Account login | Public |
| `/about` | Project overview | Public |

## Running locally

### Prerequisites

- Node.js 18 or newer
- npm
- A Supabase project
- A populated `BookData` table

### Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the example environment file:

   ```bash
   copy .env.example .env.local
   ```

3. Add your Supabase project URL and anon/publishable key:

   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-publishable-or-anon-key
   ```

   Never expose a Supabase service-role key in a `VITE_` environment variable.

4. Start the development server:

   ```bash
   npm run dev
   ```

Vite will print the local URL in the terminal.

## Supabase data requirements

Catalog reads use a `BookData` table. The app filters for `is_active = true` and recognizes the supported source values `National Book Store` and `Fully Booked`.

Expected fields include:

- `id`
- `source`
- `href`
- `isbn`
- `title`
- `author`
- `description`
- `currency`
- `price`
- `previous_price`
- `out_of_stock`
- `is_active`
- `image_url`
- `stored_image_url`
- `updated_at`

The app groups records sharing an ISBN and displays the lower available price when both retailers provide one. The `updated_at` value is presented as a record timestamp, not as a real-time guarantee of retailer pricing.

Bookmarks require a `bookmarks` table with user ownership fields and appropriate Supabase row-level security policies. The client inserts, reads, and deletes rows for the signed-in user and can store either an ISBN or a title fallback.

Configure Supabase read access for `BookData` and appropriate authenticated access for `bookmarks`. This repository does not include a catalog importer or a database migration for creating either table.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check and create a production build |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
| `npm test` | Run the Vitest suite in watch or configured mode |
| `npm test -- --run` | Run the test suite once |

## Quality checks

```bash
npm run lint
npm test -- --run
npm run build
```
