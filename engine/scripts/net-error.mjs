// Turns a raw Node / npm / Remotion download failure into one clear message.
// Shared by plugin/scripts/init-workspace.mjs and engine/scripts/transcribe.mjs.
//
// Why this exists: a DNS failure ("getaddrinfo ENOTFOUND huggingface.co") used to reach the
// user as the last lines of a stack trace ("} } Node.js v22"), with no cause and no retry.

const NETWORK_CODES = [
  "ENOTFOUND", "EAI_AGAIN", "EAI_FAIL", "ETIMEDOUT", "ECONNRESET", "ECONNREFUSED",
  "EHOSTUNREACH", "ENETUNREACH", "EPROTO", "UND_ERR_CONNECT_TIMEOUT", "UND_ERR_SOCKET",
  "UNABLE_TO_VERIFY_LEAF_SIGNATURE", "SELF_SIGNED_CERT_IN_CHAIN", "DEPTH_ZERO_SELF_SIGNED_CERT",
  "CERT_HAS_EXPIRED", "ERR_TLS_CERT_ALTNAME_INVALID",
];

const DNS_CODES = new Set(["ENOTFOUND", "EAI_AGAIN", "EAI_FAIL"]);
const CERT_CODES = new Set([
  "UNABLE_TO_VERIFY_LEAF_SIGNATURE", "SELF_SIGNED_CERT_IN_CHAIN", "DEPTH_ZERO_SELF_SIGNED_CERT",
  "CERT_HAS_EXPIRED", "ERR_TLS_CERT_ALTNAME_INVALID",
]);

// Mirrors people can point to when one host is blocked on their network.
const HINTS = {
  "huggingface.co": "The speech model comes from huggingface.co. If it is blocked on this network, set a mirror and run the step again: HF_ENDPOINT=https://hf-mirror.com",
  "remotion.media": "Remotion's render browser comes from remotion.media. Try again on another network or with a different DNS.",
  "registry.npmjs.org": "npm packages come from registry.npmjs.org. If you use a company or school network, ask for the npm registry to be allowed.",
};

/**
 * @param {string} text  stderr / error text (the whole thing, not just the last lines)
 * @returns {null | { kind: "dns"|"cert"|"network", code: string, host: string|null, message: string }}
 *          null when the text is not a network problem.
 */
export function explainNetworkError(text) {
  const t = String(text ?? "");
  const code = NETWORK_CODES.find((c) => t.includes(c)) ?? (/fetch failed/.test(t) ? "FETCH_FAILED" : null);
  if (!code) return null;

  const host =
    t.match(/hostname:\s*['"]([^'"]+)['"]/)?.[1] ??
    t.match(/getaddrinfo\s+\w+\s+([A-Za-z0-9.-]+)/)?.[1] ??
    t.match(/(?:ETIMEDOUT|ECONNRESET|ECONNREFUSED)\s+([A-Za-z0-9.-]+)/)?.[1] ??
    t.match(/https?:\/\/([A-Za-z0-9.-]+)/)?.[1] ??
    null;

  const kind = DNS_CODES.has(code) ? "dns" : CERT_CODES.has(code) ? "cert" : "network";
  const where = host ? `"${host}"` : "a download site";
  let message;
  if (kind === "dns") {
    message =
      `DNS error: this computer could not find ${where} (${code}). Nothing is wrong with the plugin. ` +
      `The internet is off, or the DNS of this network cannot resolve that site (common with some ISPs, VPNs and filtered DNS). ` +
      `Fix: check the connection, turn a VPN on or off, or set the DNS to 1.1.1.1 / 8.8.8.8; then run the same step again. ` +
      `To test every site at once: node init-workspace.mjs net.`;
  } else if (kind === "cert") {
    message =
      `Certificate error while reaching ${where} (${code}). A proxy, antivirus or school/company network is rewriting the connection. ` +
      `Fix: try another network, or pause the HTTPS scanning of the antivirus, then run the step again.`;
  } else {
    message =
      `Network error while reaching ${where} (${code}). The connection dropped or timed out. ` +
      `Fix: check the connection and run the same step again (finished downloads are kept).`;
  }
  if (host && HINTS[host]) message += " " + HINTS[host];
  return { kind, code, host, message };
}

/** Last useful lines of an error text: prefers lines that say "Error", never bare "} }" lines. */
export function tailOfError(text, n = 4) {
  const lines = String(text ?? "").split("\n").map((l) => l.trim()).filter((l) => l && !/^[}\])]+,?$/.test(l) && !/^Node\.js v/.test(l));
  const errs = lines.filter((l) => /error|failed|cannot|not found|ERR_/i.test(l));
  return (errs.length ? errs : lines).slice(-n).join(" | ");
}

/** Blocking sleep, so the synchronous installer can wait between tries. */
export function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}
