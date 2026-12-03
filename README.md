# BookFinds

BookFinds is a book discovery app for browsing book listings and viewing details such as author, description, price, ISBN, and availability. The current app also includes account sign-up and login, a protected profile page, and a light/dark theme toggle.

## Features

- Browse and paginate book listings
- Search books by title, author, or ISBN, with fuzzy matching for small typos
- View book details, prices, and stock status
- Compare prices between NBS and Fully Booked listings
- Bookmark books and revisit them on the Bookmarks page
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

2. Create a `.env.local` file in the project root and add your Supabase project URL and publishable/anon key:

   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-publishable-or-anon-key
   ```

   These values are required when the app starts. Do not put a Supabase service-role key in a `VITE_` variable.

3. Start the development server:

   ```bash
   npm run dev
   ```

The Books page and search combine listings from `NBS-DB` and `FullyBooked-Data`, merging records with the same ISBN into one card. Both tables should expose `isbn`, `title`, `author`, `price`, `href`, `image_url`, `stored_image_url`, `out_of_stock`, and `description`; `NBS-DB` also has `id`, `inserted_at`, and `updated_at`. Set read access policies for both tables in Supabase. Prices and details in the modal are fetched per store for the selected ISBN.

Search state is kept in the URL query parameters (`q`, `by`, and `page`) so searches can be shared and restored after a refresh. Search first looks for direct matches and then tries fuzzy matching when none are found, helping recover results from small typos. ISBN detail pages are available at `/:isbnNumber`; they look up exact ISBN matches in both `NBS-DB` and `FullyBooked-Data` and compare the available prices. `FullyBooked-Data` must have an `isbn` column and a `price` column; `title`, `author`, `href`, and image/description fields are displayed when present.

## Routes

| Path           | Page                              | Access                  |
| -------------- | --------------------------------- | ----------------------- |
| `/`            | Home                              | Public                  |
| `/books`       | Book listings                     | Public                  |
| `/bookmark`    | Saved books                       | Public                  |
| `/about`       | About BookFinds                   | Public                  |
| `/signUp`      | Sign up                           | Public                  |
| `/login`       | Log in                            | Public                  |
| `/profile`     | Profile                           | Requires authentication |
| `/:isbnNumber` | Book details and price comparison | Public                  |

## Available scripts

| Command           | Description                              |
| ----------------- | ---------------------------------------- |
| `npm run dev`     | Start the Vite development server        |
| `npm run build`   | Type-check and create a production build |
| `npm run preview` | Preview the production build locally     |
| `npm run lint`    | Run ESLint                               |
| `npm test`        | Run unit and component tests with Vitest |

Run tests once in CI or before submitting changes with `npm test -- --run`.
