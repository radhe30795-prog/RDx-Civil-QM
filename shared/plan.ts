/** Free vs Pro plan. Free: gradation + compaction tests. Pro: everything else. */
export const FREE_TEST_CODES = [
  "AGG-SIEVE", // Gradation (all presets, PMGSY + MoRTH)
  "SOIL-GSA",  // Soil grain size analysis
  "SOIL-SP",   // Standard Proctor compaction
  "SOIL-MP",   // Modified Proctor compaction
  "SOIL-SR",   // Field dry density — sand replacement
  "SOIL-CC",   // Field dry density — core cutter
] as const;

export function isFreeTest(code: string): boolean {
  return (FREE_TEST_CODES as readonly string[]).includes(code);
}

export function isProUser(user: { role?: string; plan?: string } | null | undefined): boolean {
  return !!user && (user.role === "admin" || user.plan === "pro");
}

export const PRO_PRICE = { monthly: 399, yearly: 2999 };
