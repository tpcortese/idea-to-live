// Neon Auth's own sign-in, sign-up and session endpoints.
import { auth } from "@/lib/auth/server";

type Ctx = { params: Promise<{ path: string[] }> };
const pass = (method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE") => (req: Request, ctx: Ctx) =>
  auth().handler()[method](req, ctx);

export const GET = pass("GET");
export const POST = pass("POST");
export const PUT = pass("PUT");
export const PATCH = pass("PATCH");
export const DELETE = pass("DELETE");
