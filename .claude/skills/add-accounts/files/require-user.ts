// The front door of every private route and page.
//
//   const user = await requireUser();          // in a route handler
//   if (user instanceof Response) return user; // 401 when nobody is signed in
//
// `npm run check` fails any API route that neither calls requireUser() nor
// declares itself `// public:`. Signing in proves who someone is. It does not
// decide what they may see: every query for a user's data also filters by
// user.id (see the add-accounts skill, "Whose row is it").
import { auth } from "./server";

export type User = { id: string; email: string; name: string | null };

export async function currentUser(): Promise<User | null> {
  const { data: session } = await auth.getSession();
  const u = session?.user;
  return u ? { id: u.id, email: u.email, name: u.name ?? null } : null;
}

export async function requireUser(): Promise<User | Response> {
  const user = await currentUser();
  return user ?? Response.json({ error: "Sign in to continue." }, { status: 401 });
}
