import { useCallback, useEffect, useState } from "react";
import { normalizeIsbn } from "../../lib/isbn";
import type { BookData } from "../Types/book";

const STORAGE_KEY = "bookfinds-bookmarks";
const CHANGE_EVENT = "bookfinds-bookmarks-change";

export function getBookmarkKey(
  book: Pick<BookData, "id" | "isbn" | "source">,
): string {
  const normalizedIsbn = normalizeIsbn(book.isbn);
  return normalizedIsbn || `${book.source}:${book.id}`;
}

function readBookmarks(): BookData[] {
  const savedBookmarks = window.localStorage.getItem(STORAGE_KEY);
  if (!savedBookmarks) return [];

  const parsed: unknown = JSON.parse(savedBookmarks);
  if (
    !Array.isArray(parsed) ||
    !parsed.every(
      (book): book is BookData =>
        typeof book === "object" &&
        book !== null &&
        "isbn" in book &&
        typeof book.isbn === "string",
    )
  ) {
    throw new Error("Saved bookmarks have an invalid format.");
  }

  return parsed.map((book) => ({
    ...book,
    isbn: normalizeIsbn(book.isbn),
    source:
      book.source === "FullyBooked-Data" ? "FullyBooked-Data" : "NBS-DB",
    stored_image_url:
      typeof book.stored_image_url === "string" ? book.stored_image_url : "",
    href: typeof book.href === "string" ? book.href : "",
    title: typeof book.title === "string" ? book.title : "",
    author: typeof book.author === "string" ? book.author : "",
    price:
      typeof book.price === "number" || typeof book.price === "string"
        ? book.price
        : null,
    stock: typeof book.stock === "boolean" ? book.stock : false,
    description:
      typeof book.description === "string" ? book.description : "",
  }));
}

export function useBookmarks() {
  const [bookmarkState, setBookmarkState] = useState<{
    bookmarks: BookData[];
    error: string | null;
  }>(() => {
    try {
      return { bookmarks: readBookmarks(), error: null };
    } catch (readError: unknown) {
      return {
        bookmarks: [],
        error:
          readError instanceof Error
            ? readError.message
            : "Unable to read saved bookmarks.",
      };
    }
  });

  const refreshBookmarks = useCallback(() => {
    try {
      setBookmarkState({ bookmarks: readBookmarks(), error: null });
    } catch (readError: unknown) {
      setBookmarkState((currentState) => ({
        ...currentState,
        error:
          readError instanceof Error
            ? readError.message
            : "Unable to read saved bookmarks.",
      }));
    }
  }, []);

  useEffect(() => {
    window.addEventListener(CHANGE_EVENT, refreshBookmarks);
    window.addEventListener("storage", refreshBookmarks);

    return () => {
      window.removeEventListener(CHANGE_EVENT, refreshBookmarks);
      window.removeEventListener("storage", refreshBookmarks);
    };
  }, [refreshBookmarks]);

  const saveBookmarks = useCallback((nextBookmarks: BookData[]) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextBookmarks));
      setBookmarkState({ bookmarks: nextBookmarks, error: null });
      window.dispatchEvent(new Event(CHANGE_EVENT));
    } catch (saveError: unknown) {
      setBookmarkState((currentState) => ({
        ...currentState,
        error:
          saveError instanceof Error
            ? saveError.message
            : "Unable to save bookmarks.",
      }));
    }
  }, []);

  const toggleBookmark = useCallback(
    (book: BookData) => {
      try {
        const currentBookmarks = readBookmarks();
        const key = getBookmarkKey(book);
        const isSaved = currentBookmarks.some(
          (savedBook) => getBookmarkKey(savedBook) === key,
        );
        saveBookmarks(
          isSaved
            ? currentBookmarks.filter(
                (savedBook) => getBookmarkKey(savedBook) !== key,
              )
            : [...currentBookmarks, { ...book, isbn: normalizeIsbn(book.isbn) }],
        );
      } catch (readError: unknown) {
        setBookmarkState((currentState) => ({
          ...currentState,
          error:
            readError instanceof Error
              ? readError.message
              : "Unable to update saved bookmarks.",
        }));
      }
    },
    [saveBookmarks],
  );

  const removeBookmark = useCallback(
    (book: BookData) => {
      try {
        const currentBookmarks = readBookmarks();
        const key = getBookmarkKey(book);
        saveBookmarks(
          currentBookmarks.filter(
            (savedBook) => getBookmarkKey(savedBook) !== key,
          ),
        );
      } catch (readError: unknown) {
        setBookmarkState((currentState) => ({
          ...currentState,
          error:
            readError instanceof Error
              ? readError.message
              : "Unable to remove saved bookmark.",
        }));
      }
    },
    [saveBookmarks],
  );

  return {
    bookmarks: bookmarkState.bookmarks,
    error: bookmarkState.error,
    isBookmarked: (book: BookData) => {
      const key = getBookmarkKey(book);
      return bookmarkState.bookmarks.some(
        (savedBook) => getBookmarkKey(savedBook) === key,
      );
    },
    toggleBookmark,
    removeBookmark,
  };
}
