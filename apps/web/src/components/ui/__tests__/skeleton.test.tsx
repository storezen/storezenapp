import { render } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { Skeleton, ProductCardSkeleton, ProductGridSkeleton } from "../skeleton";

describe("Skeleton", () => {
  it("renders with aria-hidden", () => {
    const { container } = render(<Skeleton className="h-4 w-24" />);
    const el = container.firstChild as HTMLElement;
    expect(el).toHaveAttribute("aria-hidden", "true");
    expect(el.className).toContain("animate-pulse");
  });
});

describe("ProductCardSkeleton", () => {
  it("renders card structure", () => {
    const { container } = render(<ProductCardSkeleton />);
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
  });
});

describe("ProductGridSkeleton", () => {
  it("renders correct count", () => {
    const { container } = render(<ProductGridSkeleton count={4} />);
    expect(container.firstChild?.childNodes.length).toBe(4);
  });
});
