'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import {
  GameState,
  BuildingId,
  getInitialState,
  saveGame,
  loadGame,
  resetGame,
} from '@/game/state';
import {
  tickResources,
  computePower,
  canUpgrade,
  startUpgrade,
  checkUpgradeCompletion,
} from '@/game/engine';
import { BUILDING_DEFS, BUILDING_ORDER } from '@/game/buildings';
import ResourceBar from '@/components/ResourceBar';
import VaultCoreCard from '@/components/VaultCoreCard';
import BuildingCard from '@/components/BuildingCard';
import TabBar, { type TabId } from '@/components/TabBar';
import PlaceholderScreen from '@/components/PlaceholderScreen';

const AUTOSAVE_INTERVAL_MS = 30_000;

export default function HomePage() {
  const [state, setState] = useState<GameState | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('outpost');
  const [scavengeFeedback, setScavengeFeedback] = useState(false);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const saveRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const feedbackTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const loaded = loadGame();
    setState(loaded ?? getInitialState());
  }, []);

  useEffect(() => {
    if (!state) return;

    tickRef.current = setInterval(() => {
      setState((prev) => {
        if (!prev) return prev;
        const newResources = tickResources(prev);
        const newPower = computePower(prev.buildings);
        let next: GameState = { ...prev, resources: newResources, power: newPower };

        const completed = checkUpgradeCompletion(next);
        if (completed !== next) {
          next = completed;
          saveGame(next);
        }

        return next;
      });
    }, 1000);

    saveRef.current = setInterval(() => {
      setState((prev) => {
        if (prev) saveGame(prev);
        return prev;
      });
    }, AUTOSAVE_INTERVAL_MS);

    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
      if (saveRef.current) clearInterval(saveRef.current);
    };
  }, [state !== null]);

  const handleScavenge = useCallback(() => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        resources: {
          ...prev.resources,
          scrap: prev.resources.scrap + 1 * prev.multipliers.scavengeMult,
        },
      };
    });
    setScavengeFeedback(true);
    if (feedbackTimeout.current) clearTimeout(feedbackTimeout.current);
    feedbackTimeout.current = setTimeout(() => setScavengeFeedback(false), 120);
  }, []);

  const handleUpgradeBuilding = useCallback((buildingId: BuildingId) => {
    setState((prev) => {
      if (!prev) return prev;

      const result = startUpgrade(prev, buildingId);
      if (!result) return prev;

      saveGame(result);
      return result;
    });
  }, []);

  if (!state) return null;

  return (
    <>
      <ResourceBar resources={state.resources} />

      <main
        style={{
          paddingTop: 'calc(52px + var(--safe-top))',
          paddingBottom: 'calc(var(--tab-bar-height) + var(--safe-bottom) + 12px)',
          paddingLeft: 'calc(12px + var(--safe-left))',
          paddingRight: 'calc(12px + var(--safe-right))',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          maxWidth: '480px',
          marginInline: 'auto',
          minHeight: '100dvh',
        }}
      >
        {activeTab === 'outpost' && (
          <>
            <VaultCoreCard
              level={state.buildings.vaultCore.level}
              power={state.power}
              resources={state.resources}
              upgradeCheck={canUpgrade(state, 'vaultCore')}
              activeUpgrade={state.activeUpgrade}
              onUpgrade={() => handleUpgradeBuilding('vaultCore')}
            />

            <button
              onClick={handleScavenge}
              style={{
                width: '100%',
                minHeight: '52px',
                background: scavengeFeedback
                  ? 'var(--color-accent)'
                  : 'var(--color-accent-dim)',
                color: '#111',
                fontWeight: 800,
                fontSize: '1.05rem',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                borderRadius: '8px',
                transition: 'background 0.1s, transform 0.08s',
                transform: scavengeFeedback ? 'scale(0.97)' : 'scale(1)',
              }}
            >
              &#x2692; Scavenge
            </button>

            {BUILDING_ORDER.map((id) => (
              <BuildingCard
                key={id}
                buildingId={id}
                def={BUILDING_DEFS[id]}
                level={state.buildings[id].level}
                resources={state.resources}
                outputMult={state.multipliers.outputMult}
                upgradeCheck={canUpgrade(state, id)}
                activeUpgrade={state.activeUpgrade}
                onUpgrade={() => handleUpgradeBuilding(id)}
              />
            ))}

            <button
              onClick={resetGame}
              style={{
                marginTop: '16px',
                padding: '10px',
                background: 'transparent',
                border: '1px solid var(--color-danger)',
                color: 'var(--color-danger)',
                fontSize: '0.75rem',
                borderRadius: '6px',
                minHeight: '44px',
                opacity: 0.7,
              }}
            >
              Reset Save (Dev)
            </button>
          </>
        )}

        {activeTab === 'research' && (
          <PlaceholderScreen
            title="Research"
            items={[
              'Survival Systems',
              'Warfare Doctrine',
              'Fortification Engineering',
            ]}
            subtitle="Research unlocks coming soon"
          />
        )}

        {activeTab === 'squads' && (
          <PlaceholderScreen
            title="Squads"
            text="Barracks Block required"
            subtitle="Train squads to increase your Power"
          />
        )}

        {activeTab === 'wasteland' && (
          <PlaceholderScreen
            title="Wasteland"
            text="Territories & banners coming soon"
            subtitle="Explore the ruins, claim resources, fight for control"
          />
        )}

        {activeTab === 'events' && (
          <PlaceholderScreen
            title="Events"
            text="Cult Night Raids and Banner Wars coming soon"
            subtitle="Survive limited-time challenges for rare rewards"
          />
        )}
      </main>

      <TabBar activeTab={activeTab} onTabChange={setActiveTab} />
    </>
  );
}
