import type { Metadata } from 'next';
import { TermsPage } from '@/features/legal/TermsPage';

export const metadata: Metadata = {
  title: 'Términos y privacidad — ¿Da para ir?',
  description:
    'Condiciones de uso, alcance orientativo del semáforo, frescura de señales (30 días / 72 horas) y anonimización bajo la Ley 25.326 en ¿Da para ir?.',
};

export default function TerminosRoute() {
  return <TermsPage />;
}
