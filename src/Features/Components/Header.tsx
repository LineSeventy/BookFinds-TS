import { useState } from "react";
import { Link } from "react-router";
import SearchModal from "./searchModal";

type HeaderProps = {
  isDarkMode: boolean;
  onThemeChange: () => void;
};

function Header({ isDarkMode, onThemeChange }: HeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  return (
    <>
      <header className="w-full border-b border-gray-200 bg-white/80 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-y-3 px-4 py-3 sm:px-6 sm:py-4">
          <Link
            to="/"
            className="order-1 text-xl font-semibold tracking-tight text-gray-900 dark:text-slate-100"
          >
            BookFinds
          </Link>

          <div className="order-2 flex items-center gap-2 md:order-3">
            <button
              type="button"
              onClick={() => {
                setIsMenuOpen(false);
                setIsSearchOpen(true);
              }}
              aria-label="Search books"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-700 px-3 text-sm font-medium text-white transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="size-4"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>
              <span className="sr-only sm:not-sr-only">Search</span>
            </button>

            <button
              type="button"
              onClick={onThemeChange}
              aria-label={`Switch to ${isDarkMode ? "light" : "dark"} mode`}
              className="rounded-full border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 transition hover:bg-gray-100 sm:px-4 sm:text-sm dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {isDarkMode ? "Light mode" : "Dark mode"}
            </button>

            <button
              type="button"
              className="inline-flex size-10 items-center justify-center rounded-lg border border-gray-300 text-gray-700 transition hover:bg-gray-100 md:hidden dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={isMenuOpen}
              aria-controls="primary-navigation"
              onClick={() => setIsMenuOpen((menuOpen) => !menuOpen)}
            >
              <span className="sr-only">
                {isMenuOpen ? "Close menu" : "Open menu"}
              </span>
              <span aria-hidden="true" className="flex flex-col gap-1">
                <span className="h-0.5 w-5 bg-current" />
                <span className="h-0.5 w-5 bg-current" />
                <span className="h-0.5 w-5 bg-current" />
              </span>
            </button>
          </div>

          <nav
            id="primary-navigation"
            aria-label="Main navigation"
            className={`${isMenuOpen ? "flex" : "hidden"} order-3 w-full flex-col gap-1 border-t border-gray-200 pt-2 md:order-2 md:flex md:w-auto md:flex-row md:items-center md:gap-5 md:border-0 md:pt-0 dark:border-slate-800`}
          >
            {[
              { label: "Profile", to: "/Profile" },
              { label: "Books", to: "/Books" },
              { label: "Bookmark", to: "/bookmark" },
              { label: "About", to: "/about" },
            ].map(({ label, to }) => (
              <Link
                key={label}
                to={to}
                onClick={() => setIsMenuOpen(false)}
                className="rounded-md px-2 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100 hover:text-gray-900 md:px-0 md:py-1 md:hover:bg-transparent dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white md:dark:hover:bg-transparent"
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      {isSearchOpen && <SearchModal onClose={() => setIsSearchOpen(false)} />}
    </>
  );
}

export default Header;
