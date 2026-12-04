import CardLayout from "../Features/Components/CardLayout";
import { useBookmarks } from "../Features/Hooks/useBookmarks";

function Bookmark() {
  const { bookmarks, error, loading } = useBookmarks();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50 to-slate-200 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">
          Bookmarks
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">
          Your saved books are synced to your account.
        </p>

        {loading && (
          <p className="mt-6 text-slate-600 dark:text-slate-400">
            Loading your bookmarks...
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
          >
            Could not load bookmarks: {error}
          </p>
        )}

        {!loading && !error && bookmarks.length === 0 && (
          <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              No bookmarks yet
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Save books with the Bookmark button and they will appear here.
            </p>
          </section>
        )}

        {!loading && bookmarks.length > 0 && (
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {bookmarks.map((book) => (
              <CardLayout
                key={`${book.source}:${book.isbn || book.title}`}
                book={book}
              />
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}

export default Bookmark;