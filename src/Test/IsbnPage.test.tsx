// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import IsbnPage from "../Pages/IsbnPage";

const { mockFrom } = vi.hoisted(() => ({ mockFrom: vi.fn() }));

vi.mock("../Features/Components/BookmarkButton", () => ({
  default: () => null,
}));

vi.mock("../lib/supabaseClient", () => ({
  supabase: { from: mockFrom },
}));

describe("IsbnPage price comparison", () => {
  beforeEach(() => {
    mockFrom.mockImplementation((table: string) => ({
      select: () => ({
        ilike: () => ({
          abortSignal: async () => ({
            data: [
              {
                id: 1,
                isbn: "9780000000001",
                title: "Test Book",
                author: "Test Author",
                price: table === "NBS-DB" ? 100 : 150,
                updated_at: "2025-01-15T00:00:00.000Z",
              },
            ],
            error: null,
          }),
        }),
      }),
    }));
  });

  it("shows retailer names and the savings against the other store", async () => {
    render(
      <MemoryRouter initialEntries={["/books/9780000000001"]}>
        <Routes>
          <Route path="/books/:isbnNumber" element={<IsbnPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText("Lowest price")).toBeInTheDocument();
    expect(screen.getByText("National Book Store")).toBeInTheDocument();
    expect(screen.getByText("Fully Booked")).toBeInTheDocument();
    expect(screen.getAllByText(/Last updated/)).toHaveLength(2);
    expect(
      screen.getByText(/Save ₱50\.00 vs Fully Booked/),
    ).toBeInTheDocument();
    expect(screen.queryByText("NBS-DB")).not.toBeInTheDocument();
    expect(screen.queryByText("FullyBooked-Data")).not.toBeInTheDocument();
  });
});
