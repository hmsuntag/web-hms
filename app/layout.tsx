import { NavbarHMS } from "@/components/NavbarHMS";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="id">
        <body>{children}</body>
      </html>
    </ClerkProvider>
  );
}
