import type { Metadata, Viewport } from "next";
import { Archivo, Atkinson_Hyperlegible } from "next/font/google";
import "./globals.css";

// Archivo for headings: sturdy, like harbour signage. Atkinson Hyperlegible for text: easy to read on small screens.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  display: "swap",
});

const atkinson = Atkinson_Hyperlegible({
  variable: "--font-atkinson",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Harbour Café (demo ordering site)",
    template: "%s | Harbour Café demo",
  },
  description:
    "A demo café ordering site by Brian Dela Dogbe: live menu and stock, a bag on your phone, and a checkout where the database sets every price.",
};

export const viewport: Viewport = {
  themeColor: "#0f3d4c",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} ${atkinson.variable} h-full`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
