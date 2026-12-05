import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ESP32 Hardware Showcase Hub | 3D Spatial Studio',
  description:
    'Interactive 3D ESP32 hardware showcase with bidirectional wire-to-code sync, schematic pinout tables, and clean downloadable firmware.',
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
