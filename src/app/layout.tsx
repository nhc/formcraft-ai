import type { Metadata } from "next";
import {
  ClerkProvider,
  SignedIn,
  SignedOut,
  SignInButton,
  SignUpButton,
  UserButton,
} from "@clerk/nextjs";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeToggle } from "./ThemeToggle";
import { DrumIcon } from "lucide-react";
import Link from "next/link";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ),
  title: {
    default: "FormCraft AI – Instant AI Form Builder",
    template: "%s | FormCraft AI",
  },
  description:
    "Describe a form in plain English and get a working, shareable form in seconds.",
  keywords: ["AI form builder", "form generator", "Next.js", "Vercel AI SDK"],
  openGraph: {
    title: "FormCraft AI – Instant AI Form Builder",
    description:
      "Describe a form in plain English and get a working, shareable form in seconds.",
    url: "/",
    siteName: "FormCraft AI",
    images: [
      {
        url: "/vercel.svg",
        width: 1200,
        height: 630,
        alt: "FormCraft AI",
      },
    ],
    locale: "en_GB",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "FormCraft AI – Instant AI Form Builder",
    description:
      "Describe a form in plain English and get a working, shareable form in seconds.",
    images: ["/vercel.svg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en">
        <body
          className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        >
          <header className="h-16 p-4 border-b flex items-center justify-between">
            <div className="font-medium flex items-center gap-2">
              <Link href="/" className="flex items-center gap-2">
                <DrumIcon className="w-8 h-8" /> FormCraft.ai
              </Link>
            </div>
            <div className="flex items-center gap-2">
              <SignedIn>
                <Link href="/dashboard">Dashboard</Link>
              </SignedIn>
            </div>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <SignedOut>
                <div className="border rounded-md p-2">
                  <SignInButton />
                </div>
                <div className="border rounded-md p-2">
                  <SignUpButton />
                </div>
              </SignedOut>
              <SignedIn>
                <UserButton />
              </SignedIn>
            </div>
          </header>
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
