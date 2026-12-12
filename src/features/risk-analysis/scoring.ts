import type { RiskLevel } from './types';

export function scoreToRiskLevel(score: number): RiskLevel {
  if (score >= 65) {
    return 'HIGH';
  }
  if (score >= 35) {
    return 'MODERATE';
  }
  return 'LOW';
}
