const DOMAIN_REGEX =
  /^([a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;

const PRIVATE_HOST_REGEX =
  /\.(local|localhost|internal|home|lan|test)$/i;

const DANGEROUS_PROTOCOL_REGEX = /^(javascript|data|vbscript|file|blob|ftp):/i;

/**
 * Generates a 32-character lowercase hex job ID.
 */
export function generateJobId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replaceAll("-", "");
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function isValidJobId(jobId) {
  return typeof jobId === "string" && /^[a-f0-9]{32}$/i.test(jobId.trim());
}

/**
 * Classifies user input as either a website URL or a plain text topic.
 * - Valid domains without a protocol get "https://" prepended.
 * - Plain text topics (English or Hindi) NEVER get "https://" prepended.
 */
export function classifyDocumentaryInput(rawInput) {
  const trimmed = String(rawInput || "").trim();

  if (!trimmed) {
    throw new Error("Please enter a name, topic, or website URL.");
  }

  if (trimmed.length > 2048) {
    throw new Error("Input is too long. Please keep it under 2048 characters.");
  }

  if (DANGEROUS_PROTOCOL_REGEX.test(trimmed)) {
    throw new Error("Enter a valid public topic or HTTPS website URL.");
  }

  // Explicit HTTP/HTTPS URL
  if (/^https?:\/\//i.test(trimmed)) {
    let parsed;
    try {
      parsed = new URL(trimmed);
    } catch {
      throw new Error("Please enter a valid website URL or plain topic.");
    }

    if (
      (parsed.protocol !== "https:" && parsed.protocol !== "http:") ||
      parsed.username ||
      parsed.password ||
      !DOMAIN_REGEX.test(parsed.hostname) ||
      PRIVATE_HOST_REGEX.test(parsed.hostname)
    ) {
      throw new Error("Enter a valid public website URL.");
    }

    if (parsed.protocol === "http:") {
      parsed.protocol = "https:";
    }
    parsed.hash = "";

    return {
      kind: "url",
      value: parsed.href,
      domain: parsed.hostname.replace(/^www\./i, ""),
      raw: trimmed,
    };
  }

  // Domain without protocol (must contain no whitespace and have a valid domain + TLD)
  const hasWhitespace = /\s/.test(trimmed);
  if (!hasWhitespace && trimmed.includes(".")) {
    const candidate = `https://${trimmed}`;
    try {
      const parsed = new URL(candidate);
      if (
        parsed.protocol === "https:" &&
        !parsed.username &&
        !parsed.password &&
        !parsed.port &&
        DOMAIN_REGEX.test(parsed.hostname) &&
        !PRIVATE_HOST_REGEX.test(parsed.hostname)
      ) {
        parsed.hash = "";
        return {
          kind: "url",
          value: parsed.href,
          domain: parsed.hostname.replace(/^www\./i, ""),
          raw: trimmed,
        };
      }
    } catch {
      // Fall through to plain topic
    }
  }

  // Plain text topic (supports English, Hindi/Devanagari, numbers, hyphens, etc.)
  return {
    kind: "topic",
    value: trimmed,
    domain: "",
    raw: trimmed,
  };
}
