import { useState } from "react";
import type { BookData } from "../Types/book";
import { useBookmarks } from "../Hooks/useBookmarks";
import ModalBookDetails from "./ModalBookDetails";

type CardLayoutProps = {
  book: BookData;
};

function CardLayout({ book }: CardLayoutProps) {
  const [showDetails, setShowDetails] = useState(false);
  const { error: bookmarkError, isBookmarked, toggleBookmark } = useBookmarks();
  const bookmarked = isBookmarked(book.isbn);

  return (
    <li className="h-full">
      <article className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
        {book.stored_image_url ? (
          <img
            className="h-64 w-full object-cover"
            src={book.stored_image_url}
            alt={`Cover of ${book.title}`}
          />
        ) : (
          <div className="flex h-64 items-center justify-center bg-slate-100 text-sm text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            No cover available
          </div>
        )}
        <header className="px-5 pt-5">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">{book.title}</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">by {book.author}</p>
        </header>
        <div className="flex-1 px-5 pb-5 pt-3">
          <p className="line-clamp-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
            {book.description}
          </p>
          <dl className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-slate-600 dark:text-slate-400">
            <div>
              <dt className="inline font-medium">Listed price: </dt>
              <dd className="inline">
                {book.price === null ? "Not listed" : book.price}
                <span className="ml-1 text-xs">({book.source})</span>
              </dd>
            </div>
            <div>
              <dt className="inline font-medium">ISBN: </dt>
              <dd className="inline">{book.isbn}</dd>
            </div>
            <div>
              <dt className="inline font-medium">Availability: </dt>
              <dd className="inline">{book.stock ? "In stock" : "Out of stock"}</dd>
            </div>
          </dl>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <button
              type="button"
              className="text-sm font-medium text-blue-700 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:text-blue-300"
              onClick={() => setShowDetails(true)}
            >
              More details
            </button>
            <button
              type="button"
              aria-pressed={bookmarked}
              onClick={() => toggleBookmark(book)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {bookmarked ? "Remove bookmark" : "Bookmark"}
            </button>
          </div>
          {bookmarkError && (
            <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">
              Could not update bookmark: {bookmarkError}
            </p>
          )}
        </div>
      </article>
      {showDetails && (
        <ModalBookDetails
          book={book}
          onClose={() => setShowDetails(false)}
        />
      )}
    </li>
  );
}

export default CardLayout;
