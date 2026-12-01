import { useId, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useAuth } from "../Auth/Auth-Context";
import { useBookmarks } from "../Hooks/useBookmarks";
import type { BookData } from "../Types/book";

type BookmarkButtonProps = {
  book: BookData;
};

function BookmarkButton({ book }: BookmarkButtonProps) {
  const { session, loading: authLoading } = useAuth();
  const { isBookmarked, loading, toggleBookmark } = useBookmarks();
  const navigate = useNavigate();
  const location = useLocation();
  const loginPromptId = useId();
  const loginDialogRef = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bookmarked = isBookmarked(book);

  async function handleClick() {
    if (authLoading) return;
    if (!session) {
      loginDialogRef.current?.showModal();
      return;
    }

    setPending(true);
    setError(null);
    try {
      await toggleBookmark(book);
    } catch (toggleError: unknown) {
      setError(
        toggleError instanceof Error
          ? toggleError.message
          : "Unable to update saved bookmarks.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        aria-pressed={bookmarked}
        onClick={() => void handleClick()}
        disabled={authLoading || loading || pending}
        className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
      >
        {pending ? "Saving..." : bookmarked ? "Remove bookmark" : "Bookmark"}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">
          Could not update bookmark: {error}
        </p>
      )}
      <dialog
        ref={loginDialogRef}
        role="alertdialog"
        aria-labelledby={`${loginPromptId}-title`}
        aria-describedby={`${loginPromptId}-description`}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            event.currentTarget.close();
          }
        }}
        className="m-auto w-[min(26rem,calc(100%-2rem))] rounded-2xl bg-white p-6 text-slate-900 shadow-2xl backdrop:bg-slate-950/50 dark:bg-slate-900 dark:text-slate-100"
      >
        <h2 id={`${loginPromptId}-title`} className="text-lg font-semibold">
          Log in to bookmark
        </h2>
        <p
          id={`${loginPromptId}-description`}
          className="mt-2 text-sm text-slate-600 dark:text-slate-400"
        >
          Please log in to save this book to your bookmarks.
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => loginDialogRef.current?.close()}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              navigate("/login", { state: { from: location } });
              loginDialogRef.current?.close();
            }}
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
          >
            Log in
          </button>
        </div>
      </dialog>
    </div>
  );
}

export default BookmarkButton;
