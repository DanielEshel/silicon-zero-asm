import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import { Navbar } from '@/components/layout/Navbar';
import { ThemeProvider } from '@/components/layout/ThemeProvider';
import { StudyProvider } from '@/lib/store';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Certopology — Enterprise Networking Mastery & Live Topology Lab',
    template: '%s | Certopology',
  },
  description:
    'Deep protocol research, scoped certification assessments, and interactive IOS-XE / GNS3 topology labs for CCNP ENARSI 300-410 and enterprise networking engineers.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-[#FAFAFA] font-sans text-[#09090B] antialiased selection:bg-blue-600/15 selection:text-blue-700 dark:bg-[#09090B] dark:text-[#FAFAFA] dark:selection:bg-blue-500/25 dark:selection:text-blue-300">
        <ThemeProvider>
          <StudyProvider>
            <div className="flex min-h-screen flex-col">
              <Navbar />
              <main className="flex-1">{children}</main>
            </div>
          </StudyProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
