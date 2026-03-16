import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Squadle — Multiplayer Word Game",
  description: "A multiplayer word guessing game for up to 4 players",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
