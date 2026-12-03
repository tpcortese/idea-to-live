/** The commit this build was made from. Vercel sets it; locally it is "dev". */
export function buildId(env: Record<string, string | undefined> = process.env): string {
  return env.VERCEL_GIT_COMMIT_SHA || "dev";
}
