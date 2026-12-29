import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "System Awakening — Athletic Fitness, Nutrition & Sleep HUD",
  description:
    "Pelacak kebugaran atletis bergaya HUD manhwa: latihan, nutrisi, tidur, quest harian, rank hunter, dan Comeback Arc yang tidak menghukum.",
};

export const viewport: Viewport = {
  themeColor: "#090B0F",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
