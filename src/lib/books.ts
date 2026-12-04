import { supabase } from "./supabaseClient";
import { isbnSearchPattern, normalizeIsbn } from "./isbn";
import {
  BOOK_SOURCES,
  type BookData,
  type BookSource,
} from "../Features/Types/book";

export type BookSearchColumn = "title" | "author" | "isbn";

type StoreName = BookSource;

function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asPrice(value: unknown): BookData["price"] {
  if (typeof value === "number" || typeof value === "string") return value;
  return null;
}

function asStock(record: Record<string, unknown>): boolean {
  if (typeof record.out_of_stock === "boolean") return !record.out_of_stock;
  return false;
}

function asSource(value: unknown): StoreName {
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase().replace(/[\s_-]/g, "");

    if (
      normalized === "nationalbookstore" ||
      normalized === "nbs" ||
      normalized === "nbsdb"
    ) {
      return BOOK_SOURCES.nationalBookStore;
    }
    if (normalized === "fullybooked" || normalized === "fullybookeddata") {
      return BOOK_SOURCES.fullyBooked;
    }
  }

  throw new Error(`BookData contains an unsupported source: ${String(value)}`);
}

function normalizeRecord(
  record: Record<string, unknown>,
  index: number,
): BookData {
  const isbn = normalizeIsbn(asText(record.isbn));
  const source = asSource(record.source);
  const rawId = record.id;

  return {
    id:
      typeof rawId === "number" || typeof rawId === "string"
        ? rawId
        : `${source}:${isbn || index}`,
    title: asText(record.title),
    stored_image_url:
      asText(record.stored_image_url) || asText(record.image_url),
    href: asText(record.href),
    author: asText(record.author),
    price: asPrice(record.price),
    isbn,
    stock: asStock(record),
    description: asText(record.description),
    source,
  };
}

function normalizeSearchValue(value: string, column: BookSearchColumn): string {
  const normalized = value.normalize("NFD").replace(/\p{Diacritic}/gu, "");
  return column === "isbn"
    ? normalizeIsbn(normalized).toLowerCase()
    : normalized.toLowerCase().trim();
}

function substringEditDistance(query: string, value: string): number {
  const previousPreviousRow: number[] = [];
  let previousRow = Array.from({ length: value.length + 1 }, () => 0);

  for (let queryIndex = 1; queryIndex <= query.length; queryIndex += 1) {
    const currentRow = Array.from(
      { length: value.length + 1 },
      () => queryIndex,
    );

    for (let valueIndex = 1; valueIndex <= value.length; valueIndex += 1) {
      currentRow[valueIndex] = Math.min(
        previousRow[valueIndex] + 1,
        currentRow[valueIndex - 1] + 1,
        previousRow[valueIndex - 1] +
          (query[queryIndex - 1] === value[valueIndex - 1] ? 0 : 1),
      );

      if (
        queryIndex > 1 &&
        valueIndex > 1 &&
        query[queryIndex - 1] === value[valueIndex - 2] &&
        query[queryIndex - 2] === value[valueIndex - 1]
      ) {
        currentRow[valueIndex] = Math.min(
          currentRow[valueIndex],
          (previousPreviousRow[valueIndex - 2] ?? 0) + 1,
        );
      }
    }

    previousPreviousRow.splice(0, previousPreviousRow.length, ...previousRow);
    previousRow = currentRow;
  }

  return Math.min(...previousRow);
}

function fuzzyPatterns(query: string): string[] {
  return [...new Set(
    Array.from({ length: query.length }, (_, index) =>
      `${query.slice(0, index)}%${query.slice(index + 1)}`,
    ),
  )];
}

function mergeBooks(books: BookData[]): BookData[] {
  const merged = new Map<string, BookData>();

  const sourcePriority = (source: StoreName) =>
    source === BOOK_SOURCES.nationalBookStore ? 0 : 1;
  const prioritizedBooks = [...books].sort(
    (a, b) => sourcePriority(a.source) - sourcePriority(b.source),
  );

  for (const book of prioritizedBooks) {
    const key = normalizeIsbn(book.isbn) || `${book.source}:${book.id}`;
    const existing = merged.get(key);
    if (!existing) {
      merged.set(key, book);
      continue;
    }

    merged.set(key, {
      ...book,
      ...existing,
      title: existing.title || book.title,
      stored_image_url: existing.stored_image_url || book.stored_image_url,
      href: existing.href || book.href,
      author: existing.author || book.author,
      price: existing.price ?? book.price,
      isbn: existing.isbn || book.isbn,
      description: existing.description || book.description,
      stock:
        existing.source === BOOK_SOURCES.nationalBookStore
          ? existing.stock
          : book.stock,
    });
  }

  return [...merged.values()].sort((a, b) => a.title.localeCompare(b.title));
}

