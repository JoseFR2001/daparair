export type ZoneStatus = 'safe' | 'caution' | 'avoid';

export interface PreviewHexCell {
  id: string;
  label: string;
  score: number;
  status: ZoneStatus;
  verdict: string;
  weatherNote: string;
  contextNote: string;
  cx: number;
  cy: number;
  isCenter?: boolean;
}

export interface FlowStep {
  number: string;
  title: string;
  description: string;
  highlight: string;
}

export interface ArchitectureService {
  id: string;
  name: string;
  role: string;
  detail: string;
  lane: 'read' | 'ingest';
}

export interface StatusStyle {
  fill: string;
  fillActive: string;
  stroke: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  dot: string;
}

export const STATUS_STYLES: Record<ZoneStatus, StatusStyle> = {
  safe: {
    fill: '#ECFDF5',
    fillActive: '#D1FAE5',
    stroke: '#0F766E',
    badgeBg: 'bg-[#ECFDF5]',
    badgeText: 'text-[#0F766E]',
    badgeBorder: 'border-[#99F6E4]',
    dot: 'bg-[#0F766E]',
  },
  caution: {
    fill: '#FFFBEB',
    fillActive: '#FEF3C7',
    stroke: '#B45309',
    badgeBg: 'bg-[#FFFBEB]',
    badgeText: 'text-[#B45309]',
    badgeBorder: 'border-[#FDE68A]',
    dot: 'bg-[#B45309]',
  },
  avoid: {
    fill: '#FFF1F2',
    fillActive: '#FFE4E6',
    stroke: '#BE123C',
    badgeBg: 'bg-[#FFF1F2]',
    badgeText: 'text-[#BE123C]',
    badgeBorder: 'border-[#FECDD3]',
    dot: 'bg-[#BE123C]',
  },
};

export const STATUS_STYLES_DARK: Record<ZoneStatus, StatusStyle> = {
  safe: {
    fill: '#064E3B',
    fillActive: '#065F46',
    stroke: '#34D399',
    badgeBg: 'bg-[#064E3B]',
    badgeText: 'text-[#34D399]',
    badgeBorder: 'border-[#065F46]',
    dot: 'bg-[#34D399]',
  },
  caution: {
    fill: '#451A03',
    fillActive: '#78350F',
    stroke: '#FBBF24',
    badgeBg: 'bg-[#451A03]',
    badgeText: 'text-[#FBBF24]',
    badgeBorder: 'border-[#78350F]',
    dot: 'bg-[#FBBF24]',
  },
  avoid: {
    fill: '#4C0519',
    fillActive: '#881337',
    stroke: '#FB7185',
    badgeBg: 'bg-[#4C0519]',
    badgeText: 'text-[#FB7185]',
    badgeBorder: 'border-[#881337]',
    dot: 'bg-[#FB7185]',
  },
};

export const PREVIEW_HEX_CELLS: PreviewHexCell[] = [
  {
    id: 'center',
    label: 'Palermo Soho',
    score: 18,
    status: 'safe',
    verdict: 'Da para ir',
    weatherNote: '21 °C, despejado y buena visibilidad',
    contextNote: 'Sin incidentes recientes en prensa local ni alertas vecinales.',
    cx: 170,
    cy: 150,
    isCenter: true,
  },
  {
    id: 'n1',
    label: 'Villa Crespo Norte',
    score: 22,
    status: 'safe',
    verdict: 'Da para ir',
    weatherNote: '21 °C, viento leve',
    contextNote: 'Tránsito fluido en avenidas principales.',
    cx: 170,
    cy: 68,
  },
  {
    id: 'n2',
    label: 'Palermo Hollywood',
    score: 16,
    status: 'safe',
    verdict: 'Da para ir',
    weatherNote: '21 °C, cielo despejado',
    contextNote: 'Movimiento normal y sin reportes activos.',
    cx: 241,
    cy: 109,
  },
  {
    id: 'n3',
    label: 'Av. Santa Fe y Scalabrini',
    score: 48,
    status: 'caution',
    verdict: 'Ir con cuidado',
    weatherNote: '21 °C, llovizna aislada prevista',
    contextNote: 'Corte parcial por obra vial reportado hace 40 minutos.',
    cx: 241,
    cy: 191,
  },
  {
    id: 'n4',
    label: 'Almagro Oeste',
    score: 24,
    status: 'safe',
    verdict: 'Da para ir',
    weatherNote: '20 °C, seco',
    contextNote: 'Circulación habitual sin novedades críticas.',
    cx: 170,
    cy: 232,
  },
  {
    id: 'n5',
    label: 'Estación Dorrego',
    score: 74,
    status: 'avoid',
    verdict: 'Mejor evitar',
    weatherNote: '20 °C, ráfagas moderadas',
    contextNote: 'Concentración y desvíos confirmados en fuentes locales.',
    cx: 99,
    cy: 191,
  },
  {
    id: 'n6',
    label: 'Chacarita Sur',
    score: 19,
    status: 'safe',
    verdict: 'Da para ir',
    weatherNote: '21 °C, despejado',
    contextNote: 'Zona estable según últimas lecturas.',
    cx: 99,
    cy: 109,
  },
];

export const HOW_IT_WORKS_STEPS: FlowStep[] = [
  {
    number: '1',
    title: 'Compartí desde WhatsApp o pegá un link',
    description:
      'Enviá una ubicación directo a la app instalada (PWA), pegá un enlace corto de Google Maps o tocá cualquier punto en el globo 3D.',
    highlight: 'Sin crear cuenta',
  },
  {
    number: '2',
    title: 'Cruce por hexágono H3',
    description:
      'Ubicamos el destino en su celda H3 y cruzamos clima en vivo (Open-Meteo), prensa local y reportes anónimos junto con los 6 vecinos.',
    highlight: 'Fuentes siempre visibles',
  },
  {
    number: '3',
    title: 'Salí directo con tu app',
    description:
      'Cuando confirmás la zona, tocás Cómo ir y pasás al instante a Google Maps, Uber o Waze con las coordenadas listas.',
    highlight: 'Un solo toque',
  },
];

export const ARCHITECTURE_NOTES = {
  readLatency: '< 100 ms',
  resolution: 'Resolución H3 nivel 8 (~0,7 km² por zona)',
  compliance: 'Anonimización y cumplimiento Ley 25.326',
};
