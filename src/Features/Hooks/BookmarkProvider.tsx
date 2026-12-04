import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { fetchBooksByIsbn, fetchBooksByTitle } from "../../lib/books";
import { normalizeIsbn } from "../../lib/isbn";
import { supabase } from "../../lib/supabaseClient";
import { useAuth } from "../Auth/Auth-Context";
import type { BookData } from "../Types/book";
import { BookmarkContext } from "./useBookmarks";

function getBookmarkKey(book: Pick<BookData, "isbn" | "title">): string {
  const isbn = normalizeIsbn(book.isbn);
  if (isbn) return `isbn:${isbn}`;

  const title = book.title.trim().toLowerCase();
  return title ? `title:${title}` : "";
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
          .select("isbn, title, created_at")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .abortSignal(controller.signal);

        if (controller.signal.aborted) return;
        if (queryError) throw new Error(queryError.message);

        const savedRows = data ?? [];
        const savedIsbns = [
          ...new Set(
            savedRows
              .map(({ isbn }) => normalizeIsbn(isbn ?? ""))
              .filter(Boolean),
          ),
        ];
        const savedTitles = [
          ...new Set(
            savedRows
              .filter(({ isbn }) => !normalizeIsbn(isbn ?? ""))
              .map(({ title }) => title?.trim() ?? "")
              .filter(Boolean),
          ),
        ];
        const [isbnBooks, titleBooks] = await Promise.all([
          fetchBooksByIsbn(savedIsbns, controller.signal),
          fetchBooksByTitle(savedTitles, controller.signal),
        ]);
        if (controller.signal.aborted) return;

        const booksByIsbn = new Map(
          isbnBooks.map((book) => [normalizeIsbn(book.isbn), book]),
        );
        const booksByTitle = new Map(
          titleBooks.map((book) => [book.title.trim().toLowerCase(), book]),
        );
        setBookmarks(
          savedRows.flatMap(({ isbn, title }) => {
            const normalizedIsbn = normalizeIsbn(isbn ?? "");
            const book = normalizedIsbn
              ? booksByIsbn.get(normalizedIsbn)
              : booksByTitle.get(title?.trim().toLowerCase() ?? "");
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
      const key = getBookmarkKey(book);
      if (!key) throw new Error("This book does not have a title or valid ISBN.");

      let request = supabase.from("bookmarks").delete().eq("user_id", userId);
      if (key.startsWith("isbn:")) {
        request = request.eq("isbn", key.slice("isbn:".length));
      } else {
        request = request
          .is("isbn", null)
          .eq("title", book.title.trim());
      }
      const { error: deleteError } = await request;
      if (deleteError) throw new Error(deleteError.message);

      setBookmarks((currentBookmarks) =>
        currentBookmarks.filter(
          (savedBook) => getBookmarkKey(savedBook) !== key,
        ),
      );
    },
    [userId],
  );

  const toggleBookmark = useCallback(
    async (book: BookData) => {
      if (!userId) throw new Error("Log in to manage your bookmarks.");
      const key = getBookmarkKey(book);
      if (!key) throw new Error("This book does not have a title or valid ISBN.");

      if (bookmarks.some((savedBook) => getBookmarkKey(savedBook) === key)) {
        await removeBookmark(book);
        return;
      }

      const { error: insertError } = await supabase
        .from("bookmarks")
        .insert({
          user_id: userId,
          isbn: normalizeIsbn(book.isbn) || null,
          title: book.title.trim(),
        });
      if (insertError) throw new Error(insertError.message);

      setBookmarks((currentBookmarks) =>
        currentBookmarks.some((savedBook) => getBookmarkKey(savedBook) === key)
          ? currentBookmarks
          : [{ ...book, isbn: normalizeIsbn(book.isbn) }, ...currentBookmarks],
      );
    },
    [bookmarks, removeBookmark, userId],
  );

  const contextValue = useMemo(
    () => ({
      bookmarks,
      loading,
      error,
      isBookmarked: (book: BookData) => {
        const key = getBookmarkKey(book);
        return Boolean(
          key &&
            bookmarks.some((savedBook) => getBookmarkKey(savedBook) === key),
        );
      },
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
