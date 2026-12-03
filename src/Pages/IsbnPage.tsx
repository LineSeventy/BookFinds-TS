import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import BookmarkButton from "../Features/Components/BookmarkButton";
import type { BookData } from "../Features/Types/book";
import NotFoundPage from "./404Page";
import { isbnSearchPattern, normalizeIsbn } from "../lib/isbn";
import {
  cheapestOffer,
  formatPhpPrice,
  parseNumericPrice,
} from "../lib/prices";
import { supabase } from "../lib/supabaseClient";

type Listing = {
  id?: number | string;
  isbn: string;
  title?: string | null;
  author?: string | null;
  stored_image_url?: string | null;
  cover_url?: string | null;
  image_url?: string | null;
  href?: string | null;
  price?: number | string | null;
  updated_at?: string | null;
  stock?: boolean | null;
  out_of_stock?: boolean | null;
  description?: string | null;
};

type SearchResult = {
  isbn: string;
  loading: boolean;
  nbs: Listing | null;
  fullyBooked: Listing | null;
  error: string | null;
};

function formatUpdatedAt(value: string | null | undefined): string | null {
  if (!value) return null;

  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;

  return new Intl.DateTimeFormat("en-PH", { dateStyle: "medium" }).format(date);
}

function IsbnPage() {
  const { isbnNumber = "" } = useParams();
  const isbn = normalizeIsbn(isbnNumber);
  const isValidIsbn = /^(?:\d{9}[\dX]|\d{13})$/.test(isbn);
  const [result, setResult] = useState<SearchResult>({
    isbn: "",
    loading: true,
    nbs: null,
    fullyBooked: null,
    error: null,
  });

  useEffect(() => {
    const controller = new AbortController();

    async function fetchListings() {
      try {
        const [nbsResult, fullyBookedResult] = await Promise.all([
          supabase
            .from("NBS-DB")
            .select("*")
            .ilike("isbn", isbnSearchPattern(isbn))
            .abortSignal(controller.signal),
          supabase
            .from("FullyBooked-Data")
            .select("*")
            .ilike("isbn", isbnSearchPattern(isbn))
            .abortSignal(controller.signal),
        ]);

        if (controller.signal.aborted) return;

        const queryErrors = [
          nbsResult.error && `NBS-DB: ${nbsResult.error.message}`,
          fullyBookedResult.error &&
            `FullyBooked-Data: ${fullyBookedResult.error.message}`,
        ].filter(Boolean);

        setResult({
          isbn,
          loading: false,
          nbs:
            (nbsResult.data as Listing[] | null)?.find(
              (listing) => normalizeIsbn(listing.isbn ?? "") === isbn,
            ) ?? null,
          fullyBooked:
            (fullyBookedResult.data as Listing[] | null)?.find(
              (listing) => normalizeIsbn(listing.isbn ?? "") === isbn,
            ) ?? null,
          error: queryErrors.length > 0 ? queryErrors.join(" ") : null,
        });
      } catch (fetchError: unknown) {
        if (controller.signal.aborted) return;

        setResult({
          isbn,
          loading: false,
          nbs: null,
          fullyBooked: null,
          error:
            fetchError instanceof Error
              ? fetchError.message
              : "Unable to load this ISBN.",
        });
      }
    }

    if (isValidIsbn) void fetchListings();

    return () => controller.abort();
  }, [isbn, isValidIsbn]);

  if (!isValidIsbn) return <NotFoundPage />;

  const isLoading = Boolean(isbn) && (result.isbn !== isbn || result.loading);
  const book =
    result.isbn === isbn ? result.nbs ?? result.fullyBooked : null;
  const bookmarkBook: BookData | null = book
    ? {
        id: typeof book.id === "number" ? book.id : 0,
        title: book.title ?? "",
        stored_image_url:
          book.stored_image_url ?? book.cover_url ?? book.image_url ?? "",
        href: book.href ?? "",
        author: book.author ?? "",
        price: parseNumericPrice(book.price) ?? 0,
        isbn: normalizeIsbn(book.isbn || isbn),
        stock:
          book.stock ??
          (book.out_of_stock === undefined ? false : !book.out_of_stock),
        description: book.description ?? "",
        source: result.nbs ? "NBS-DB" : "FullyBooked-Data",
      }
    : null;

  const nbsPrice = parseNumericPrice(result.nbs?.price);
  const fullyBookedPrice = parseNumericPrice(result.fullyBooked?.price);
  const lowerPrice =
    cheapestOffer(nbsPrice, fullyBookedPrice) ??
    (nbsPrice !== null && nbsPrice === fullyBookedPrice
      ? "Both stores"
      : null);
  const savings =
    lowerPrice !== null &&
    lowerPrice !== "Both stores" &&
    nbsPrice !== null &&
    fullyBookedPrice !== null
      ? Math.abs(nbsPrice - fullyBookedPrice)
      : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50 to-slate-200 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <Link
          to="/books"
          className="text-sm font-medium text-blue-700 hover:underline dark:text-blue-300"
        >
          &larr; Back to books
        </Link>

        <h1 className="mt-6 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-slate-100">
          Book details
        </h1>

        {isLoading && (
          <p className="py-12 text-center text-slate-600 dark:text-slate-400">
            Loading book details...
          </p>
        )}

        {!isLoading && result.error && (
          <p
            role="alert"
            className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
          >
            Some price listings could not be loaded: {result.error}
          </p>
        )}

        {!isLoading && !result.error && !book && (
          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-semibold">No book found</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              No listing matched ISBN {isbn}.
            </p>
          </section>
        )}

        {!isLoading && book && (
          <div className="mt-6 grid gap-6">
            <section className="grid gap-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-[12rem_minmax(0,1fr)] sm:p-8 dark:border-slate-800 dark:bg-slate-900">
              {book.stored_image_url || book.cover_url || book.image_url ? (
                <img
                  src={
                    book.stored_image_url ??
                    book.cover_url ??
                    book.image_url ??
                    ""
                  }
                  alt={`Cover of ${book.title ?? "book"}`}
                  className="mx-auto h-64 w-44 rounded-lg object-cover shadow-sm sm:mx-0"
                />
              ) : (
                <div className="flex h-64 w-44 items-center justify-center rounded-lg bg-slate-100 text-sm text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  No cover available
                </div>
              )}
              <div>
                <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
                  {book.title || "Untitled book"}
                </h2>
                <p className="mt-2 text-slate-600 dark:text-slate-400">
                  {book.author ? `by ${book.author}` : "Author not listed"}
                </p>
                {bookmarkBook && (
                  <div className="mt-4">
                    <BookmarkButton book={bookmarkBook} />
                  </div>
                )}
                <dl className="mt-6 grid gap-4 text-sm">
                  <div>
                    <dt className="font-medium text-slate-500 dark:text-slate-400">
                      ISBN
                    </dt>
                    <dd className="break-all text-slate-900 dark:text-slate-100">
                      {normalizeIsbn(book.isbn || isbn)}
                    </dd>
                  </div>
                  {book.stock !== undefined && book.stock !== null && (
                    <div>
                      <dt className="font-medium text-slate-500 dark:text-slate-400">
                        Availability
                      </dt>
                      <dd className="text-slate-900 dark:text-slate-100">
                        {book.stock ? "In stock" : "Out of stock"}
                      </dd>
                    </div>
                  )}
                  {book.description && (
                    <div>
                      <dt className="font-medium text-slate-500 dark:text-slate-400">
                        Description
                      </dt>
                      <dd className="mt-1 whitespace-pre-wrap text-slate-700 dark:text-slate-300">
                        {book.description}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                Compare prices
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {[
                  {
                    source: "NBS-DB",
                    name: "National Book Store",
                    otherStore: "Fully Booked",
                    listing: result.nbs,
                  },
                  {
                    source: "FullyBooked-Data",
                    name: "Fully Booked",
                    otherStore: "National Book Store",
                    listing: result.fullyBooked,
                  },
                ].map(({ source, name, otherStore, listing }) => {
                  const updatedAt = formatUpdatedAt(listing?.updated_at);

                  return (
                    <article
                      key={name}
                      className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                    >
                      <h3 className="font-medium text-slate-700 dark:text-slate-300">
                        {name}
                      </h3>
                      <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
                        {listing ? formatPhpPrice(listing.price) : "No listing"}
                      </p>
                      {updatedAt && (
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          Last updated {updatedAt}
                        </p>
                      )}
                      {lowerPrice === source && (
                        <>
                          <p className="mt-2 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                            Lowest price
                          </p>
                          {savings !== null && (
                            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                              Save {formatPhpPrice(savings)} vs {otherStore}
                            </p>
                          )}
                        </>
                      )}
                      {listing?.href && (
                        <a
                          href={listing.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 inline-block text-sm font-medium text-blue-700 hover:underline dark:text-blue-300"
                        >
                          View listing
                        </a>
                      )}
                    </article>
                  );
                })}
              </div>
              {lowerPrice === "Both stores" && (
                <p className="mt-4 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                  Both stores list this book at the same price.
                </p>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export default IsbnPage;
