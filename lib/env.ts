/**
 * Ortam değişkeni tanımları. Gerçek değerler GitHub Actions Secrets ile
 * Vercel/Supabase ortam ayarlarında tutulur; depoda yalnızca adlar bulunur.
 */

export type EnvVarDefinition = {
  name: string;
  description: string;
  /** Yalnızca sunucuda okunmalı mı? NEXT_PUBLIC_ ile başlamayanlar için true. */
  serverOnly: boolean;
  required: boolean;
};

export const ENV_VARS: readonly EnvVarDefinition[] = [
  {
    name: "NEXT_PUBLIC_SUPABASE_URL",
    description: "Supabase proje adresi",
    serverOnly: false,
    required: true,
  },
  {
    name: "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    description: "Supabase herkese açık anahtar (RLS ile korunur)",
    serverOnly: false,
    required: true,
  },
  {
    name: "SUPABASE_SERVICE_ROLE_KEY",
    description: "Supabase servis anahtarı, yalnızca sunucuda",
    serverOnly: true,
    required: true,
  },
  {
    name: "TMDB_API_KEY",
    description: "TMDB film ve dizi API anahtarı",
    serverOnly: true,
    required: false,
  },
  {
    name: "IGDB_CLIENT_ID",
    description: "IGDB (Twitch) istemci kimliği",
    serverOnly: true,
    required: false,
  },
  {
    name: "IGDB_CLIENT_SECRET",
    description: "IGDB (Twitch) istemci sırrı",
    serverOnly: true,
    required: false,
  },
] as const;

/** Tanımlı ama değeri boş olan değişkenlerin adlarını döndürür. */
export function getMissingEnvVars(
  env: Record<string, string | undefined>,
  options: { requiredOnly?: boolean } = {},
): string[] {
  return ENV_VARS.filter((v) => !options.requiredOnly || v.required)
    .filter((v) => !env[v.name] || env[v.name]?.trim() === "")
    .map((v) => v.name);
}
