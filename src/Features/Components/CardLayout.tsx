import { useState } from "react";
import type { BookData } from "../Types/book";
import ModalBookDetails from "./ModalBookDetails";

type CardLayoutProps = {
  book: BookData;
};

function CardLayout({ book }: CardLayoutProps) {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <li className="h-full">
      <article className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
        <img
          className="h-64 w-full object-cover"
          src={book.stored_image_url}
          alt={`Cover of ${book.title}`}
        />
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
              <dt className="inline font-medium">Price: </dt>
              <dd className="inline">{book.price}</dd>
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
          <button
            type="button"
            className="mt-4 inline-block text-sm font-medium text-blue-700 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            onClick={() => setShowDetails(true)}
          >
            More details
          </button>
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
