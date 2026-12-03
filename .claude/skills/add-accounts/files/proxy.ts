// Sends signed-out visitors to the sign-in page for the paths listed below.
// This is a convenience, not the lock: every private route is built with withUser().
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth/server";

export default function proxy(request: NextRequest) {
  return auth().middleware({ loginUrl: "/auth/sign-in" })(request);
}

export const config = {
  matcher: ["/app/:path*"],
};
