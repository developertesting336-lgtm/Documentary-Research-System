import { useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Database,
  ExternalLink,
  FileText,
  Globe,
  Hash,
  Link2,
  ListTree,
  RefreshCw,
} from "lucide-react";
import { fetchScrapes } from "../services/scriptApi";

function extractScrapedFields(script) {
  const raw = script?.rawResponse || {};
  const nested =
    raw.scraped_data ||
    raw.scrape_data ||
    raw.research_data ||
    raw.research ||
    raw.source_data ||
    raw.data?.scraped_data ||
    raw.data?.research ||
    raw.data ||
    {};

  const title =
    raw.website_title ||
    nested.title ||
    raw.meta?.title ||
    script?.title ||
    "";

  const description =
    nested.description ||
    nested.meta?.description ||
    raw.meta?.description ||
    raw.summary ||
    script?.summary ||
    "";

  const headings = Array.isArray(nested.headings)
    ? nested.headings
        .map((h) => (typeof h === "string" ? h : h?.text || ""))
        .filter(Boolean)
    : Array.isArray(raw.headings)
      ? raw.headings
          .map((h) => (typeof h === "string" ? h : h?.text || ""))
          .filter(Boolean)
      : [];

  const paragraphs = Array.isArray(nested.paragraphs)
    ? nested.paragraphs.filter((p) => typeof p === "string" && p.trim())
    : Array.isArray(raw.paragraphs)
      ? raw.paragraphs.filter((p) => typeof p === "string" && p.trim())
      : [];

  const links = Array.isArray(script?.researchSources) && script.researchSources.length > 0
    ? script.researchSources
        .filter((s) => s.url)
        .map((s) => ({
          text: s.title || s.url,
          href: s.url,
        }))
    : Array.isArray(nested.links)
      ? nested.links
          .map((l) =>
            typeof l === "string"
              ? { text: l, href: l }
              : { text: l?.text || l?.href || "", href: l?.href || l?.url || "" }
          )
          .filter((l) => l.href)
      : Array.isArray(raw.links)
        ? raw.links
            .map((l) =>
              typeof l === "string"
                ? { text: l, href: l }
                : {
                    text: l?.text || l?.href || "",
                    href: l?.href || l?.url || "",
                  }
            )
            .filter((l) => l.href)
        : [];

  const sourceRefs = (script?.scenes || [])
    .flatMap((scene) =>
      Array.isArray(scene.sourceReferences) ? scene.sourceReferences : []
    )
    .filter(Boolean);

  const uniqueRefs = Array.from(
    new Set(
      sourceRefs.map((ref) =>
        typeof ref === "string" ? ref : ref?.url || ref?.text || JSON.stringify(ref)
      )
    )
  );

  const cleanText =
    nested.clean_text ||
    nested.text ||
    nested.content ||
    raw.scraped_text ||
    raw.clean_text ||
    raw.text ||
    "";

  return {
    title,
    description,
    headings,
    paragraphs,
    links,
    uniqueRefs,
    cleanText: typeof cleanText === "string" ? cleanText.trim() : "",
    raw,
  };
}

