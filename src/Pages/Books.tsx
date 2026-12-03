import { useEffect, useState } from "react";
import type { BookData } from "../Features/Types/book";
import { fetchBookCatalogPage } from "../lib/books";
import Loading from "../Features/Components/Loading";
import ErrorPage from "../Features/Components/Error";
import CardLayout from "../Features/Components/CardLayout";

function Books() {
  const [bookData, setBookData] = useState<BookData[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    window.matchMedia("(max-width: 767px)").matches,
  );
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = isMobile ? 9 : 24;

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 767px)");
    const handleViewportChange = (event: MediaQueryListEvent) => {
      setIsMobile(event.matches);
      setCurrentPage(1);
    };

    mediaQuery.addEventListener("change", handleViewportChange);
    return () => mediaQuery.removeEventListener("change", handleViewportChange);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const fetchBooks = async () => {
      try {
        setLoading(true);
        setError(null);
        const page = await fetchBookCatalogPage(
          currentPage,
          pageSize,
          controller.signal,
        );
        if (!controller.signal.aborted) {
          setBookData(page.books);
          setHasMore(page.hasMore);
        }
      } catch (fetchError: unknown) {
        if (!controller.signal.aborted) {
          setError(
            fetchError instanceof Error
              ? fetchError.message
              : "Unable to load books.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void fetchBooks();
    return () => controller.abort();
  }, [currentPage, pageSize]);

  if (loading)
    return <Loading fullScreen={false} message="Loading books..." />;
  if (error)
    return (
      <ErrorPage
        fullScreen={false}
        title="Couldn't load books"
        message={error}
      />
    );
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50 to-slate-200 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="mx-auto max-w-7xl px-6 py-10">
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {bookData.map((book) => (
            <CardLayout key={`${book.source}:${book.id}:${book.isbn}`} book={book} />
          ))}
        </ul>
        {(currentPage > 1 || hasMore) && (
          <nav
            className="mt-8 flex items-center justify-center gap-4"
            aria-label="Books pagination"
          >
            <button
              type="button"
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              onClick={() => setCurrentPage((page) => page - 1)}
              disabled={currentPage === 1 || loading}
            >
              Previous
            </button>
            <span className="text-sm text-slate-600 dark:text-slate-400" aria-live="polite">
              Page {currentPage}
            </span>
            <button
              type="button"
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              onClick={() => setCurrentPage((page) => page + 1)}
              disabled={!hasMore || loading}
            >
              Next
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}

export default Books;
