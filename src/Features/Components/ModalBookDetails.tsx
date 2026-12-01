import { useEffect, useRef, useState } from "react";
import { isbnSearchPattern, normalizeIsbn } from "../../lib/isbn";
import { supabase } from "../../lib/supabaseClient";
import { useBookmarks } from "../Hooks/useBookmarks";
import type { BookData } from "../Types/book";

type StoreListing = {
  id?: number | string;
  isbn?: string;
  price?: number | string | null;
  href?: string | null;
};

type ModalBookDetailsProps = {
  book: BookData;
  onClose: () => void;
};

function ModalBookDetails({ book, onClose }: ModalBookDetailsProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { error: bookmarkError, isBookmarked, toggleBookmark } = useBookmarks();
  const [nbsListings, setNbsListings] = useState<StoreListing[]>([]);
  const [fullyBookedListings, setFullyBookedListings] = useState<StoreListing[]>([]);
  const [priceLoading, setPriceLoading] = useState(true);
  const [priceError, setPriceError] = useState<string | null>(null);
  const isbn = normalizeIsbn(book.isbn);
  const searchTerm = encodeURIComponent(`${book.title} ${isbn}`);
  const nationalBookstoreUrl = `https://www.nationalbookstore.com/search?q=${searchTerm}`;
  const fullyBookedUrl = `https://www.fullybookedonline.com/catalogsearch/result/?q=${searchTerm}`;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchPriceComparison() {
      setPriceLoading(true);
      setPriceError(null);

      try {
        const [nbsResult, fullyBookedResult] = await Promise.all([
          supabase
            .from("NBS-DB")
            .select("id, isbn, price, href")
            .ilike("isbn", isbnSearchPattern(isbn))
            .abortSignal(controller.signal),
          supabase
            .from("FullyBooked-Data")
            .select("isbn, price, href")
            .ilike("isbn", isbnSearchPattern(isbn))
            .abortSignal(controller.signal),
        ]);

        if (controller.signal.aborted) return;

        setNbsListings(
          ((nbsResult.data as StoreListing[] | null) ?? []).filter(
            (listing) => normalizeIsbn(listing.isbn ?? "") === isbn,
          ),
        );
        setFullyBookedListings(
          ((fullyBookedResult.data as StoreListing[] | null) ?? []).filter(
            (listing) => normalizeIsbn(listing.isbn ?? "") === isbn,
          ),
        );
        const errors = [
          nbsResult.error && `NBS-DB: ${nbsResult.error.message}`,
          fullyBookedResult.error &&
            `FullyBooked-Data: ${fullyBookedResult.error.message}`,
        ].filter(Boolean);
        setPriceError(errors.length > 0 ? errors.join(" ") : null);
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

  const bookmarked = isBookmarked(book);

  function formatPrice(price: number | string | null | undefined): string {
    if (price === null || price === undefined || price === "") {
      return "Price not listed";
    }

    const numericPrice =
      typeof price === "number" ? price : Number(price.replace(/[^\d.-]/g, ""));
    if (!Number.isFinite(numericPrice)) return String(price);

    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(numericPrice);
  }

  const parseNumericPrice = (
    price: number | string | null | undefined,
  ): number | null => {
    if (price === null || price === undefined || price === "") return null;
    const parsed =
      typeof price === "number"
        ? price
        : Number(String(price).replace(/[^\d.-]/g, ""));
    return Number.isFinite(parsed) ? parsed : null;
  };
  const lowestPrice = (listings: StoreListing[]): number | null =>
    listings.reduce<number | null>((lowest, listing) => {
      const price = parseNumericPrice(listing.price);
      return price !== null && (lowest === null || price < lowest)
        ? price
        : lowest;
    }, null);
  const fallbackNbsPrice =
    book.source === "NBS-DB" ? parseNumericPrice(book.price) : null;
  const nbsPrice = lowestPrice(nbsListings) ?? fallbackNbsPrice;
  const lowestFullyBookedPrice = lowestPrice(fullyBookedListings);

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
          src={book.stored_image_url}
          alt={`Cover of ${book.title}`}
        />
        <div>
          <h3 className="text-2xl font-semibold">{book.title}</h3>
          <dl className="mt-4 grid gap-3 text-sm">
            <div>
              <dt className="font-medium text-slate-500 dark:text-slate-400">Author</dt>
              <dd>{book.author}</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500 dark:text-slate-400">NBS-DB price</dt>
              <dd>
                {nbsPrice === null
                  ? "Price not listed"
                  : formatPrice(nbsPrice)}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500 dark:text-slate-400">ISBN</dt>
              <dd>{isbn}</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500 dark:text-slate-400">Availability</dt>
              <dd>{book.stock ? "In stock" : "Out of stock"}</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500 dark:text-slate-400">Description</dt>
              <dd className="whitespace-pre-wrap">{book.description}</dd>
            </div>
          </dl>
        </div>
      </div>

      <section className="border-t border-slate-200 px-6 py-5 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-semibold">Price comparison</h3>
          <button
            type="button"
            aria-pressed={bookmarked}
            onClick={() => toggleBookmark(book)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {bookmarked ? "Remove bookmark" : "Bookmark"}
          </button>
        </div>
        {bookmarkError && (
          <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">
            Could not update bookmark: {bookmarkError}
          </p>
        )}
        {priceLoading ? (
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            Loading price comparison...
          </p>
        ) : (
          <>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  NBS-DB
                </p>
                {nbsListings.length > 0 ? (
                  nbsListings.map((listing, index) => {
                    const listingPrice = parseNumericPrice(listing.price);
                    const isLowest =
                      listingPrice !== null &&
                      listingPrice === nbsPrice &&
                      (lowestFullyBookedPrice === null ||
                        listingPrice < lowestFullyBookedPrice);

                    return (
                      <div
                        key={listing.id ?? `${book.isbn}-nbs-${index}`}
                        className={index > 0 ? "mt-3 border-t border-slate-200 pt-3 dark:border-slate-800" : "mt-1"}
                      >
                        <p className="text-xl font-semibold">
                          {formatPrice(listing.price)}
                        </p>
                        {isLowest && (
                          <p className="text-sm text-emerald-700 dark:text-emerald-300">
                            Lowest price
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
                    {formatPrice(fallbackNbsPrice)}
                  </p>
                ) : (
                  <p className="mt-1 text-xl font-semibold">No listing</p>
                )}
              </div>
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  FullyBooked-Data
                </p>
                {fullyBookedListings.length > 0 ? (
                  fullyBookedListings.map((listing, index) => {
                    const listingPrice =
                      listing.price === null || listing.price === undefined
                        ? null
                        : typeof listing.price === "number"
                          ? listing.price
                          : Number(String(listing.price).replace(/[^\d.-]/g, ""));
                    const isLowest =
                      listingPrice !== null &&
                      Number.isFinite(listingPrice) &&
                      listingPrice === lowestFullyBookedPrice &&
                      (nbsPrice === null || !Number.isFinite(nbsPrice) || listingPrice < nbsPrice);

                    return (
                      <div key={listing.id ?? `${book.isbn}-${index}`} className={index > 0 ? "mt-3 border-t border-slate-200 pt-3 dark:border-slate-800" : "mt-1"}>
                        <p className="text-xl font-semibold">
                          {formatPrice(listing.price)}
                        </p>
                        {isLowest && (
                          <p className="text-sm text-emerald-700 dark:text-emerald-300">
                            Lowest price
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
                ) : (
                  <p className="mt-1 text-xl font-semibold">No listing</p>
                )}
              </div>
            </div>
            {priceError && (
              <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-300">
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
