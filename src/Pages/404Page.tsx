import { Link } from "react-router";

function NotFoundPage() {
  return (
    <div className="flex min-h-[65vh] items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 px-4 py-16 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950">
      <main className="w-full max-w-xl rounded-3xl border border-white/70 bg-white/80 p-8 text-center shadow-xl shadow-blue-950/10 backdrop-blur sm:p-12 dark:border-slate-700 dark:bg-slate-900/80 dark:shadow-black/20">
        <p className="text-sm font-bold uppercase tracking-[0.3em] text-blue-700 dark:text-blue-300">
          Page not found
        </p>
        <h1 className="mt-4 text-8xl font-black tracking-tight text-slate-900 sm:text-9xl dark:text-white">
          404
        </h1>
        <p className="mt-4 text-xl font-semibold text-slate-800 dark:text-slate-100">
          Looks like this page is out of print.
        </p>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-600 dark:text-slate-400">
          The page you’re looking for may have moved or doesn’t exist. Head back
          to BookFinds to discover your next read.
        </p>
        <Link
          to="/"
          className="mt-8 inline-flex items-center justify-center rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-700/20 transition hover:-translate-y-0.5 hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500"
        >
          Return to home
        </Link>
      </main>
    </div>
  );
}

export default NotFoundPage;
