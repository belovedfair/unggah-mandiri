import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: "UMS Self-Upload — Universitas Muhammadiyah Surakarta",
  description: "Submit your thesis, book, article, or research report digitally through the UMS Self-Upload System. Fast, paperless, and secure academic document submission.",
  keywords: "UMS, thesis, self-upload, Universitas Muhammadiyah Surakarta, academic submission, skripsi",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
