/**
 * Serializes structured data for <script type="application/ld+json">. JSON.stringify does not escape "<",
 * so a title like "</script><script>…" would close the tag and run as HTML. < is still valid JSON.
 */
export function toJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
