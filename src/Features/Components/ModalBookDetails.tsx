import { useEffect, useRef } from "react";
import type { BookData } from "../Types/book";

type ModalBookDetailsProps = {
  book: BookData;
  onClose: () => void;
};

function ModalBookDetails({ book, onClose }: ModalBookDetailsProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchTerm = encodeURIComponent(`${book.title} ${book.isbn}`);
  const nationalBookstoreUrl = `https://www.nationalbookstore.com/search?q=${searchTerm}`;
  const fullyBookedUrl = `https://www.fullybookedonline.com/catalogsearch/result/?q=${searchTerm}`;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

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
              <dt className="font-medium text-slate-500 dark:text-slate-400">Price</dt>
              <dd>{book.price}</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500 dark:text-slate-400">ISBN</dt>
              <dd>{book.isbn}</dd>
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
