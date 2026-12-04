export const BOOK_SOURCES = {
  nationalBookStore: "National Book Store",
  fullyBooked: "Fully Booked",
} as const;

export type BookSource = (typeof BOOK_SOURCES)[keyof typeof BOOK_SOURCES];

export interface BookData {
  id: number | string;
  title: string;
  stored_image_url: string;
  href: string;
  author: string;
  price: number | string | null;
  isbn: string;
  stock: boolean;
  description: string;
  source: BookSource;
}
