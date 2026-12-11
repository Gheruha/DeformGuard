import type { Metadata } from "next";
import { ThemeProvider } from "@/components/theme-provider";
import { AnalystProvider } from "@/components/investigations/auth-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "DeformGuard | Ground movement, clearer decisions", template: "%s | DeformGuard" },
  description: "A ROSPIN pilot for evidence-led infrastructure inspections in Umka, Serbia. Explore the foundation for dated satellite ground-motion observations and inspection priorities.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <ThemeProvider><AnalystProvider>
          <a href="#main-content" className="skip-link">Skip to content</a>
          {children}
        </AnalystProvider></ThemeProvider>
      </body>
    </html>
  );
}
