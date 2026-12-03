// public: reports only that the site is up and which commit it runs. `npm run ship` reads it.
import { buildId } from "@/lib/build";

export async function GET() {
  return Response.json({ ok: true, build: buildId() });
}
