# BookFinds

BookFinds is a book discovery app for browsing book listings and viewing details such as author, description, price, ISBN, and availability. The current app also includes account sign-up and login, a protected profile page, and a light/dark theme toggle.

## Features

- Browse and paginate book listings
- View book details, prices, and stock status
- Create an account and log in with Supabase Auth
- Visit a profile page while signed in
- Switch between light and dark themes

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

The Books page reads records from the `NBS-DB` table in Supabase. Each record is expected to include the fields used by the app: `id`, `title`, `stored_image_url`, `href`, `author`, `price`, `isbn`, `stock`, and `description`. Configure the table's access policies in Supabase so the app can read its listings.

## Routes

| Path | Page | Access |
| --- | --- | --- |
| `/` | Home | Public |
| `/books` | Book listings | Public |
| `/signUp` | Sign up | Public |
| `/login` | Log in | Public |
| `/profile` | Profile | Requires authentication |

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check and create a production build |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
