type ErrorPageProps = {
  title?: string;
  message?: string;
  fullScreen?: boolean;
  className?: string;
  onRetry?: () => void;
  retryLabel?: string;
};

function ErrorPage({
  title = "Something went wrong",
  message = "We couldn't complete your request. Please try again.",
  fullScreen = true,
  className = "",
  onRetry,
  retryLabel = "Try again",
}: ErrorPageProps) {
  return (
    <main
      role="alert"
      aria-live="assertive"
      className={`flex ${
        fullScreen ? "min-h-screen" : "min-h-[50vh]"
      } items-center justify-center bg-gradient-to-br from-slate-50 via-rose-50 to-slate-100 px-6 py-12 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 ${className}`}
    >
      <div className="flex max-w-md flex-col items-center gap-4 rounded-2xl border border-white/80 bg-white/90 px-8 py-10 text-center shadow-lg shadow-slate-200/60 backdrop-blur dark:border-slate-700/80 dark:bg-slate-900/90 dark:shadow-black/30">
        <span
          aria-hidden="true"
          className="flex size-12 items-center justify-center rounded-full bg-rose-100 text-2xl font-semibold text-rose-700"
        >
          !
        </span>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">{title}</h1>
        <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">{message}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 rounded-lg bg-rose-700 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-rose-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
          >
            {retryLabel}
          </button>
        )}
      </div>
    </main>
  );
}

export default ErrorPage;