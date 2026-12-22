import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  FileCode2,
  FileText,
} from "lucide-react";
import {
  copyScriptToClipboard,
  downloadScriptAsJson,
  downloadScriptAsTxt,
} from "../utils/exportScript";

function ExportButtons({ script }) {
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  async function handleCopy() {
    try {
      await copyScriptToClipboard(script);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-2.5">
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 shadow-2xs transition hover:border-indigo-300 hover:bg-indigo-50/40 sm:flex-initial sm:py-2"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-600" />
            <span className="text-emerald-700">Copied</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5 text-indigo-600" />
            <span>Copy script</span>
          </>
        )}
      </button>

      <div className="relative flex-1 sm:flex-initial" ref={menuRef}>
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-haspopup="menu"
          className="brand-gradient inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 transition hover:brightness-110 sm:w-auto sm:py-2"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export</span>
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>

        {open && (
          <div
            role="menu"
            className="absolute right-0 left-0 z-20 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl shadow-indigo-950/10 sm:left-auto sm:w-44"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                downloadScriptAsTxt(script);
                setOpen(false);
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-slate-800 transition hover:bg-indigo-50"
            >
              <FileText className="h-3.5 w-3.5 text-indigo-600" />
              <span>Download TXT</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                downloadScriptAsJson(script);
                setOpen(false);
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-slate-800 transition hover:bg-indigo-50"
            >
              <FileCode2 className="h-3.5 w-3.5 text-cyan-600" />
              <span>Download JSON</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default ExportButtons;
