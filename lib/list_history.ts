/** How far to go in the browser history to reach the nearest earlier visit of the front page, or null. */
export function stepsToList(urls: ReadonlyArray<string | null>, currentIndex: number): number | null {
  for (let index = currentIndex - 1; index >= 0; index--) {
    const url = urls[index];
    if (url && new URL(url).pathname === '/') return index - currentIndex;
  }
  return null;
}

/** Part of the Navigation API used here; TypeScript's DOM types do not have it yet. */
interface NavigationHistory {
  entries: () => Array<{ url: string | null }>;
  currentEntry: { index: number } | null;
}

/** Steps back to the list this reader came from; null when they did not come from it. */
export function stepsBackToList(): number | null {
  const { navigation } = window as Window & { navigation?: NavigationHistory };
  if (navigation) return stepsToList(navigation.entries().map((entry) => entry.url), navigation.currentEntry?.index ?? 0);
  // Older browsers: a document first loaded at another address means the reader moved here inside the site.
  const [load] = performance.getEntriesByType('navigation');
  return load && new URL(load.name).pathname !== window.location.pathname ? -1 : null;
}
