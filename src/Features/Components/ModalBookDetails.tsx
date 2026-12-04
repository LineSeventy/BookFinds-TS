import { useEffect, useRef, useState } from "react";
import { isbnSearchPattern, normalizeIsbn } from "../../lib/isbn";
import {
  cheapestOffer,
  formatPhpPrice,
  parseNumericPrice,
} from "../../lib/prices";
import { supabase } from "../../lib/supabaseClient";
import BookmarkButton from "./BookmarkButton";
import { BOOK_SOURCES, type BookData } from "../Types/book";

type StoreListing = {
  id?: number | string;
  isbn?: string;
  price?: number | string | null;
  href?: string | null;
  source: BookData["source"];
};

type ModalBookDetailsProps = {
  book: BookData;
  onClose: () => void;
};

type OpenLibraryDocument = {
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  first_sentence?: string | string[];
};

type OpenLibraryResponse = {
  docs?: OpenLibraryDocument[];
};

type OpenLibraryMetadata = {
  title: string;
  author: string;
  description: string;
  firstPublishYear: number | null;
  coverUrl: string;
};

type OpenLibraryLookup = {
  isbn: string;
  status: "success" | "error";
  metadata: OpenLibraryMetadata | null;
  error: string | null;
};

const openLibraryMetadataCache = new Map<string, OpenLibraryMetadata | null>();
const OPEN_LIBRARY_REQUEST_INTERVAL_MS = 1000;
let openLibraryRequestAvailableAt = 0;
let openLibraryRequestQueue: Promise<void> = Promise.resolve();

function waitForOpenLibrarySlot(signal: AbortSignal): Promise<void> {
  if (signal.aborted) {
    return Promise.reject(
      new DOMException("The request was cancelled.", "AbortError"),
    );
  }

  const delay = Math.max(0, openLibraryRequestAvailableAt - Date.now());
  if (delay === 0) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const onAbort = () => {
      window.clearTimeout(timeoutId);
      signal.removeEventListener("abort", onAbort);
      reject(new DOMException("The request was cancelled.", "AbortError"));
    };
    const timeoutId = window.setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, delay);

    signal.addEventListener("abort", onAbort, { once: true });
  });
}

function queueOpenLibraryRequest<T>(
  signal: AbortSignal,
  request: () => Promise<T>,
): Promise<T> {
  const queuedRequest = openLibraryRequestQueue.then(async () => {
    await waitForOpenLibrarySlot(signal);
    if (signal.aborted) {
      throw new DOMException("The request was cancelled.", "AbortError");
    }

    openLibraryRequestAvailableAt =
      Date.now() + OPEN_LIBRARY_REQUEST_INTERVAL_MS;
    return request();
  });

  openLibraryRequestQueue = queuedRequest.then(
    () => undefined,
    () => undefined,
  );
  return queuedRequest;
}

async function fetchOpenLibraryMetadata(
  isbn: string,
  signal: AbortSignal,
): Promise<OpenLibraryMetadata | null> {
  if (openLibraryMetadataCache.has(isbn)) {
    return openLibraryMetadataCache.get(isbn) ?? null;
  }

  return queueOpenLibraryRequest(signal, async () => {
    const params = new URLSearchParams({
      q: `isbn:${isbn}`,
      fields: "title,author_name,first_publish_year,cover_i,first_sentence",
      limit: "1",
    });
    const response = await fetch(
      `https://openlibrary.org/search.json?${params.toString()}`,
      { signal },
    );

    if (!response.ok) {
      throw new Error(
        response.status === 429
          ? "Open Library is receiving too many requests. Try again shortly."
          : `Open Library returned status ${response.status}.`,
      );
    }

    const result = (await response.json()) as OpenLibraryResponse;
    const document = result.docs?.[0];
    const firstSentence = document?.first_sentence;
    const metadata = document
      ? {
          title: document.title?.trim() ?? "",
          author: document.author_name?.[0]?.trim() ?? "",
          description: Array.isArray(firstSentence)
            ? (firstSentence[0]?.trim() ?? "")
            : (firstSentence?.trim() ?? ""),
          firstPublishYear:
            typeof document.first_publish_year === "number"
              ? document.first_publish_year
              : null,
          coverUrl:
            typeof document.cover_i === "number"
              ? `https://covers.openlibrary.org/b/id/${document.cover_i}-L.jpg`
              : "",
        }
      : null;

    openLibraryMetadataCache.set(isbn, metadata);
    return metadata;
  });
}

