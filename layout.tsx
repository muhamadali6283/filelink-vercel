import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FileLink — Upload & Share",
  description: "Upload foto, video, dan dokumen lalu bagikan melalui link.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}
