import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchBookCatalogPage } from "../lib/books";

const { mockFrom, mockRange } = vi.hoisted(() => ({
  mockFrom: vi.fn(),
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
  }));
}

describe("fetchBookCatalogPage", () => {
  beforeEach(() => {
    mockRange.mockReset();
    mockFrom.mockImplementation(() => {
      let start = 0;
      let end = 0;
      const rows = createBooks(30);
      const request: {
        select: () => typeof request;
        order: () => typeof request;
        range: (from: number, to: number) => typeof request;
        abortSignal: () => Promise<{ data: typeof rows; error: null }>;
      } = {
        select: () => request,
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
    const result = await fetchBookCatalogPage(1, 24, new AbortController().signal);

    expect(result.books).toHaveLength(24);
    expect(result.hasMore).toBe(true);
    expect(mockRange.mock.calls).toEqual([
      [0, 24],
      [0, 24],
    ]);
  });

  it("returns the remaining results and disables next at the end", async () => {
    const result = await fetchBookCatalogPage(2, 24, new AbortController().signal);

    expect(result.books).toHaveLength(6);
    expect(result.books[0].title).toBe("Book 024");
    expect(result.hasMore).toBe(false);
    expect(mockRange.mock.calls).toEqual([
      [0, 48],
      [0, 48],
    ]);
  });
});