function ModalBookDetails({ book, onClose }: ModalBookDetailsProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [nbsListings, setNbsListings] = useState<StoreListing[]>([]);
  const [fullyBookedListings, setFullyBookedListings] = useState<
    StoreListing[]
  >([]);
  const [priceLoading, setPriceLoading] = useState(true);
  const [priceError, setPriceError] = useState<string | null>(null);
  const [openLibraryLookup, setOpenLibraryLookup] =
    useState<OpenLibraryLookup | null>(null);
  const isbn = normalizeIsbn(book.isbn);
  const needsOpenLibraryMetadata =
    !book.title.trim() ||
    !book.author.trim() ||
    !book.description.trim() ||
    !book.stored_image_url.trim();
  const currentLookup =
    openLibraryLookup?.isbn === isbn ? openLibraryLookup : null;
  const openLibraryMetadata = currentLookup?.metadata ?? null;
  const metadataLoading =
    Boolean(isbn && needsOpenLibraryMetadata) && !currentLookup;
  const metadataError =
    currentLookup?.status === "error" ? currentLookup.error : null;
  const searchTerm = encodeURIComponent(`${book.title} ${isbn}`);
  const nationalBookstoreUrl = `https://www.nationalbookstore.com/search?q=${searchTerm}`;
  const fullyBookedUrl = `https://www.fullybookedonline.com/catalogsearch/result/?q=${searchTerm}`;
  const title =
    book.title.trim() || openLibraryMetadata?.title || "Unknown title";
  const author =
    book.author.trim() || openLibraryMetadata?.author || "Unknown author";
  const description =
    book.description.trim() ||
    openLibraryMetadata?.description ||
    "No description available.";
  const coverUrl = book.stored_image_url || openLibraryMetadata?.coverUrl || "";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  useEffect(() => {
    if (!isbn || !needsOpenLibraryMetadata) return;

    const controller = new AbortController();

    void fetchOpenLibraryMetadata(isbn, controller.signal)
      .then((metadata) => {
        if (controller.signal.aborted) return;
        setOpenLibraryLookup({
          isbn,
          status: "success",
          metadata,
          error: null,
        });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setOpenLibraryLookup({
          isbn,
          status: "error",
          metadata: null,
          error:
            error instanceof Error
              ? error.message
              : "Unable to load additional book details.",
        });
      });

    return () => controller.abort();
  }, [isbn, needsOpenLibraryMetadata]);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchPriceComparison() {
      setPriceLoading(true);
      setPriceError(null);

      try {
        const listingsResult = await supabase
          .from("BookData")
          .select("id, source, isbn, price, href")
          .eq("is_active", true)
          .ilike("isbn", isbnSearchPattern(isbn))
          .abortSignal(controller.signal);

        if (controller.signal.aborted) return;
        const listings = (listingsResult.data as StoreListing[] | null) ?? [];

        setNbsListings(
          listings.filter(
            (listing) =>
              listing.source === BOOK_SOURCES.nationalBookStore &&
              normalizeIsbn(listing.isbn ?? "") === isbn,
          ),
        );
        setFullyBookedListings(
          listings.filter(
            (listing) =>
              listing.source === BOOK_SOURCES.fullyBooked &&
              normalizeIsbn(listing.isbn ?? "") === isbn,
          ),
        );
        setPriceError(
          listingsResult.error
            ? `BookData: ${listingsResult.error.message}`
            : null,
        );
      } catch (fetchError: unknown) {
        if (controller.signal.aborted) return;
        setPriceError(
          fetchError instanceof Error
            ? fetchError.message
            : "Unable to load store prices.",
        );
        setNbsListings([]);
        setFullyBookedListings([]);
      } finally {
        if (!controller.signal.aborted) setPriceLoading(false);
      }
    }

    if (isbn) void fetchPriceComparison();

    return () => controller.abort();
  }, [book.isbn, isbn]);

  const lowestPrice = (listings: StoreListing[]): number | null =>
    listings.reduce<number | null>((lowest, listing) => {
      const price = parseNumericPrice(listing.price);
      return price !== null && (lowest === null || price < lowest)
        ? price
        : lowest;
    }, null);
  const fallbackNbsPrice =
    book.source === BOOK_SOURCES.nationalBookStore
      ? parseNumericPrice(book.price)
      : null;
  const fallbackFullyBookedPrice =
    book.source === BOOK_SOURCES.fullyBooked
      ? parseNumericPrice(book.price)
      : null;
  const nbsPrice = lowestPrice(nbsListings) ?? fallbackNbsPrice;
  const lowestFullyBookedPrice = lowestPrice(fullyBookedListings);
  const fullyBookedPrice = lowestFullyBookedPrice ?? fallbackFullyBookedPrice;
  const cheapest = cheapestOffer(nbsPrice, fullyBookedPrice);
  const savings =
    cheapest !== null && nbsPrice !== null && fullyBookedPrice !== null
      ? Math.abs(nbsPrice - fullyBookedPrice)
      : null;
  const savingsComparedStore =
    cheapest === BOOK_SOURCES.nationalBookStore
      ? BOOK_SOURCES.fullyBooked
      : BOOK_SOURCES.nationalBookStore;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`book-details-title-${book.id}`}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          event.currentTarget.close();
        }
      }}
      className="m-auto max-h-[90vh] w-[min(42rem,calc(100%-2rem))] overflow-y-auto rounded-2xl bg-white/95 p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/30 backdrop:backdrop-blur-md dark:bg-slate-900/95 dark:text-slate-100"
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5 dark:border-slate-800">
        <h2
          id={`book-details-title-${book.id}`}
          className="text-xl font-semibold"
        >
          Book details
        </h2>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close book details"
          className="rounded-lg px-3 py-1 text-2xl leading-none text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          &times;
        </button>
      </div>

      <div className="grid gap-6 p-6 sm:grid-cols-[10rem_1fr]">
        <img
          className="mx-auto h-56 w-40 rounded-lg object-cover shadow-sm sm:mx-0"
          src={coverUrl}
          alt={`Cover of ${title}`}
        />
        <div>
          <h3 className="text-2xl font-semibold">{title}</h3>
          <dl className="mt-4 grid gap-3 text-sm">
            <div>
              <dt className="font-medium text-slate-500 dark:text-slate-400">
                Author
              </dt>
              <dd>{author}</dd>
            </div>

            <div>
              <dt className="font-medium text-slate-500 dark:text-slate-400">
                ISBN
              </dt>
              <dd>{isbn}</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500 dark:text-slate-400">
                Availability
              </dt>
              <dd>{book.stock ? "In stock" : "Out of stock"}</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500 dark:text-slate-400">
                Description
              </dt>
              <dd className="whitespace-pre-wrap">{description}</dd>
            </div>
            {openLibraryMetadata?.firstPublishYear && (
              <div>
                <dt className="font-medium text-slate-500 dark:text-slate-400">
                  First published
                </dt>
                <dd>{openLibraryMetadata.firstPublishYear}</dd>
              </div>
            )}
          </dl>
          {metadataLoading && (
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
              Looking up missing details...
            </p>
          )}
          {metadataError && (
            <p
              role="alert"
              className="mt-3 text-sm text-amber-700 dark:text-amber-300"
            >
              Could not load additional details: {metadataError}
            </p>
          )}
        </div>
      </div>

      <section className="border-t border-slate-200 px-6 py-5 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-semibold">Price comparison</h3>
          <BookmarkButton book={book} />
        </div>
        {priceLoading ? (
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            Loading price comparison...
          </p>
        ) : (
          <>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  {BOOK_SOURCES.nationalBookStore}
                </p>
                {nbsListings.length > 0 ? (
                  nbsListings.map((listing, index) => {
                    const listingPrice = parseNumericPrice(listing.price);
                    const isLowest =
                      cheapest === BOOK_SOURCES.nationalBookStore &&
                      listingPrice !== null &&
                      listingPrice === nbsPrice;

                    return (
                      <div
                        key={listing.id ?? `${book.isbn}-nbs-${index}`}
                        className={
                          index > 0
                            ? "mt-3 border-t border-slate-200 pt-3 dark:border-slate-800"
                            : "mt-1"
                        }
                      >
                        <p className="text-xl font-semibold">
                          {formatPhpPrice(listing.price)}
                        </p>
                        {isLowest && (
                          <p className="text-sm text-emerald-700 dark:text-emerald-300">
                            Cheapest offer
                          </p>
                        )}
                        {isLowest && savings !== null && (
                          <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                            Save {formatPhpPrice(savings)} vs{" "}
                            {savingsComparedStore}
                          </p>
                        )}
                        {listing.href && (
                          <a
                            href={listing.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 inline-block text-sm font-medium text-blue-700 hover:underline dark:text-blue-300"
                          >
                            View listing
                          </a>
                        )}
                      </div>
                    );
                  })
                ) : fallbackNbsPrice !== null ? (
                  <p className="mt-1 text-xl font-semibold">
                    {formatPhpPrice(fallbackNbsPrice)}
                    {cheapest === BOOK_SOURCES.nationalBookStore && (
                      <span className="ml-2 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                        Cheapest offer
                      </span>
                    )}
                    {cheapest === BOOK_SOURCES.nationalBookStore &&
                      savings !== null && (
                      <span className="mt-1 block text-sm font-medium text-emerald-700 dark:text-emerald-300">
                        Save {formatPhpPrice(savings)} vs {savingsComparedStore}
                      </span>
                    )}
                  </p>
                ) : (
                  <p className="mt-1 text-xl font-semibold">No listing</p>
                )}
              </div>
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  {BOOK_SOURCES.fullyBooked}
                </p>
                {fullyBookedListings.length > 0 ? (
                  fullyBookedListings.map((listing, index) => {
                    const listingPrice = parseNumericPrice(listing.price);
                    const isLowest =
                      cheapest === BOOK_SOURCES.fullyBooked &&
                      listingPrice !== null &&
                      listingPrice === lowestFullyBookedPrice;

                    return (
                      <div
                        key={listing.id ?? `${book.isbn}-${index}`}
                        className={
                          index > 0
                            ? "mt-3 border-t border-slate-200 pt-3 dark:border-slate-800"
                            : "mt-1"
                        }
                      >
                        <p className="text-xl font-semibold">
                          {formatPhpPrice(listing.price)}
                        </p>
                        {isLowest && (
                          <p className="text-sm text-emerald-700 dark:text-emerald-300">
                            Cheapest offer
                          </p>
                        )}
                        {isLowest && savings !== null && (
                          <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                            Save {formatPhpPrice(savings)} vs{" "}
                            {savingsComparedStore}
                          </p>
                        )}
                        {listing.href && (
                          <a
                            href={listing.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 inline-block text-sm font-medium text-blue-700 hover:underline dark:text-blue-300"
                          >
                            View listing
                          </a>
                        )}
                      </div>
                    );
                  })
                ) : fallbackFullyBookedPrice !== null ? (
                  <p className="mt-1 text-xl font-semibold">
                    {formatPhpPrice(fallbackFullyBookedPrice)}
                    {cheapest === BOOK_SOURCES.fullyBooked && (
                      <span className="ml-2 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                        Cheapest offer
                      </span>
                    )}
                    {cheapest === BOOK_SOURCES.fullyBooked &&
                      savings !== null && (
                      <span className="mt-1 block text-sm font-medium text-emerald-700 dark:text-emerald-300">
                        Save {formatPhpPrice(savings)} vs {savingsComparedStore}
                      </span>
                    )}
                  </p>
                ) : (
                  <p className="mt-1 text-xl font-semibold">No listing</p>
                )}
              </div>
            </div>
            {priceError && (
              <p
                role="alert"
                className="mt-3 text-sm text-red-700 dark:text-red-300"
              >
                Could not load Fully Booked prices: {priceError}
              </p>
            )}
          </>
        )}
      </section>

      <div className="flex flex-wrap gap-3 border-t border-slate-200 px-6 py-5 dark:border-slate-800">
        <a
          className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          href={nationalBookstoreUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          View on National Book Store
        </a>
        <a
          className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          href={fullyBookedUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          View on Fully Booked
        </a>
      </div>
    </dialog>
  );
}

export default ModalBookDetails;
