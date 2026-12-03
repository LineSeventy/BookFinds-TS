// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { BookData } from "../src/Features/Types/book";
import CardLayout from "../src/Features/Components/CardLayout";

vi.mock("../src/Features/Components/BookmarkButton", () => ({
  default: () => null,
}));
vi.mock("../src/Features/Components/ModalBookDetails", () => ({
  default: () => null,
}));

const book: BookData = {
  id: 1,
  title: "Test Book",
  stored_image_url: "",
  href: "https://example.com/book",
  author: "Test Author",
  price: 1234.5,
  isbn: "9780000000001",
  stock: true,
  description: "A book for testing.",
  source: "NBS-DB",
};

describe("CardLayout", () => {
  it("shows the formatted price and retailer listing link", () => {
    render(<CardLayout book={book} />);

    expect(screen.getByText("₱1,234.50")).toBeInTheDocument();

    const listingLink = screen.getByRole("link", { name: "View listing" });
    expect(listingLink).toHaveAttribute("href", book.href);
    expect(listingLink).toHaveAttribute("target", "_blank");
    expect(listingLink).toHaveAttribute("rel", "noopener noreferrer");
  });
});
