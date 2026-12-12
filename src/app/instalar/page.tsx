import type { Metadata } from 'next';
import { InstallAppPage } from '@/features/install-app/InstallAppPage';

export const metadata: Metadata = {
  title: 'Instalar app — ¿Da para ir?',
  description:
    'Instalá ¿Da para ir? en tu celular como PWA liviana sin APK ni tiendas y compartí ubicaciones directamente desde WhatsApp en Android.',
};

export default function InstalarRoute() {
  return <InstallAppPage />;
}
