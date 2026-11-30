import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { fetchBookCatalog } from "../../lib/books";
import type { BookSearchColumn } from "../../lib/books";
import type { BookData } from "../Types/book";

export type SearchColumn = BookSearchColumn;

function useIsDesktop(minWidthPx = 768): boolean {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia(`(min-width: ${minWidthPx}px)`).matches
      : true,
  );

  useEffect(() => {
    const media = window.matchMedia(`(min-width: ${minWidthPx}px)`);
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);

    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [minWidthPx]);

  return isDesktop;
}

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(id);
  }, [value, delayMs]);

  return debounced;
}

export function useBookSearch() {
  const [searchParams, setSearchParams] = useSearchParams();
  const isDesktop = useIsDesktop(768);
  const pageSize = isDesktop ? 24 : 9;

  const [submittedQuery, setSubmittedQuery] = useState<string | null>(null);
  const [matches, setMatches] = useState<BookData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const query = searchParams.get("q") ?? "";
  const requestedColumn = searchParams.get("by");
  const column: SearchColumn =
    requestedColumn === "author" || requestedColumn === "isbn"
      ? requestedColumn
      : "title";
  const requestedPage = Number.parseInt(searchParams.get("page") ?? "1", 10);
  const page =
    Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const debouncedQuery = useDebouncedValue(query.trim(), 300);
  const searchQuery =
    submittedQuery === query.trim() ? submittedQuery : debouncedQuery;

  const handleQueryChange = (nextQuery: string) => {
    setSubmittedQuery(null);
    setSearchParams(
      (currentParams) => {
        const nextParams = new URLSearchParams(currentParams);
        if (nextQuery) nextParams.set("q", nextQuery);
        else nextParams.delete("q");
        nextParams.delete("page");
        return nextParams;
      },
      { replace: true },
    );
  };

  const handleSearch = () => {
    setSubmittedQuery(query.trim());
  };

  const handleColumnChange = (nextColumn: SearchColumn) => {
    setSubmittedQuery(null);
    setSearchParams(
      (currentParams) => {
        const nextParams = new URLSearchParams(currentParams);
        if (nextColumn === "title") nextParams.delete("by");
        else nextParams.set("by", nextColumn);
        nextParams.delete("page");
        return nextParams;
      },
      { replace: true },
    );
  };

  const totalCount = matches.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = Math.min(page, totalPages);
  const handlePageChange = (nextPage: number | ((currentPage: number) => number)) => {
    setSearchParams((currentParams) => {
      const nextParams = new URLSearchParams(currentParams);
      const currentPageParam = Number.parseInt(
        currentParams.get("page") ?? "1",
        10,
      );
      const safeCurrentPage =
        Number.isInteger(currentPageParam) && currentPageParam > 0
          ? currentPageParam
          : 1;
      const resolvedPage =
        typeof nextPage === "function"
          ? nextPage(safeCurrentPage)
          : nextPage;

      if (resolvedPage <= 1) nextParams.delete("page");
      else nextParams.set("page", String(resolvedPage));
      return nextParams;
    });
  };

  useEffect(() => {
    const controller = new AbortController();

    async function fetchManga() {
      if (searchQuery.length === 0) {
        setMatches([]);
        setLoading(false);
        setError(null);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const books = await fetchBookCatalog(
          column,
          searchQuery,
          controller.signal,
        );
        if (!controller.signal.aborted) setMatches(books);
      } catch (fetchError: unknown) {
        if (controller.signal.aborted) return;

        setError(
          fetchError instanceof Error
            ? fetchError.message
            : "Unable to search books.",
        );
        setMatches([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    fetchManga();

    return () => controller.abort();
  }, [searchQuery, column]);

  const items = matches.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  return {
    query,
    setQuery: handleQueryChange,
    search: handleSearch,
    column,
    setColumn: handleColumnChange,
    page: currentPage,
    setPage: handlePageChange,
    pageSize,
    totalPages,
    totalCount,
    items,
    loading,
    error,
  };
}
