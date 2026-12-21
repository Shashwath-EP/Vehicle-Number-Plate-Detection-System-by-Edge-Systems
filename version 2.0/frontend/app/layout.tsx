import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Edge Systems | Vehicle Plate Recognition",
  description: "Detect vehicle number plates and read registration text from an image."
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
