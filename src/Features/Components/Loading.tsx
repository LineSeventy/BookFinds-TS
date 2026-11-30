type LoadingProps = {
  message?: string;
  fullScreen?: boolean;
  className?: string;
};

const Loading = ({
  message = "Loading...",
  fullScreen = true,
  className = "",
}: LoadingProps) => {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`flex ${
        fullScreen ? "min-h-screen" : "min-h-[50vh]"
      } items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 px-6 py-12 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 ${className}`}
    >
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-white/80 bg-white/80 px-10 py-8 shadow-lg shadow-slate-200/60 backdrop-blur dark:border-slate-700/80 dark:bg-slate-900/80 dark:shadow-black/30">
        <span
          aria-hidden="true"
          className="size-11 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600 motion-reduce:animate-none"
        />
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{message}</p>
      </div>
    </div>
  );
};

export default Loading;
