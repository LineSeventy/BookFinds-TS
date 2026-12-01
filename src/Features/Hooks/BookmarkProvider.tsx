import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { fetchBooksByIsbn } from "../../lib/books";
import { normalizeIsbn } from "../../lib/isbn";
import { supabase } from "../../lib/supabaseClient";
import { useAuth } from "../Auth/Auth-Context";
import type { BookData } from "../Types/book";
import { BookmarkContext } from "./useBookmarks";

function getBookmarkIsbn(book: Pick<BookData, "isbn">): string {
  return normalizeIsbn(book.isbn);
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function BookmarkProvider({ children }: { children: ReactNode }) {
  const { session, loading: authLoading } = useAuth();
  const userId = session?.user.id;
  const [bookmarks, setBookmarks] = useState<BookData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadBookmarks() {
      if (authLoading) {
        setLoading(true);
        return;
      }

      if (!userId) {
        setBookmarks([]);
        setError(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const { data, error: queryError } = await supabase
          .from("bookmarks")
          .select("isbn, created_at")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .abortSignal(controller.signal);

        if (controller.signal.aborted) return;
        if (queryError) throw new Error(queryError.message);

        const savedIsbns = [
          ...new Set((data ?? []).map(({ isbn }) => normalizeIsbn(isbn))),
        ].filter(Boolean);
        const books = await fetchBooksByIsbn(savedIsbns, controller.signal);
        if (controller.signal.aborted) return;

        const booksByIsbn = new Map(
          books.map((book) => [getBookmarkIsbn(book), book]),
        );
        setBookmarks(
          savedIsbns.flatMap((isbn) => {
            const book = booksByIsbn.get(isbn);
            return book ? [book] : [];
          }),
        );
      } catch (loadError: unknown) {
        if (controller.signal.aborted) return;
        setBookmarks([]);
        setError(getErrorMessage(loadError, "Unable to load saved bookmarks."));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadBookmarks();
    return () => controller.abort();
  }, [authLoading, userId]);

  const removeBookmark = useCallback(
    async (book: BookData) => {
      if (!userId) throw new Error("Log in to manage your bookmarks.");
      const isbn = getBookmarkIsbn(book);
      if (!isbn) throw new Error("This book does not have a valid ISBN.");

      const { error: deleteError } = await supabase
        .from("bookmarks")
        .delete()
        .eq("user_id", userId)
        .eq("isbn", isbn);
      if (deleteError) throw new Error(deleteError.message);

      setBookmarks((currentBookmarks) =>
        currentBookmarks.filter(
          (savedBook) => getBookmarkIsbn(savedBook) !== isbn,
        ),
      );
    },
    [userId],
  );

  const toggleBookmark = useCallback(
    async (book: BookData) => {
      if (!userId) throw new Error("Log in to manage your bookmarks.");
      const isbn = getBookmarkIsbn(book);
      if (!isbn) throw new Error("This book does not have a valid ISBN.");

      if (bookmarks.some((savedBook) => getBookmarkIsbn(savedBook) === isbn)) {
        await removeBookmark(book);
        return;
      }

      const { error: insertError } = await supabase
        .from("bookmarks")
        .insert({ user_id: userId, isbn });
      if (insertError) throw new Error(insertError.message);

      setBookmarks((currentBookmarks) =>
        currentBookmarks.some(
          (savedBook) => getBookmarkIsbn(savedBook) === isbn,
        )
          ? currentBookmarks
          : [{ ...book, isbn }, ...currentBookmarks],
      );
    },
    [bookmarks, removeBookmark, userId],
  );

  const contextValue = useMemo(
    () => ({
      bookmarks,
      loading,
      error,
      isBookmarked: (book: BookData) =>
        bookmarks.some(
          (savedBook) =>
            getBookmarkIsbn(savedBook) === getBookmarkIsbn(book),
        ),
      toggleBookmark,
      removeBookmark,
    }),
    [bookmarks, error, loading, removeBookmark, toggleBookmark],
  );

  return (
    <BookmarkContext.Provider value={contextValue}>
      {children}
    </BookmarkContext.Provider>
  );
}
