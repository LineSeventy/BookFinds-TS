import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { useBookSearch } from "../Hooks/useSearch";

type SearchModalProps = {
  onClose: () => void;
};

function SearchModal({ onClose }: SearchModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const {
    query,
    setQuery,
    search,
    column,
    setColumn,
    page,
    setPage,
    totalPages,
    totalCount,
    items,
    loading,
    error,
  } = useBookSearch();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const hasQuery = query.trim().length > 0;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="book-search-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          event.currentTarget.close();
        }
      }}
      className="m-auto max-h-[90vh] w-[min(44rem,calc(100%-1rem))] overflow-hidden rounded-2xl bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/50 backdrop:backdrop-blur-sm dark:bg-slate-900 dark:text-slate-100"
    >
      <div className="flex max-h-[90vh] flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-4 py-4 sm:px-6 dark:border-slate-800">
          <div>
            <h2 id="book-search-title" className="text-xl font-semibold">
              Search books
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Find a book by title, author, or ISBN. Small typos are okay.
            </p>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close book search"
            className="rounded-lg px-3 py-1 text-2xl leading-none text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            &times;
          </button>
        </div>

        <form
          className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:px-6 dark:border-slate-800"
          onSubmit={(event) => {
            event.preventDefault();
            search();
          }}
        >
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row">
            <label className="sr-only" htmlFor="book-search-field">
              Search by
            </label>
            <select
              id="book-search-field"
              value={column}
              onChange={(event) =>
                setColumn(event.target.value as typeof column)
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 sm:w-36 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="title">Title</option>
              <option value="author">Author</option>
              <option value="isbn">ISBN</option>
            </select>
            <label className="sr-only" htmlFor="book-search-query">
              Search books
            </label>
            <input
              id="book-search-query"
              type="search"
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Search by ${column}...`}
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="size-4"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
            Search
          </button>
        </form>

        <div
          className="min-h-36 flex-1 overflow-y-auto p-4 sm:px-6"
          aria-live="polite"
          aria-busy={loading}
        >
          {loading && (
            <p className="py-8 text-center text-sm text-slate-600 dark:text-slate-400">
              Searching books...
            </p>
          )}
          {!loading && error && (
            <p role="alert" className="py-8 text-center text-sm text-red-700 dark:text-red-300">
              Search failed: {error}
            </p>
          )}
          {!loading && !error && !hasQuery && (
            <p className="py-8 text-center text-sm text-slate-600 dark:text-slate-400">
              Enter a title, author, or ISBN to get started.
            </p>
          )}
          {!loading && !error && hasQuery && items.length === 0 && (
            <p className="py-8 text-center text-sm text-slate-600 dark:text-slate-400">
              No books found. Try another search.
            </p>
          )}
          {!loading && !error && items.length > 0 && (
            <>
              <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">
                {totalCount} {totalCount === 1 ? "book" : "books"} found
              </p>
              <ul className="grid gap-3">
                {items.map((book) => (
                  <li key={book.id}>
                    <Link
                      to={`/books/${encodeURIComponent(book.isbn)}`}
                      onClick={onClose}
                      className="flex min-w-0 gap-4 rounded-xl border border-slate-200 p-3 transition hover:border-blue-500 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:border-slate-800 dark:hover:bg-slate-800/60"
                    >
                    {book.stored_image_url ? (
                      <img
                        src={book.stored_image_url}
                        alt={`Cover of ${book.title}`}
                        className="h-24 w-16 shrink-0 rounded-md object-cover"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="flex h-24 w-16 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                      >
                        No cover
                      </div>
                    )}
                    <div className="min-w-0 self-center">
                      <h3 className="break-words font-semibold text-slate-900 dark:text-slate-100">
                        {book.title}
                      </h3>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                        by {book.author}
                      </p>
                      <p className="mt-1 break-all text-xs text-slate-500 dark:text-slate-400">
                        ISBN: {book.isbn}
                      </p>
                    </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {totalPages > 1 && (
          <nav
            className="flex items-center justify-center gap-4 border-t border-slate-200 px-4 py-3 dark:border-slate-800"
            aria-label="Search results pagination"
          >
            <button
              type="button"
              onClick={() => setPage((currentPage) => currentPage - 1)}
              disabled={page === 1 || loading}
              className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Previous
            </button>
            <span className="text-sm text-slate-600 dark:text-slate-400">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((currentPage) => currentPage + 1)}
              disabled={page === totalPages || loading}
              className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Next
            </button>
          </nav>
        )}
      </div>
    </dialog>
  );
}

export default SearchModal;