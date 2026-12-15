import { describe, expect, it } from "vitest";
import { cn } from "@/lib/cn";
import { ENV_VARS, getMissingEnvVars } from "@/lib/env";
import { MEDIA_TYPES, isMediaType } from "@/types/media";

describe("cn", () => {
  it("koşullu sınıfları birleştirir", () => {
    expect(cn("a", false && "b", "c")).toBe("a c");
  });
});

describe("getMissingEnvVars", () => {
  it("boş ve eksik değişkenleri bildirir", () => {
    const missing = getMissingEnvVars({ TMDB_API_KEY: "  " });
    expect(missing).toContain("TMDB_API_KEY");
    expect(missing).toContain("IGDB_CLIENT_ID");
  });

  it("dolu değişkenleri eksik saymaz", () => {
    const env = Object.fromEntries(ENV_VARS.map((v) => [v.name, "x"]));
    expect(getMissingEnvVars(env)).toEqual([]);
  });

  it("requiredOnly ile isteğe bağlı değişkenleri atlar", () => {
    const missing = getMissingEnvVars({}, { requiredOnly: true });
    expect(missing).toContain("NEXT_PUBLIC_SUPABASE_URL");
    expect(missing).not.toContain("TMDB_API_KEY");
  });
});

describe("isMediaType", () => {
  it("geçerli türleri tanır", () => {
    for (const type of MEDIA_TYPES) expect(isMediaType(type)).toBe(true);
  });

  it("geçersiz değeri reddeder", () => {
    expect(isMediaType("book")).toBe(false);
  });
});
