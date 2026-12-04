// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BookmarkProvider } from "../Features/Hooks/BookmarkProvider";
import { useBookmarks } from "../Features/Hooks/useBookmarks";
import { BOOK_SOURCES, type BookData } from "../Features/Types/book";

const {
  mockFrom,
  mockFetchBooksByIsbn,
  mockFetchBooksByTitle,
  mockSavedRows,
  mockInsert,
  mockEq,
  mockIs,
} = vi.hoisted(() => ({
  mockFrom: vi.fn(),
  mockFetchBooksByIsbn: vi.fn(),
  mockFetchBooksByTitle: vi.fn(),
  mockSavedRows: { value: [] as { isbn: string | null; title: string | null }[] },
  mockInsert: vi.fn(),
  mockEq: vi.fn(),
  mockIs: vi.fn(),
}));

vi.mock("../lib/books", () => ({
  fetchBooksByIsbn: mockFetchBooksByIsbn,
  fetchBooksByTitle: mockFetchBooksByTitle,
}));
vi.mock("../lib/supabaseClient", () => ({
  supabase: { from: mockFrom },
}));
vi.mock("../Features/Auth/Auth-Context", () => ({
  useAuth: () => ({ session: { user: { id: "user-1" } }, loading: false }),
}));

const book: BookData = {
  id: 1,
  title: "Book Without ISBN",
  stored_image_url: "",
  href: "",
  author: "",
  price: null,
  isbn: "",
  stock: true,
  description: "",
  source: BOOK_SOURCES.nationalBookStore,
};

function BookmarkState() {
  const { bookmarks, isBookmarked, loading, toggleBookmark } = useBookmarks();

  return (
    <>
      <output>{loading ? "loading" : "ready"}</output>
      <output>{bookmarks.length}</output>
      <output>{isBookmarked(book) ? "saved" : "not-saved"}</output>
      <button onClick={() => void toggleBookmark(book)}>Toggle bookmark</button>
    </>
  );
}

describe("BookmarkProvider", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    mockSavedRows.value = [];
    mockFetchBooksByIsbn.mockReset().mockResolvedValue([]);
    mockFetchBooksByTitle.mockReset().mockResolvedValue([]);
    mockInsert.mockReset();
    mockEq.mockReset();
    mockIs.mockReset();
    mockFrom.mockImplementation(() => {
      const request = {
        select: () => request,
        eq: (column: string, value: unknown) => {
          mockEq(column, value);
          return request;
        },
        order: () => request,
        abortSignal: async () => ({ data: mockSavedRows.value, error: null }),
        insert: (value: unknown) => {
          mockInsert(value);
          return Promise.resolve({ error: null });
        },
        delete: () => request,
        is: (column: string, value: unknown) => {
          mockIs(column, value);
          return request;
        },
      };
      return request;
    });
  });

  it("loads saved books by title when their ISBN is null", async () => {
    mockSavedRows.value = [{ isbn: null, title: book.title }];
    mockFetchBooksByTitle.mockResolvedValue([book]);

    render(
      <BookmarkProvider>
        <BookmarkState />
      </BookmarkProvider>,
    );

    await waitFor(() => expect(screen.getByText("saved")).toBeInTheDocument());
    expect(mockFetchBooksByTitle).toHaveBeenCalledWith(
      [book.title],
      expect.any(AbortSignal),
    );
    expect(screen.getByText("1")).toBeInTheDocument();
  });

  it("saves and removes a bookmark using its title when the ISBN is absent", async () => {
    render(
      <BookmarkProvider>
        <BookmarkState />
      </BookmarkProvider>,
    );

    await waitFor(() => expect(screen.getByText("ready")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Toggle bookmark" }));

    await waitFor(() => expect(mockInsert).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByText("saved")).toBeInTheDocument());
    expect(mockInsert).toHaveBeenCalledWith({
      user_id: "user-1",
      isbn: null,
      title: book.title,
    });

    fireEvent.click(screen.getByRole("button", { name: "Toggle bookmark" }));

    await waitFor(() =>
      expect(screen.getByText("not-saved")).toBeInTheDocument(),
    );
    expect(mockIs).toHaveBeenCalledWith("isbn", null);
    expect(mockEq).toHaveBeenCalledWith("title", book.title);
  });
});
