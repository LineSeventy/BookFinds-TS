import { beforeEach, describe, expect, it, vi } from "vitest";
import { BOOK_SOURCES } from "../Features/Types/book";
import { fetchBookCatalogPage } from "../lib/books";

const { mockFrom, mockEq, mockRange } = vi.hoisted(() => ({
  mockFrom: vi.fn(),
  mockEq: vi.fn(),
  mockRange: vi.fn(),
}));

vi.mock("../lib/supabaseClient", () => ({
  supabase: { from: mockFrom },
}));

function createBooks(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    isbn: `9780000000${String(index).padStart(3, "0")}`,
    title: `Book ${String(index).padStart(3, "0")}`,
    price: index + 10,
    source: BOOK_SOURCES.nationalBookStore,
    out_of_stock: false,
  }));
}

describe("fetchBookCatalogPage", () => {
  beforeEach(() => {
    mockFrom.mockClear();
    mockRange.mockReset();
    mockEq.mockReset();
    mockFrom.mockImplementation(() => {
      let start = 0;
      let end = 0;
      const rows = createBooks(30);
      const request: {
        select: () => typeof request;
        eq: (column: string, value: unknown) => typeof request;
        order: () => typeof request;
        range: (from: number, to: number) => typeof request;
        abortSignal: () => Promise<{ data: typeof rows; error: null }>;
      } = {
        select: () => request,
        eq: (column, value) => {
          mockEq(column, value);
          return request;
        },
        order: () => request,
        range: (from, to) => {
          start = from;
          end = to;
          mockRange(from, to);
          return request;
        },
        abortSignal: async () => ({
          data: rows.slice(start, end + 1),
          error: null,
        }),
      };

      return request;
    });
  });

  it("requests only the needed server-side range for the page", async () => {
    const result = await fetchBookCatalogPage(
      1,
      24,
      new AbortController().signal,
    );

    expect(result.books).toHaveLength(24);
    expect(result.hasMore).toBe(true);
    expect(mockRange.mock.calls).toEqual([[0, 24]]);
  });

  it("returns the remaining results and disables next at the end", async () => {
    const result = await fetchBookCatalogPage(
      2,
      24,
      new AbortController().signal,
    );

    expect(result.books).toHaveLength(6);
    expect(result.books[0].title).toBe("Book 024");
    expect(result.hasMore).toBe(false);
    expect(mockRange.mock.calls).toEqual([[0, 48]]);
  });

  it("reads only active rows from the unified BookData table", async () => {
    await fetchBookCatalogPage(1, 24, new AbortController().signal);

    expect(mockFrom).toHaveBeenCalledWith("BookData");
    expect(mockEq).toHaveBeenCalledWith("is_active", true);
  });

  it("merges retailer rows with the same ISBN into one catalog entry", async () => {
    mockFrom.mockImplementation(() => {
      const rows = [
        {
          ...createBooks(1)[0],
          id: 2,
          source: BOOK_SOURCES.fullyBooked,
          price: 150,
        },
        {
          ...createBooks(1)[0],
          id: 1,
          source: BOOK_SOURCES.nationalBookStore,
          price: 100,
        },
      ];
      const request = {
        select: () => request,
        eq: () => request,
        order: () => request,
        range: () => request,
        abortSignal: async () => ({ data: rows, error: null }),
      };

      return request;
    });

    const result = await fetchBookCatalogPage(
      1,
      24,
      new AbortController().signal,
    );

    expect(result.books).toHaveLength(1);
    expect(result.books[0].source).toBe(BOOK_SOURCES.nationalBookStore);
    expect(result.books[0].price).toBe(100);
  });

  it("normalizes the lowercase fullybooked source from BookData", async () => {
    mockFrom.mockImplementation(() => {
      const rows = [
        {
          ...createBooks(1)[0],
          id: 1,
          source: "fullybooked",
        },
      ];
      const request = {
        select: () => request,
        eq: () => request,
        order: () => request,
        range: () => request,
        abortSignal: async () => ({ data: rows, error: null }),
      };

      return request;
    });

    const result = await fetchBookCatalogPage(
      1,
      24,
      new AbortController().signal,
    );

    expect(result.books).toHaveLength(1);
    expect(result.books[0].source).toBe(BOOK_SOURCES.fullyBooked);
  });

  it("normalizes the lowercase nbs source from BookData", async () => {
    mockFrom.mockImplementation(() => {
      const rows = [
        {
          ...createBooks(1)[0],
          id: 1,
          source: "nbs",
        },
      ];
      const request = {
        select: () => request,
        eq: () => request,
        order: () => request,
        range: () => request,
        abortSignal: async () => ({ data: rows, error: null }),
      };

      return request;
    });

    const result = await fetchBookCatalogPage(
      1,
      24,
      new AbortController().signal,
    );

    expect(result.books).toHaveLength(1);
    expect(result.books[0].source).toBe(BOOK_SOURCES.nationalBookStore);
  });
});
