import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Karachi Drift – 3D Arcade Racing",
  description:
    "A low-poly 3D arcade racing game set in Karachi. Drive Shahrah-e-Faisal, Clifton, Saddar and the Harbour, dodge rickshaws and buses, collect coins and drift your way to the top.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#05080f",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      {/* suppressHydrationWarning: browser extensions (e.g. ColorZilla) inject attributes into <body> before React hydrates */}
      <body className="h-full" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
