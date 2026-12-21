import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AmplifyProvider } from '@/components/AmplifyProvider';
import { PublicShell } from '@/components/PublicShell';
import { SITE_CONFIG } from '@/lib/amplify';

export const metadata: Metadata = {
  title: `${SITE_CONFIG.appName}`,
  description: 'Discover, read, and publish stories.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/assets/img/favicon.svg',
    apple: '/apple-touch-icon.png',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: SITE_CONFIG.appName,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#ffffff',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" data-theme="light">
      <body>
        <AmplifyProvider>
          <PublicShell>{children}</PublicShell>
        </AmplifyProvider>
      </body>
    </html>
  );
}