async function fetchBookData(
  column: BookSearchColumn | null,
  query: string,
  signal: AbortSignal,
  fuzzy = false,
  maxRecords?: number,
): Promise<BookData[]> {
  if (column === "isbn" && !normalizeIsbn(query)) return [];
  if (
    maxRecords !== undefined &&
    (!Number.isInteger(maxRecords) || maxRecords < 1)
  ) {
    throw new RangeError("maxRecords must be a positive integer.");
  }

  const records: BookData[] = [];

  for (let offset = 0; ; ) {
    const batchSize = Math.min(1000, (maxRecords ?? 1000) - offset);
    let request = supabase
      .from("BookData")
      .select("*")
      .eq("is_active", true)
      .order("title", { ascending: true })
      .range(offset, offset + batchSize - 1)
      .abortSignal(signal);

    if (column && query) {
      if (fuzzy) {
        const filters = fuzzyPatterns(query)
          .map((pattern) => {
            const escapedPattern = pattern
              .replace(/[\\%_]/g, (character) => `\\${character}`)
              .replace(/\\/g, "\\\\")
              .replace(/"/g, '\\"');
            return `${column}.ilike."%${escapedPattern}%"`;
          })
          .join(",");
        request = request.or(filters);
      } else if (column === "isbn") {
        request = request.ilike(column, isbnSearchPattern(query));
      } else {
        request = request.ilike(
          column,
          `%${query.replace(/[\\%_]/g, (character) => `\\${character}`)}%`,
        );
      }
    }

    const { data, error } = await request;
    if (signal.aborted) return [];
    if (error) throw new Error(`BookData: ${error.message}`);

    const rows = (data ?? []) as Record<string, unknown>[];
    records.push(
      ...rows.map((record, index) =>
        normalizeRecord(record, offset + index),
      ),
    );
    if (
      rows.length < batchSize ||
      (maxRecords !== undefined && records.length >= maxRecords)
    ) {
      break;
    }
    offset += batchSize;
  }

  return column === "isbn" && !fuzzy
    ? records.filter(
        (book) => normalizeIsbn(book.isbn) === normalizeIsbn(query),
      )
    : records;
}

export async function fetchBookCatalog(
  column: BookSearchColumn | null,
  query: string,
  signal: AbortSignal,
): Promise<BookData[]> {
  const records = await fetchBookData(column, query, signal);

  if (signal.aborted) return [];
  const books = mergeBooks(records);
  if (books.length > 0 || !column) return books;

  const normalizedQuery = normalizeSearchValue(query, column);
  if (normalizedQuery.length < 4 || normalizedQuery.length > 64) return books;

  const fuzzyBooks = await fetchBookData(
    column,
    normalizedQuery,
    signal,
    true,
  );
  if (signal.aborted) return [];

  const maxDistance = Math.min(
    3,
    Math.max(1, Math.floor(normalizedQuery.length * 0.2)),
  );
  return mergeBooks(fuzzyBooks)
    .map((book) => ({
      book,
      distance: substringEditDistance(
        normalizedQuery,
        normalizeSearchValue(book[column], column),
      ),
    }))
    .filter(({ distance }) => distance <= maxDistance)
    .sort(
      (a, b) =>
        a.distance - b.distance ||
        a.book.title.localeCompare(b.book.title),
    )
    .map(({ book }) => book);
}

function uniqueBookCount(books: BookData[]): number {
  return new Set(
    books.map(
      (book) =>
        normalizeIsbn(book.isbn) || `${book.source}:${book.id}`,
    ),
  ).size;
}

export async function fetchBookCatalogPage(
  page: number,
  pageSize: number,
  signal: AbortSignal,
): Promise<{ books: BookData[]; hasMore: boolean }> {
  if (!Number.isInteger(page) || page < 1) {
    throw new RangeError("page must be a positive integer.");
  }
  if (!Number.isInteger(pageSize) || pageSize < 1) {
    throw new RangeError("pageSize must be a positive integer.");
  }

  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  const requiredUniqueCount = end + 1;
  let recordLimit = requiredUniqueCount;

  while (true) {
    const records = await fetchBookData(null, "", signal, false, recordLimit);

    if (signal.aborted) return { books: [], hasMore: false };

    const hasEnoughRecords =
      uniqueBookCount(records) >= requiredUniqueCount ||
      records.length < recordLimit;

    if (hasEnoughRecords) {
      const mergedBooks = mergeBooks(records);
      return {
        books: mergedBooks.slice(start, end),
        hasMore: mergedBooks.length > end,
      };
    }

    recordLimit *= 2;
  }
}

async function fetchBooksForIsbns(
  isbns: string[],
  signal: AbortSignal,
): Promise<BookData[]> {
  const filters = isbns
    .map((isbn) => `isbn.ilike.${isbnSearchPattern(isbn)}`)
    .join(",");
  const requestedIsbns = new Set(isbns);
  const records: BookData[] = [];
  const batchSize = 1000;

  for (let offset = 0; ; offset += batchSize) {
    const { data, error } = await supabase
      .from("BookData")
      .select("*")
      .eq("is_active", true)
      .or(filters)
      .order("title", { ascending: true })
      .range(offset, offset + batchSize - 1)
      .abortSignal(signal);

    if (signal.aborted) return [];
    if (error) throw new Error(`BookData: ${error.message}`);

    const rows = (data ?? []) as Record<string, unknown>[];
    records.push(
      ...rows
        .map((record, index) => normalizeRecord(record, offset + index))
        .filter((book) => requestedIsbns.has(normalizeIsbn(book.isbn))),
    );
    if (rows.length < batchSize) break;
  }

  return records;
}

export async function fetchBooksByIsbn(
  isbns: string[],
  signal: AbortSignal,
): Promise<BookData[]> {
  const uniqueIsbns = [...new Set(isbns.map(normalizeIsbn).filter(Boolean))];
  if (uniqueIsbns.length === 0) return [];

  const books = await fetchBooksForIsbns(uniqueIsbns, signal);

  if (signal.aborted) return [];
  return mergeBooks(books);
}

export async function fetchBooksByTitle(
  titles: string[],
  signal: AbortSignal,
): Promise<BookData[]> {
  const uniqueTitles = [
    ...new Set(titles.map((title) => title.trim().toLowerCase()).filter(Boolean)),
  ];
  if (uniqueTitles.length === 0) return [];

  const books = await Promise.all(
    uniqueTitles.map(async (title) => {
      const titleMatches = await fetchBookData("title", title, signal);
      return titleMatches.filter(
        (book) => book.title.trim().toLowerCase() === title,
      );
    }),
  );
  if (signal.aborted) return [];

  return mergeBooks(books.flat());
}
