import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// vitest globals kapalı olduğundan DOM temizliğini elle bağlıyoruz.
afterEach(() => {
  cleanup();
});
