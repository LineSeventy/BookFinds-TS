import { supabase } from "./supabaseClient";
import { isbnSearchPattern, normalizeIsbn } from "./isbn";
import type { BookData } from "../Features/Types/book";

export type BookSearchColumn = "title" | "author" | "isbn";

type StoreName = BookData["source"];

function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asPrice(value: unknown): BookData["price"] {
  if (typeof value === "number" || typeof value === "string") return value;
  return null;
}

function asStock(record: Record<string, unknown>): boolean {
  if (typeof record.out_of_stock === "boolean") return !record.out_of_stock;
  if (typeof record.stock === "boolean") return record.stock;
  return false;
}

function normalizeRecord(
  record: Record<string, unknown>,
  source: StoreName,
  index: number,
): BookData {
  const isbn = normalizeIsbn(asText(record.isbn));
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

function mergeBooks(
  nbsBooks: BookData[],
  fullyBookedBooks: BookData[],
): BookData[] {
  const merged = new Map<string, BookData>();

  for (const book of [...nbsBooks, ...fullyBookedBooks]) {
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
      stock: existing.source === "NBS-DB" ? existing.stock : book.stock,
    });
  }

  return [...merged.values()].sort((a, b) => a.title.localeCompare(b.title));
}

async function fetchTableBooks(
  table: StoreName,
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
      .from(table)
      .select("*")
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
    if (error) throw new Error(`${table}: ${error.message}`);

    const rows = (data ?? []) as Record<string, unknown>[];
    records.push(
      ...rows.map((record, index) =>
        normalizeRecord(record, table, offset + index),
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
    ? records.filter((book) => normalizeIsbn(book.isbn) === normalizeIsbn(query))
    : records;
}

export async function fetchBookCatalog(
  column: BookSearchColumn | null,
  query: string,
  signal: AbortSignal,
): Promise<BookData[]> {
  const [nbsBooks, fullyBookedBooks] = await Promise.all([
    fetchTableBooks("NBS-DB", column, query, signal),
    fetchTableBooks("FullyBooked-Data", column, query, signal),
  ]);

  if (signal.aborted) return [];
  const books = mergeBooks(nbsBooks, fullyBookedBooks);
  if (books.length > 0 || !column) return books;

  const normalizedQuery = normalizeSearchValue(query, column);
  if (normalizedQuery.length < 4 || normalizedQuery.length > 64) return books;

  const [fuzzyNbsBooks, fuzzyFullyBookedBooks] = await Promise.all([
    fetchTableBooks("NBS-DB", column, normalizedQuery, signal, true),
    fetchTableBooks("FullyBooked-Data", column, normalizedQuery, signal, true),
  ]);
  if (signal.aborted) return [];

  const maxDistance = Math.min(
    3,
    Math.max(1, Math.floor(normalizedQuery.length * 0.2)),
  );
  return mergeBooks(fuzzyNbsBooks, fuzzyFullyBookedBooks)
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
    const [nbsBooks, fullyBookedBooks] = await Promise.all([
      fetchTableBooks("NBS-DB", null, "", signal, false, recordLimit),
      fetchTableBooks(
        "FullyBooked-Data",
        null,
        "",
        signal,
        false,
        recordLimit,
      ),
    ]);

    if (signal.aborted) return { books: [], hasMore: false };

    const nbsHasEnoughRecords =
      uniqueBookCount(nbsBooks) >= requiredUniqueCount ||
      nbsBooks.length < recordLimit;
    const fullyBookedHasEnoughRecords =
      uniqueBookCount(fullyBookedBooks) >= requiredUniqueCount ||
      fullyBookedBooks.length < recordLimit;

    if (nbsHasEnoughRecords && fullyBookedHasEnoughRecords) {
      const mergedBooks = mergeBooks(nbsBooks, fullyBookedBooks);
      return {
        books: mergedBooks.slice(start, end),
        hasMore: mergedBooks.length > end,
      };
    }

    recordLimit *= 2;
  }
}

async function fetchBooksForIsbns(
  table: StoreName,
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
      .from(table)
      .select("*")
      .or(filters)
      .order("title", { ascending: true })
      .range(offset, offset + batchSize - 1)
      .abortSignal(signal);

    if (signal.aborted) return [];
    if (error) throw new Error(`${table}: ${error.message}`);

    const rows = (data ?? []) as Record<string, unknown>[];
    records.push(
      ...rows
        .map((record, index) =>
          normalizeRecord(record, table, offset + index),
        )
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

  const [nbsBooks, fullyBookedBooks] = await Promise.all([
    fetchBooksForIsbns("NBS-DB", uniqueIsbns, signal),
    fetchBooksForIsbns("FullyBooked-Data", uniqueIsbns, signal),
  ]);

  if (signal.aborted) return [];
  return mergeBooks(nbsBooks, fullyBookedBooks);
}
