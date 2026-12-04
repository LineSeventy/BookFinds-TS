import { BOOK_SOURCES, type BookSource } from "../Features/Types/book";

export function parseNumericPrice(
  price: number | string | null | undefined,
): number | null {
  if (price === null || price === undefined || price === "") return null;
  const parsed =
    typeof price === "number"
      ? price
      : Number(String(price).replace(/[^\d.-]/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatPhpPrice(
  price: number | string | null | undefined,
): string {
  const numericPrice = parseNumericPrice(price);
  if (numericPrice === null) {
    return price === null || price === undefined || price === ""
      ? "Price not listed"
      : String(price);
  }

  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(numericPrice);
}

export function cheapestOffer(
  nbsPrice: number | null,
  fullyBookedPrice: number | null,
): BookSource | null {
  if (nbsPrice === null || fullyBookedPrice === null || nbsPrice === fullyBookedPrice) {
    return null;
  }

  return nbsPrice < fullyBookedPrice
    ? BOOK_SOURCES.nationalBookStore
    : BOOK_SOURCES.fullyBooked;
}
