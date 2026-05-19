import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { TagInput } from "../TagInput";

describe("TagInput", () => {
  it("renders input with placeholder", () => {
    render(<TagInput value="" onChange={() => {}} suggestions={[]} />);
    expect(screen.getByRole("combobox")).toBeInTheDocument();
  });

  it("calls onChange on input", () => {
    const onChange = vi.fn();
    render(<TagInput value="" onChange={onChange} suggestions={[]} />);
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "hello" } });
    expect(onChange).toHaveBeenCalledWith("hello");
  });

  it("shows suggestions", () => {
    render(<TagInput value="" onChange={() => {}} suggestions={["apple", "banana"]} />);
    fireEvent.focus(screen.getByRole("combobox"));
    expect(screen.getByText(/tip:/i)).toBeInTheDocument();
  });

  it("hides suggestions on blur", () => {
    render(<TagInput value="" onChange={() => {}} suggestions={["apple"]} />);
    const input = screen.getByRole("combobox");
    fireEvent.focus(input);
    fireEvent.blur(input);
    expect(screen.queryByText(/tip:/i)).not.toBeInTheDocument();
  });
});
