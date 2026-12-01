import { useState } from "react";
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
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bookmarked = isBookmarked(book);

  async function handleClick() {
    if (authLoading) return;
    if (!session) {
      navigate("/login", { state: { from: location } });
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
    </div>
  );
}

export default BookmarkButton;
