import type { Metadata } from 'next';
import { HowItWorksPage } from '@/features/how-it-works/HowItWorksPage';

export const metadata: Metadata = {
  title: 'Cómo funciona — ¿Da para ir?',
  description:
    'Conocé cómo ¿Da para ir? cruza hexágonos H3, clima en vivo, diarios locales y arquitectura serverless en AWS para evaluar cualquier zona antes de salir.',
};

export default function ComoFuncionaRoute() {
  return <HowItWorksPage />;
}
