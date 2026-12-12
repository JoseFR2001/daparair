'use client';

import { BotSimulator } from '@/features/bot-simulator/BotSimulator';
import { WorldMapExperience } from '@/features/world-map/WorldMapExperience';

export function DaParaIrApp() {
  return (
    <WorldMapExperience
      renderBot={({ currentLocation, onSelectLocation }) => (
        <BotSimulator
          currentLocation={currentLocation}
          onSelectLocation={onSelectLocation}
        />
      )}
    />
  );
}
