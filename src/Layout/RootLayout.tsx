import { useEffect, useState } from "react";
import { Outlet } from "react-router";
import Header from "../Features/Components/Header";
import Footer from "../Features/Components/Footer";

const RootLayout = () => {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const savedTheme = window.localStorage.getItem("bookfinds-theme");
    return savedTheme
      ? savedTheme === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
    window.localStorage.setItem("bookfinds-theme", isDarkMode ? "dark" : "light");
  }, [isDarkMode]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950">
      <Header
        isDarkMode={isDarkMode}
        onThemeChange={() => setIsDarkMode((darkMode) => !darkMode)}
      />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default RootLayout;
