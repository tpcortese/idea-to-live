// Who is signed in, and the wrapper every private API route is built with.
//
//   export const GET = withUser(async (req, user) => { ... });
//
// A handler made this way cannot run for a signed-out caller, and cannot
// forget to look: it only receives a user when there is one. `npm run check`
// fails any API route that is neither built with withUser() nor declared
// `// public:`.
//
// Signing in proves who someone is. It does not decide what they may see:
// every query for a person's data also filters by user.id
// (see the add-accounts skill, "Whose row is it").
import { connection } from "next/server";
import { auth } from "./server";

export type User = { id: string; email: string; name: string | null };

/** For pages and layouts: the signed-in user, or null. */
export async function currentUser(): Promise<User | null> {
  // Wait for a real request: there is no signed-in user at build time.
  await connection();
  const { data: session } = await auth().getSession();
  const u = session?.user;
  return u ? { id: u.id, email: u.email, name: u.name ?? null } : null;
}

type Handler<C> = (req: Request, user: User, ctx: C) => Response | Promise<Response>;

/** For API routes: runs the handler only for a signed-in caller; otherwise 401. */
export function withUser<C = unknown>(handler: Handler<C>) {
  return async (req: Request, ctx: C): Promise<Response> => {
    const user = await currentUser();
    if (!user) return Response.json({ error: "Sign in to continue." }, { status: 401 });
    return handler(req, user, ctx);
  };
}
