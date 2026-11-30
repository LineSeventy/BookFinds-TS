function About() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          About BookFinds
        </h1>
        <p className="mt-4 text-lg leading-8 text-slate-600 dark:text-slate-400">
          BookFinds helps you discover books and compare listings. Browse books,
          search by title, author, or ISBN, save favorites, and view details
          including description, availability, and prices.
        </p>

        <section className="mt-10">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            What you can do
          </h2>
          <ul className="mt-4 list-inside list-disc space-y-2 text-slate-600 dark:text-slate-400">
            <li>Browse and search book listings.</li>
            <li>Compare prices from NBS and Fully Booked when listings are available.</li>
            <li>Bookmark books to revisit them later on this device.</li>
            <li>Create an account and access your profile.</li>
          </ul>
        </section>

        <section className="mt-10">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Built with
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400">
            BookFinds is built with React, TypeScript, Vite, React Router,
            Supabase, and Tailwind CSS.
          </p>
        </section>
      </main>
    </div>
  );
}

export default About;