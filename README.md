# BookFinds

BookFinds is a book discovery app for browsing book listings and viewing details such as author, description, price, ISBN, and availability. The current app also includes account sign-up and login, a protected profile page, and a light/dark theme toggle.

## Live demo

[Try BookFinds](https://book-finds-ts-mu.vercel.app)

## Features

- Browse and paginate book listings
- Search books by title, author, or ISBN, with fuzzy matching for small typos
- View book details, prices, and stock status
- Compare prices between NBS and Fully Booked listings
- Save books to your account and revisit them on the protected Bookmarks page
- Read about BookFinds on the About page
- Create an account and log in with Supabase Auth
- Visit a profile page while signed in
- Switch between light and dark themes
- Show accessible loading indicators while books load or the authentication session is checked

## Tech stack

- React 19 and TypeScript
- Vite
- React Router
- Supabase for book data and authentication
- Tailwind CSS

## Getting started

### Requirements

- Node.js and npm
- A Supabase project configured with the book data table

### Install and configure

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and replace the placeholders with your Supabase project URL and publishable/anon key:

   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-publishable-or-anon-key
   ```

   These values are required when the app starts. Do not put a Supabase service-role key in a `VITE_` variable.

3. Start the development server:

   ```bash
   npm run dev
   ```

The Books page, search, and ISBN details read from the `BookData` table in your configured Supabase project. Keep one row per retailer listing and use `source` values `National Book Store` and `Fully Booked`; the app also normalizes equivalent values such as `nationalbookstore`, `nbs`, `nbs-db`, and `fullybooked`. Rows sharing an ISBN are grouped into one catalog entry, and their prices and listing links are compared. The app reads active rows (`is_active = true`) and maps `out_of_stock` to the displayed availability. The table must include `id`, `source`, `href`, `isbn`, `title`, `author`, `description`, `currency`, `price`, `previous_price`, `out_of_stock`, `is_active`, `image_url`, `stored_image_url`, `price_changed_at`, `last_seen_at`, `inserted_at`, and `updated_at`. These rows are the app's catalog source; the app does not fetch retailer sites or include a data-import/synchronization job. Configure Supabase read access for `BookData`.

The freshness of prices depends on the process that updates those Supabase tables; this repository does not guarantee a refresh schedule. On the ISBN comparison page, a valid `updated_at` value on a store row is shown as its last-updated date. Treat this as the row's data timestamp, not independent confirmation that a retailer still honors the listed price. Keep that field current in your import process and provide it on both tables if you want dates to appear.

Search state is kept in the URL query parameters (`q`, `by`, and `page`) so searches can be shared and restored after a refresh. Search first looks for direct matches and then tries fuzzy matching when none are found, helping recover results from small typos. ISBN detail pages are available at `/books/:isbnNumber`; they look up active rows for that ISBN in `BookData` and compare the available retailer prices.

Run [`supabase/bookmarks.sql`](./supabase/bookmarks.sql) in the Supabase SQL Editor to create the `bookmarks` table and its row-level security policies. Authenticated users can read, add, and remove only their own rows; a unique constraint on `(user_id, isbn)` prevents duplicate bookmarks.

## Routes

| Path           | Page                              | Access                  |
| -------------- | --------------------------------- | ----------------------- |
| `/`            | Home                              | Public                  |
| `/books`       | Book listings                     | Public                  |
| `/bookmark`    | Saved books                       | Requires authentication |
| `/about`       | About BookFinds                   | Public                  |
| `/signUp`      | Sign up                           | Public                  |
| `/login`       | Log in                            | Public                  |
| `/profile`     | Profile                           | Requires authentication |
| `/books/:isbnNumber` | Book details and price comparison | Public                  |

## Available scripts

| Command           | Description                              |
| ----------------- | ---------------------------------------- |
| `npm run dev`     | Start the Vite development server        |
| `npm run build`   | Type-check and create a production build |
| `npm run preview` | Preview the production build locally     |
| `npm run lint`    | Run ESLint                               |
| `npm test`        | Run unit and component tests with Vitest |

Run tests once in CI or before submitting changes with `npm test -- --run`.
