import "@fontsource-variable/inter";
import "@fontsource-variable/newsreader/opsz.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

const title = "SurePath: ask for a lower rate now, or fix your credit first?",
  description =
    "SurePath tells a home loan borrower whether to ask for a lower interest rate today, or improve their credit first.";

export const metadata: Metadata = {
  metadataBase: new URL("http://127.0.0.1:3177"),
  title: { default: title, template: "%s · SurePath" },
  description,
  openGraph: { title, description, siteName: "SurePath", type: "website" },
  twitter: { card: "summary_large_image", title, description },
};
export const viewport: Viewport = {
  themeColor: "#111110",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
