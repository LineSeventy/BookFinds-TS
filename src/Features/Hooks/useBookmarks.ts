import { createContext, useContext } from "react";
import type { BookData } from "../Types/book";

export type BookmarkContextValue = {
  bookmarks: BookData[];
  loading: boolean;
  error: string | null;
  isBookmarked: (book: BookData) => boolean;
  toggleBookmark: (book: BookData) => Promise<void>;
  removeBookmark: (book: BookData) => Promise<void>;
};

export const BookmarkContext = createContext<
  BookmarkContextValue | undefined
>(undefined);

export function useBookmarks(): BookmarkContextValue {
  const context = useContext(BookmarkContext);
  if (!context) {
    throw new Error("useBookmarks must be inside <BookmarkProvider>");
  }
  return context;
}
