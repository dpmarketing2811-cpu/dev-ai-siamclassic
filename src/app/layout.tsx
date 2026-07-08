import type { Metadata } from "next";
import { Sarabun } from "next/font/google";
import "./globals.css";

const sarabun = Sarabun({
  weight: ["300", "400", "500", "600", "700", "800"],
  subsets: ["thai", "latin"],
  variable: "--font-sarabun",
});

export const metadata: Metadata = {
  title: "DEV AI FOR SIAMCLASSIC",
  description: "ระบบพัฒนา AI สำหรับรวบรวม ตรวจสอบ และติดตามงานบัญชีประจำวัน ของบริษัท สยามคลาสสิค จำกัด",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className={`${sarabun.variable} h-full antialiased`}>
      <head>
        <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🧱</text></svg>" />
      </head>
      <body className="min-h-full flex flex-col font-sans bg-light-cream text-text-dark">
        {children}
      </body>
    </html>
  );
}
