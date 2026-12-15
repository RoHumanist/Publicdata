import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "./providers";
import DevTools from "@/components/DevTools";

export const metadata: Metadata = {
  title: "청년 정책 큐레이터",
  description: "대학생, 창업하는 청년, 도전하는 청년에게 맞는 정책을 골라 드려요",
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
