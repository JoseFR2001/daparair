import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import { ThemeProvider } from '@/features/theme/ThemeProvider';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: '--font-plus-jakarta-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
});

export const metadata: Metadata = {
  title: '¿Da para ir?',
  description:
    'Consulta el clima, incidentes recientes y fuentes públicas de cualquier zona antes de desplazarte.',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon.svg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${plusJakartaSans.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F7F8FA] font-sans text-[#0F172A] selection:bg-[#1D4ED8]/15 selection:text-[#1E40AF]">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
