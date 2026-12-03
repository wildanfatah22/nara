const DEFAULT_API_BASE_URL = 'http://localhost:8080/api/v1';

/**
 * Extracts hostname from Expo Metro scriptURL (e.g. "http://192.168.0.156:8081/index.bundle" -> "192.168.0.156").
 */
export function extractHostFromScriptUrl(scriptUrl?: string | null): string | null {
  if (!scriptUrl || typeof scriptUrl !== 'string') {
    return null;
  }
  const match = scriptUrl.trim().match(/^https?:\/\/\[?([^\]/:]+)\]?/i);
  if (!match?.[1]) {
    return null;
  }
  return match[1];
}

/**
 * Resolves the API base URL cleanly:
 * - Explicit URL (other than "auto") is used as-is.
 * - "auto" or empty resolves dynamically from Metro scriptURL host when running in Expo Go / Dev Client,
 *   avoiding "Koneksi terputus" errors across Wi-Fi / hotspot switches.
 */
export function resolveApiBaseUrl(
  configuredUrl?: string | null,
  metroScriptUrl?: string | null,
  backendPort = 8080
): string {
  const trimmed = configuredUrl?.trim() ?? '';
  if (trimmed.length > 0 && trimmed.toLowerCase() !== 'auto') {
    return trimmed.replace(/\/+$/, '');
  }
  const metroHost = extractHostFromScriptUrl(metroScriptUrl);
  if (metroHost) {
    return `http://${metroHost}:${backendPort}/api/v1`;
  }
  return DEFAULT_API_BASE_URL;
}

/**
 * Generates a short correlation ID for X-Request-Id header tracing.
 */
export function createRequestId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36).slice(-6);
  return `mob_${ts}${rand}`;
}
