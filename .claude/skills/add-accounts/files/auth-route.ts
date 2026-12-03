// Neon Auth's own sign-in, sign-up and session endpoints.
import { auth } from "@/lib/auth/server";

export const { GET, POST, PUT, PATCH, DELETE } = auth.handler();
