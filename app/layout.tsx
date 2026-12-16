import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Valle Salud | Portal de seguros",
  description: "Portal ficticio de seguros de salud para practicar QA funcional.",
  robots: { index: false, follow: false },
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es-CL"><body>{children}</body></html>;
}
