import { useEffect, useState } from "react";
import type { BookData } from "../Features/Types/book";
import { supabase } from "../lib/supabaseClient";
import Loading from "../Features/Components/Loading";
import ErrorPage from "../Features/Components/Error";
import CardLayout from "../Features/Components/CardLayout";

function Books() {
  const [bookData, setBookData] = useState<BookData[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(() =>
    window.matchMedia("(max-width: 767px)").matches,
  );
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = isMobile ? 9 : 24;
  const pageCount = Math.ceil(bookData.length / pageSize);
  const visibleBooks = bookData.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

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
    const fetchBooks = async () => {
      try {
        setLoading(true);

        const { data, error } = await supabase.from("NBS-DB").select("*");

        if (error) {
          throw error;
        }
        if (data) {
          setBookData(data as BookData[]);
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchBooks();
  }, []);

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
          {visibleBooks.map((book) => (
            <CardLayout key={book.id} book={book} />
          ))}
        </ul>
        {pageCount > 1 && (
          <nav
            className="mt-8 flex items-center justify-center gap-4"
            aria-label="Books pagination"
          >
            <button
              type="button"
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              onClick={() => setCurrentPage((page) => page - 1)}
              disabled={currentPage === 1}
            >
              Previous
            </button>
            <span className="text-sm text-slate-600 dark:text-slate-400" aria-live="polite">
              Page {currentPage} of {pageCount}
            </span>
            <button
              type="button"
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              onClick={() => setCurrentPage((page) => page + 1)}
              disabled={currentPage === pageCount}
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
