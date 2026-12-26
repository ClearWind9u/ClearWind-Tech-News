/** localStorage that never throws: with storage blocked or full, choices live in memory until the page is closed. */
export function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStored(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Nothing to do: the caller keeps the value in memory.
  }
}
