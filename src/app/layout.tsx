import type { Metadata } from 'next';
import './globals.css';

const SITE_URL = 'https://esp32-hardware-hub.bakainusuke.workers.dev';
const OG_IMAGE_URL = `${SITE_URL}/og-preview.png`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: '3D ESP32 Hardware Hub — Interactive Wiring & Firmware',
  description:
    'Interactive 3D wiring, GPIO simulation, pinouts, and C++ firmware (ESP-NOW, Matter) for ESP32 smart home builds.',
  openGraph: {
    type: 'website',
    url: `${SITE_URL}/`,
    title: '3D ESP32 Hardware Hub — Interactive Wiring & Firmware',
    description:
      'Interactive 3D wiring, GPIO simulation, pinouts, and C++ firmware (ESP-NOW, Matter) for ESP32 smart home builds.',
    images: [
      {
        url: OG_IMAGE_URL,
        width: 1200,
        height: 630,
        alt: '3D ESP32 Hardware Hub — Interactive Wiring & Firmware',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: '3D ESP32 Hardware Hub — Interactive Wiring & Firmware',
    description:
      'Interactive 3D wiring, GPIO simulation, pinouts, and C++ firmware (ESP-NOW, Matter) for ESP32 smart home builds.',
    images: [OG_IMAGE_URL],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-[#EEF2F7] text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
