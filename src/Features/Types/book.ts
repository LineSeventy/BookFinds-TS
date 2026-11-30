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
  source: "NBS-DB" | "FullyBooked-Data";
}
