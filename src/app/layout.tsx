import type { Metadata } from 'next';
import { Inter, Bebas_Neue, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const bebas = Bebas_Neue({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

const mono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Stage 99 — The Sitcom Multiverse 3D',
  description:
    'Walkable photorealistic 3D replicas of The Office, Friends, New Girl, Brooklyn Nine-Nine (2-floor Precinct & Jail), The Big Bang Theory, and How I Met Your Mother (MacLaren’s Pub, Ted’s Apt 4C & Barney’s Fortress).',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${bebas.variable} ${mono.variable}`}>
      <body className="antialiased overflow-hidden bg-[#09090d] text-white select-none">
        {children}
      </body>
    </html>
  );
}
