import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

describe("Button", () => {
  it("içeriği ve varsayılan type=button değerini çizer", () => {
    render(<Button>Kaydet</Button>);
    const button = screen.getByRole("button", { name: "Kaydet" });
    expect(button).toHaveAttribute("type", "button");
  });
});

describe("ThemeToggle", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
  });

  it("koyu temayı uygular ve saklar", () => {
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole("radio", { name: "Koyu" }));
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(localStorage.getItem("theme")).toBe("dark");
  });

  it("sistem temasına dönünce tercihi temizler", () => {
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole("radio", { name: "Açık" }));
    fireEvent.click(screen.getByRole("radio", { name: "Sistem" }));
    expect(document.documentElement).not.toHaveAttribute("data-theme");
    expect(localStorage.getItem("theme")).toBeNull();
  });
});
