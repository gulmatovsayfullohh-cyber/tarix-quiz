const REQUIRED_SUPABASE_ENV = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
] as const;

export function getMissingSupabaseEnv(
  env: Record<string, string | undefined> = process.env
): string[] {
  const missing: string[] = REQUIRED_SUPABASE_ENV.filter((name) => {
    const value = env[name]?.trim();
    return !value || /placeholder/i.test(value);
  });
  if (env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY?.trim()) {
    missing.push(
      "NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY (remove it; service-role keys must be server-only)"
    );
  }
  return missing;
}
