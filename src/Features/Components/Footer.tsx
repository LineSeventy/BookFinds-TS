type FooterLink = {
  label: string
  href: string
}

type FooterProps = {
  brandName?: string
  description?: string
  links?: FooterLink[]
  copyrightText?: string
}

function Footer({
  brandName = 'BookFinds',
  description = 'Discover your next favorite read with ease.',
  links = [
    { label: 'Home', href: '/' },
    { label: 'Profile', href: '/profile' },
    { label: 'About', href: '#' },
  ],
  copyrightText = '© 2026 BookFinds. All rights reserved.',
}: FooterProps) {
  return (
    <footer className="border-t border-slate-200 bg-slate-50/80 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-7 sm:px-6 sm:py-8 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{brandName}</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{description}</p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600 dark:text-slate-400">
          {links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="py-1 transition hover:text-slate-900 dark:hover:text-white"
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>

      <div className="border-t border-slate-200 px-4 py-4 text-center text-sm text-slate-500 sm:px-6 dark:border-slate-800 dark:text-slate-400">
        {copyrightText}
      </div>
    </footer>
  )
}

export default Footer
