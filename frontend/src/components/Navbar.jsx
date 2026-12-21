function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-border-warm bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e85d2a] text-white shadow-sm">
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
          <span className="text-[17px] font-semibold tracking-tight text-ink">
            Framewrite
          </span>
          <span className="h-4 w-px bg-border-warm" aria-hidden="true" />
          <span className="text-sm text-ink-muted">Documentary Studio</span>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
