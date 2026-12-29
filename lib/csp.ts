/**
 * The CSP is the code-level half of the photo-privacy promise: the browser itself
 * refuses connections, form posts and image beacons to any other origin.
 * Next.js needs inline scripts for static hydration; dev additionally needs eval.
 */
export function contentSecurityPolicy(isDev: boolean): string[] {
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    `connect-src 'self'${isDev ? " ws:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ];
}
