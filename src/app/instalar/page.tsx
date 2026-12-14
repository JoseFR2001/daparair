import type { Metadata } from 'next';
import { InstallAppPage } from '@/features/install-app/InstallAppPage';

export const metadata: Metadata = {
  title: 'Instalar app',
  description:
    'Descarga DaParaIr.apk en Android para abrir ubicaciones directo desde WhatsApp o agrega ¿Da para ir? en iPhone desde Safari en 2 toques.',
};

export default function InstalarRoute() {
  return <InstallAppPage />;
}
