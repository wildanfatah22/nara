const DEFAULT_API_BASE_URL = 'http://localhost:8080/api/v1';

/**
 * Extracts hostname from Expo Metro scriptURL or Expo Constants hostUri
 * (e.g. "http://192.168.0.156:8081/index.bundle", "exp://10.241.142.18:8081", or "10.241.142.18:8081").
 */
export function extractHostFromScriptUrl(scriptUrl?: string | null): string | null {
  if (!scriptUrl || typeof scriptUrl !== 'string') {
    return null;
  }
  const trimmed = scriptUrl.trim();
  if (!trimmed || trimmed.startsWith('/') || /^file:/i.test(trimmed)) {
    return null;
  }

  const withSchemeMatch = trimmed.match(/^(?:https?|exps?):\/\/(\[[^\]]+\]|[^/:?#]+)/i);
  if (withSchemeMatch?.[1]) {
    const host = withSchemeMatch[1];
    return host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;
  }

  // Bare host or host:port from Constants.expoConfig?.hostUri / debuggerHost (e.g. "10.241.142.18:8081")
  if (!trimmed.includes('://')) {
    const bareMatch = trimmed.match(/^(\[[^\]]+\]|[^/:?#]+)(?::\d+)?(?:\/.*)?$/);
    if (bareMatch?.[1]) {
      const host = bareMatch[1];
      return host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;
    }
  }

  return null;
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
