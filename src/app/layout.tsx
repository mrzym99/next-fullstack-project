// src/app/layout.tsx
import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";

import ThemeProvider from "@/components/layout/ThemeProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "full-stack-project", template: "%s · full-stack-project" },
  description: "一个用来练手的 Next.js 站点。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
