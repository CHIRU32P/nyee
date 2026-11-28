import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NYEE — AI-Powered Retail Shop Management",
  description: "Smart SaaS platform for Indian apparel, saree & textile shops by ZYRO Solutions",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body
        className="min-h-full"
        style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif' }}
      >
        {children}
      </body>
    </html>
  );
}
