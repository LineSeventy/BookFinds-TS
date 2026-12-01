export function normalizeIsbn(isbn: string): string {
  return isbn.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}

export function isbnSearchPattern(isbn: string): string {
  return `%${Array.from(normalizeIsbn(isbn)).join("%")}%`;
}
