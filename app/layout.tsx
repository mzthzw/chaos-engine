import type { Metadata } from "next";
import { Press_Start_2P, VT323 } from "next/font/google";
import AmbientBackground from "@/components/ui/AmbientBackground";
import SoundToggle from "@/components/ui/SoundToggle";
import "./globals.css";

const pressStart = Press_Start_2P({
  variable: "--font-press-start",
  subsets: ["latin"],
  weight: "400",
});

const vt323 = VT323({
  variable: "--font-vt323",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "CHAOS ENGINE",
  description:
    "Submit your idea. Watch it break. An open-source stress-tester for ideas, decisions, and arguments.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${pressStart.variable} ${vt323.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-body relative">
        <AmbientBackground />
        <div className="relative flex-1 flex flex-col" style={{ zIndex: 1 }}>
          {children}
        </div>
        <SoundToggle />
      </body>
    </html>
  );
}
