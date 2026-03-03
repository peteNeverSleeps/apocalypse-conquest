'use client';

import { ResourceId, ActiveUpgrade } from '@/game/state';
import { BUILDING_DEFS, RESOURCE_LABELS } from '@/game/buildings';
import { getUpgradeCost, formatCountdown, type UpgradeCheck } from '@/game/engine';
import styles from './VaultCoreCard.module.css';

interface VaultCoreCardProps {
  level: number;
  power: number;
  resources: Record<ResourceId, number>;
  upgradeCheck: UpgradeCheck;
  activeUpgrade: ActiveUpgrade | null;
  onUpgrade: () => void;
}

export default function VaultCoreCard({
  level,
  power,
  resources,
  upgradeCheck,
  activeUpgrade,
  onUpgrade,
}: VaultCoreCardProps) {
  const def = BUILDING_DEFS.vaultCore;
  const cost = getUpgradeCost(def, level);
  const costEntries = Object.entries(cost) as [ResourceId, number][];

  let timerPanel: React.ReactNode = null;

  if (activeUpgrade) {
    const upgradingDef = BUILDING_DEFS[activeUpgrade.buildingId];
    const now = Date.now();
    const remainingMs = Math.max(0, activeUpgrade.endTime - now);
    const elapsedSec = (activeUpgrade.durationSec * 1000 - remainingMs) / 1000;
    const percent = Math.min(100, (elapsedSec / activeUpgrade.durationSec) * 100);

    timerPanel = (
      <div className={styles.timerPanel}>
        <div className={styles.timerLabel}>Upgrade In Progress</div>
        <div className={styles.timerBuilding}>
          {upgradingDef.name}
          <span className={styles.timerCountdown}>{formatCountdown(remainingMs)}</span>
        </div>
        <div className={styles.progressTrack}>
          <div
            className={styles.progressFill}
            style={{ width: `${percent}%` }}
          />
        </div>
        <div className={styles.timerPercent}>{Math.floor(percent)}%</div>
      </div>
    );
  }

  return (
    <div className={styles.card}>
      <div className={styles.title}>Vault Command Core</div>
      <div className={styles.stats}>
        <div className={styles.stat}>
          <span className={styles.statLabel}>Level</span>
          <span className={styles.statValue}>{level}</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statLabel}>Power</span>
          <span className={styles.statValue}>{power}</span>
        </div>
      </div>

      {timerPanel}

      {!activeUpgrade && (
        <>
          <button
            className={styles.upgradeBtn}
            disabled={!upgradeCheck.allowed}
            onClick={onUpgrade}
          >
            Upgrade
          </button>
          <div className={styles.cost}>
            {costEntries.map(([rid, amt]) => (
              <span key={rid}>
                {Math.floor(amt)} {RESOURCE_LABELS[rid]}
                {'  '}
              </span>
            ))}
          </div>
          <div className={styles.reason}>
            {!upgradeCheck.allowed && upgradeCheck.reason
              ? upgradeCheck.reason
              : '\u00A0'}
          </div>
        </>
      )}
    </div>
  );
}
