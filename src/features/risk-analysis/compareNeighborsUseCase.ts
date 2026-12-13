import {
  type AnalyzeZoneUseCase,
  NonLandLocationError,
} from './analyzeZoneUseCase';
import {
  getNeighborH3Cells,
  h3ToBoundary,
  h3ToCenter,
  isValidH3Cell,
} from './h3Utils';
import type { RiskReader } from './ports';
import {
  CompareNeighborsResponseSchema,
  type CompareNeighborsRequest,
  type CompareNeighborsResponse,
  type NeighborHex,
} from './types';

export interface CompareNeighborsDependencies {
  repository: RiskReader;
  analyzeZoneUseCase: Pick<AnalyzeZoneUseCase, 'execute'>;
}

export class CompareNeighborsUseCase {
  private readonly repository: RiskReader;
  private readonly analyzeZoneUseCase: Pick<AnalyzeZoneUseCase, 'execute'>;

  constructor(deps: CompareNeighborsDependencies) {
    this.repository = deps.repository;
    this.analyzeZoneUseCase = deps.analyzeZoneUseCase;
  }

  async execute(
    request: CompareNeighborsRequest,
  ): Promise<CompareNeighborsResponse> {
    const { h3Index } = request;
    if (!isValidH3Cell(h3Index)) {
      throw new RangeError('El índice H3 proporcionado no es válido.');
    }

    const neighborIds = getNeighborH3Cells(h3Index);
    const cachedMap = await this.repository.getManyByH3Indices(neighborIds);

    const results = await Promise.all(
      neighborIds.map(
        async (
          id,
        ): Promise<{
          neighbor: NeighborHex;
          status: 'cached' | 'analyzed' | 'skipped';
        }> => {
          const center = h3ToCenter(id);
          const boundary = h3ToBoundary(id);
          const cached = cachedMap.get(id);

          if (cached) {
            return {
              status: 'cached',
              neighbor: {
                h3Index: id,
                lat: center.lat,
                lng: center.lng,
                boundary,
                riskLevel: cached.riskLevel,
                riskScore: cached.riskScore,
                neighborhood: cached.neighborhood || cached.city,
              },
            };
          }

          try {
            const analyzed = await this.analyzeZoneUseCase.execute({
              lat: center.lat,
              lng: center.lng,
            });

            return {
              status: 'analyzed',
              neighbor: {
                h3Index: id,
                lat: center.lat,
                lng: center.lng,
                boundary,
                riskLevel: analyzed.record.riskLevel,
                riskScore: analyzed.record.riskScore,
                neighborhood:
                  analyzed.record.neighborhood || analyzed.record.city,
              },
            };
          } catch (neighborError) {
            if (neighborError instanceof NonLandLocationError) {
              return {
                status: 'skipped',
                neighbor: {
                  h3Index: id,
                  lat: center.lat,
                  lng: center.lng,
                  boundary,
                },
              };
            }
            throw neighborError;
          }
        },
      ),
    );

    const neighbors = results.map((item) => item.neighbor);
    const cachedCount = results.filter((item) => item.status === 'cached').length;
    const analyzedCount = results.filter(
      (item) => item.status === 'analyzed',
    ).length;

    return CompareNeighborsResponseSchema.parse({
      neighbors,
      analyzedCount,
      cachedCount,
    });
  }
}
