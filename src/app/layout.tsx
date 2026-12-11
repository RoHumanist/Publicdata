import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "./providers";
import DevTools from "@/components/DevTools";

export const metadata: Metadata = {
  title: "청약알리미",
  description: "관심사와 조건에 맞는 청년 혜택을 골라 드려요",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body className="min-h-dvh">
        <Providers>
          <DevTools />
          <div className="mx-auto max-w-lg min-h-dvh bg-white">
            {children}
          </div>
        </Providers>
      </body>
    </html>
  );
}
