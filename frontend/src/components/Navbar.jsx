import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";

const NAV_LINKS = [
  { id: "generator", href: "#generator", label: "Generator" },
  { id: "studio", href: "#studio", label: "Studio" },
  { id: "how-it-works", href: "#how-it-works", label: "How it works" },
  { id: "what-we-provide", href: "#what-we-provide", label: "What we provide" },
];

function Navbar() {
  const [activeId, setActiveId] = useState("generator");

  useEffect(() => {
    const sections = NAV_LINKS.map((link) =>
      document.getElementById(link.id)
    ).filter(Boolean);

    if (!sections.length) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-20% 0px -60% 0px", threshold: [0.1, 0.4, 0.7] }
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  function handleNavClick(event, id) {
    event.preventDefault();
    setActiveId(id);
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      window.history.replaceState(null, "", `#${id}`);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
      <div className="flex w-full items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-10 xl:px-12">
        <a
          href="#generator"
          onClick={(e) => handleNavClick(e, "generator")}
          className="group flex min-w-0 items-center gap-2.5 sm:gap-3"
        >
          <div className="brand-gradient flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-md shadow-indigo-500/25 transition-transform duration-300 group-hover:scale-105">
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
          <span className="shrink-0 whitespace-nowrap text-base font-bold tracking-tight text-slate-900 sm:text-[18px]">
            Framewrite
          </span>
          <span
            className="hidden h-4 w-px shrink-0 bg-slate-200 sm:inline-block"
            aria-hidden="true"
          />
          <span className="hidden truncate whitespace-nowrap text-sm font-medium text-slate-500 sm:inline">
            AI Documentary Studio
          </span>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 rounded-full border border-slate-200/80 bg-slate-50/80 p-1 md:flex"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeId === link.id;
            return (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.id)}
                className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 lg:text-[13px] ${
                  isActive
                    ? "bg-white text-indigo-700 shadow-xs ring-1 ring-indigo-100"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        <a
          href="#generator"
          onClick={(e) => handleNavClick(e, "generator")}
          className="brand-gradient inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 transition hover:brightness-110 sm:px-4"
        >
          <span>New script</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>
    </header>
  );
}

export default Navbar;
