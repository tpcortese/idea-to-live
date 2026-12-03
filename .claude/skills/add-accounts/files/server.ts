// Neon Auth, server side. Server code only.
// Built on first use, so a build or a test needs no auth settings; a running
// server without them fails loudly on the first request that needs sign-in.
import { createNeonAuth } from "@neon/auth/next/server";

type Auth = ReturnType<typeof createNeonAuth>;
let instance: Auth | undefined;

export function auth(): Auth {
  if (!instance) {
    const baseUrl = process.env.NEON_AUTH_BASE_URL;
    const secret = process.env.NEON_AUTH_COOKIE_SECRET;
    if (!baseUrl || !secret) {
      throw new Error("NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET must be set in Vercel's environment variables.");
    }
    instance = createNeonAuth({ baseUrl, cookies: { secret } });
  }
  return instance;
}
