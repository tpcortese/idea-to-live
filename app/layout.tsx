import type { Metadata } from "next";
import { buildId } from "@/lib/build";
import "./globals.css";

export const metadata: Metadata = {
  title: "Your app starts here",
  description: "A new app, built one small slice at a time.",
  other: { "build-id": buildId() },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
