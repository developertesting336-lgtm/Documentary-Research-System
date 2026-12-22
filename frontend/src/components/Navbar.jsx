function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-border-warm bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center px-4 py-3 sm:px-6 sm:py-3.5 lg:px-8">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e85d2a] text-white shadow-sm">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path
                d="M6.5 7.5H17.5"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                d="M6.5 12H15"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                d="M6.5 16.5H11"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <span className="shrink-0 whitespace-nowrap text-base font-semibold tracking-tight text-ink sm:text-[17px]">
            Framewrite
          </span>
          <span
            className="hidden h-4 w-px shrink-0 bg-border-warm sm:inline-block"
            aria-hidden="true"
          />
          <span className="hidden truncate whitespace-nowrap text-sm text-ink-muted sm:inline">
            Documentary Studio
          </span>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
