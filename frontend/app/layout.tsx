import type { Metadata } from "next";
import { Fira_Sans, Fira_Code } from "next/font/google";
import { Sidebar } from "@/components/sidebar";
import "./globals.css";

const firaSans = Fira_Sans({
  variable: "--font-fira-sans",
  subsets: ["latin", "latin-ext"],
  weight: ["300", "400", "500", "600", "700"],
});

const firaCode = Fira_Code({
  variable: "--font-fira-code",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "CheapFlights - Tanie loty do Bangkoku",
  description: "Monitor tanich lotów z Polski, Europy i Skandynawii do Bangkoku",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pl" className={`${firaSans.variable} ${firaCode.variable} h-full`}>
      <body className="min-h-full flex bg-background text-foreground antialiased">
        <Sidebar />
        <main className="flex-1 min-h-screen lg:ml-0 px-6 py-8 lg:px-10 lg:py-10 max-w-[1280px]">
          {children}
        </main>
      </body>
    </html>
  );
}
