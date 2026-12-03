// Sends signed-out visitors to the sign-in page for the paths listed below.
// This is a convenience, not the lock: every route still calls requireUser().
import { auth } from "@/lib/auth/server";

export default auth.middleware({ loginUrl: "/auth/sign-in" });

export const config = {
  matcher: ["/app/:path*"],
};