function ScrapedDataSection({ script }) {
  const [showRawJson, setShowRawJson] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  const [savedRecords, setSavedRecords] = useState(null);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [recordsError, setRecordsError] = useState("");

  const extracted = extractScrapedFields(script);
  const jsonPayload =
    script?.rawResponse && Object.keys(script.rawResponse).length > 0
      ? script.rawResponse
      : {
          title: script?.title,
          sourceUrl: script?.sourceUrl,
          domain: script?.domain,
          summary: script?.summary,
          method: script?.method || "example",
          totalScenes: script?.scenes?.length || 0,
          wordCount: script?.wordCount || 0,
        };

  async function handleCopyJson() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(jsonPayload, null, 2));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2000);
    } catch {
      setCopiedJson(false);
    }
  }

  async function handleLoadSavedScrapes() {
    setLoadingRecords(true);
    setRecordsError("");
    try {
      const response = await fetchScrapes({ limit: 8 });
      const items =
        response?.items ||
        response?.records ||
        response?.data ||
        response?.scrapes ||
        (Array.isArray(response) ? response : []);
      setSavedRecords(Array.isArray(items) ? items : []);
    } catch (err) {
      setRecordsError(
        err?.response?.data?.error ||
          err?.message ||
          "Could not load saved scrape records."
      );
    } finally {
      setLoadingRecords(false);
    }
  }

  const isTopicMode = script?.inputType === "topic" && !script?.sourceUrl;

  const metadataItems = [
    ...(script?.topic
      ? [{ label: "Topic", value: script.topic }]
      : []),
    { label: "Source URL", value: script?.sourceUrl || "N/A (topic-based research)" },
    { label: "Domain", value: script?.domain || "Multi-source web research" },
    { label: "Pipeline", value: script?.method || "Example draft" },
    { label: "Status", value: script?.status || (script?.isExample ? "example" : "generated") },
    { label: "Language", value: script?.language || "English" },
    {
      label: "Research ID",
      value: script?.id || "Not provided",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Overview / Metadata Card */}
      <div className="rounded-2xl border border-border-warm bg-white p-5 shadow-2xs sm:p-7">
        <div className="flex flex-col justify-between gap-3 border-b border-border-warm pb-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-terracotta">
              {isTopicMode ? "Topic Research Source" : "Research Source"}
            </p>
            <h3 className="mt-1 font-serif text-xl text-ink sm:text-2xl">
              {isTopicMode ? "Research Data & Sources" : "Scraped Website Data"}
            </h3>
          </div>

          {script?.sourceUrl && (
            <a
              href={script.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-border-warm bg-cream px-3 py-1.5 text-xs font-medium text-ink transition hover:border-[#d6cfc5]"
            >
              <Globe className="h-3.5 w-3.5 text-terracotta" />
              <span>Open source</span>
              <ExternalLink className="h-3 w-3 text-ink-subtle" />
            </a>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {metadataItems.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-border-warm bg-cream/70 px-3.5 py-3"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-subtle">
                {item.label}
              </p>
              <p className="mt-1 break-all text-xs font-medium text-ink">
                {item.value}
              </p>
            </div>
          ))}
        </div>

        {extracted.description && (
          <div className="mt-4 rounded-xl border border-border-warm bg-cream/50 p-4">
            <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
              <FileText className="h-3.5 w-3.5 text-terracotta" />
              <span>Extracted Summary / Meta Description</span>
            </p>
            <p className="break-words text-sm leading-7 text-[#3b3631]">
              {extracted.description}
            </p>
          </div>
        )}

        {Array.isArray(script?.warnings) && script.warnings.length > 0 && (
          <div className="mt-4 rounded-xl border border-[#f0d8b8] bg-[#fdf7ee] p-4">
            <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#9c5a14]">
              <AlertCircle className="h-3.5 w-3.5" />
              <span>Pipeline Warnings</span>
            </p>
            <ul className="list-disc space-y-1 pl-5 text-xs text-[#7c4d19]">
              {script.warnings.map((warning, idx) => (
                <li key={idx}>
                  {typeof warning === "string"
                    ? warning
                    : warning?.message || JSON.stringify(warning)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Extracted Headings / Paragraphs / Text / References */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Headings & Scene Source References */}
        <div className="rounded-2xl border border-border-warm bg-white p-5 shadow-2xs sm:p-6">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-ink-muted">
              <ListTree className="h-3.5 w-3.5 text-terracotta" />
              <span>Headings &amp; References</span>
            </h4>
            <span className="rounded-full bg-[#f1eee8] px-2 py-0.5 text-[11px] font-medium text-ink-muted">
              {extracted.headings.length || extracted.uniqueRefs.length || script?.scenes?.length || 0}
            </span>
          </div>

          {extracted.headings.length > 0 ? (
            <ul className="space-y-2">
              {extracted.headings.slice(0, 14).map((heading, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-lg border border-border-warm/80 bg-cream/60 px-3 py-2 text-xs text-[#3b3631]"
                >
                  <Hash className="mt-0.5 h-3 w-3 shrink-0 text-terracotta" />
                  <span className="break-words">{heading}</span>
                </li>
              ))}
            </ul>
          ) : extracted.uniqueRefs.length > 0 ? (
            <ul className="space-y-2">
              {extracted.uniqueRefs.slice(0, 14).map((ref, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 rounded-lg border border-border-warm/80 bg-cream/60 px-3 py-2 text-xs text-[#3b3631]"
                >
                  <Link2 className="mt-0.5 h-3 w-3 shrink-0 text-terracotta" />
                  <span className="break-all">{ref}</span>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="space-y-2">
              {(script?.scenes || []).map((scene) => (
                <li
                  key={scene.sceneNumber}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border-warm/80 bg-cream/60 px-3 py-2 text-xs text-[#3b3631]"
                >
                  <span className="truncate font-medium">
                    {String(scene.sceneNumber).padStart(2, "0")}. {scene.title}
                  </span>
                  <span className="shrink-0 tabular-nums text-[11px] text-ink-subtle">
                    {scene.wordCount || 0} words
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Extracted Paragraphs / Clean Text / Links */}
        <div className="rounded-2xl border border-border-warm bg-white p-5 shadow-2xs sm:p-6">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-ink-muted">
              <Database className="h-3.5 w-3.5 text-terracotta" />
              <span>
                {extracted.paragraphs.length > 0
                  ? "Extracted Paragraphs"
                  : extracted.links.length > 0
                    ? "Discovered Links"
                    : "Extracted Content"}
              </span>
            </h4>
          </div>

          {extracted.paragraphs.length > 0 ? (
            <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
              {extracted.paragraphs.slice(0, 10).map((paragraph, idx) => (
                <p
                  key={idx}
                  className="rounded-lg border border-border-warm/80 bg-cream/60 px-3.5 py-2.5 text-xs leading-6 text-[#3b3631]"
                >
                  {paragraph}
                </p>
              ))}
            </div>
          ) : extracted.cleanText ? (
            <p className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-lg border border-border-warm/80 bg-cream/60 px-3.5 py-3 text-xs leading-6 text-[#3b3631]">
              {extracted.cleanText.slice(0, 2000)}
              {extracted.cleanText.length > 2000 ? "..." : ""}
            </p>
          ) : extracted.links.length > 0 ? (
            <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {extracted.links.slice(0, 15).map((link, idx) => (
                <li key={idx}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-2 rounded-lg border border-border-warm/80 bg-cream/60 px-3 py-2 text-xs text-ink transition hover:border-terracotta-border hover:text-terracotta"
                  >
                    <span className="truncate">{link.text || link.href}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 text-ink-subtle" />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-lg border border-dashed border-border-warm bg-cream/50 px-4 py-6 text-center text-xs leading-6 text-ink-muted">
              Full raw HTML paragraphs weren&apos;t returned separately by the
              workflow—open the <strong>Raw JSON Payload</strong> below to
              inspect every field returned by n8n, or load saved scrape records
              from the backend.
            </p>
          )}
        </div>
      </div>

      {/* Collapsible Raw JSON Viewer */}
      <div className="overflow-hidden rounded-2xl border border-border-warm bg-white shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
          <button
            type="button"
            onClick={() => setShowRawJson((prev) => !prev)}
            className="inline-flex items-center gap-2 text-xs font-semibold text-ink transition hover:text-terracotta"
          >
            <Code2 className="h-4 w-4 text-terracotta" />
            <span>Raw JSON Payload</span>
            {showRawJson ? (
              <ChevronUp className="h-3.5 w-3.5 text-ink-subtle" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-ink-subtle" />
            )}
          </button>

          <button
            type="button"
            onClick={handleCopyJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-warm bg-cream px-3 py-1.5 text-[11px] font-medium text-ink transition hover:border-[#d6cfc5]"
          >
            {copiedJson ? (
              <>
                <Check className="h-3 w-3 text-emerald-600" />
                <span className="text-emerald-700">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3 text-ink-muted" />
                <span>Copy JSON</span>
              </>
            )}
          </button>
        </div>

        {showRawJson && (
          <pre className="max-h-96 overflow-auto border-t border-border-warm bg-[#1e1c1a] p-4 text-[11px] leading-relaxed text-[#f1ece4]">
            {JSON.stringify(jsonPayload, null, 2)}
          </pre>
        )}
      </div>

      {/* Saved Scrape Records from Backend */}
      <div className="rounded-2xl border border-border-warm bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-muted">
              Saved Scrape History
            </h4>
            <p className="mt-0.5 text-xs text-ink-subtle">
              Fetch recent scraped records stored in the backend API.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLoadSavedScrapes}
            disabled={loadingRecords}
            className="inline-flex items-center gap-2 rounded-lg border border-border-warm bg-cream px-3.5 py-2 text-xs font-medium text-ink transition hover:border-[#d6cfc5] disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-terracotta ${loadingRecords ? "animate-spin" : ""}`}
            />
            <span>
              {loadingRecords
                ? "Loading..."
                : savedRecords
                  ? "Refresh records"
                  : "Load saved scrapes"}
            </span>
          </button>
        </div>

        {recordsError && (
          <p className="mt-3 rounded-lg border border-[#efc4bc] bg-[#fdf2f0] px-3.5 py-2.5 text-xs text-[#9c3b30]">
            {recordsError}
          </p>
        )}

        {savedRecords && savedRecords.length === 0 && !recordsError && (
          <p className="mt-3 rounded-lg border border-dashed border-border-warm bg-cream/50 px-4 py-4 text-center text-xs text-ink-muted">
            No saved scrape records found.
          </p>
        )}

        {savedRecords && savedRecords.length > 0 && (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {savedRecords.map((item, idx) => {
              const itemUrl = item.url || item.source_url || item.data?.url || "";
              const itemTitle =
                item.title || item.data?.title || itemUrl || `Record ${idx + 1}`;
              return (
                <div
                  key={item.id || item.json_file || idx}
                  className="rounded-xl border border-border-warm bg-cream/60 p-3.5"
                >
                  <p className="truncate text-xs font-semibold text-ink">
                    {itemTitle}
                  </p>
                  {itemUrl && (
                    <a
                      href={itemUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex max-w-full items-center gap-1 truncate text-[11px] text-terracotta hover:underline"
                    >
                      <span className="truncate">{itemUrl}</span>
                      <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                    </a>
                  )}
                  {(item.scraped_at || item.createdAt || item.created_at) && (
                    <p className="mt-1 text-[10px] text-ink-subtle">
                      {new Date(
                        item.scraped_at || item.createdAt || item.created_at
                      ).toLocaleString()}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default ScrapedDataSection;
