'use client';

import { BuildingId, ResourceId, ActiveUpgrade } from '@/game/state';
import { BuildingDef, RESOURCE_LABELS } from '@/game/buildings';
import { getUpgradeCost, getOutputPerSec, formatCountdown, type UpgradeCheck } from '@/game/engine';
import styles from './BuildingCard.module.css';

interface BuildingCardProps {
  buildingId: BuildingId;
  def: BuildingDef;
  level: number;
  resources: Record<ResourceId, number>;
  outputMult: number;
  upgradeCheck: UpgradeCheck;
  activeUpgrade: ActiveUpgrade | null;
  onUpgrade: () => void;
}

export default function BuildingCard({
  buildingId,
  def,
  level,
  resources,
  outputMult,
  upgradeCheck,
  activeUpgrade,
  onUpgrade,
}: BuildingCardProps) {
  const cost = getUpgradeCost(def, level);
  const output = getOutputPerSec(def, level, outputMult);
  const costEntries = Object.entries(cost) as [ResourceId, number][];
  const outputEntries = Object.entries(output) as [ResourceId, number][];
  const hasOutput = outputEntries.some(([, amt]) => amt > 0);

  const isThisUpgrading = activeUpgrade?.buildingId === buildingId;
  const isAnyUpgrading = activeUpgrade !== null;

  const isLocked =
    level === 0 &&
    !upgradeCheck.allowed &&
    upgradeCheck.reason !== undefined &&
    !upgradeCheck.reason.startsWith('Not enough') &&
    upgradeCheck.reason !== 'Upgrade in progress';

  let upgradeButton: React.ReactNode;

  if (isThisUpgrading) {
    const now = Date.now();
    const remainingMs = Math.max(0, activeUpgrade.endTime - now);
    const elapsedSec = (activeUpgrade.durationSec * 1000 - remainingMs) / 1000;
    const percent = Math.min(100, (elapsedSec / activeUpgrade.durationSec) * 100);

    upgradeButton = (
      <div className={styles.upgradingArea}>
        <div className={styles.upgradingLabel}>
          Upgrading... {formatCountdown(remainingMs)}
        </div>
        <div className={styles.miniProgressTrack}>
          <div
            className={styles.miniProgressFill}
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>
    );
  } else {
    upgradeButton = (
      <button
        className={styles.upgradeBtn}
        disabled={!upgradeCheck.allowed}
        onClick={onUpgrade}
      >
        Upgrade
      </button>
    );
  }

  return (
    <div className={`${styles.card} ${isLocked ? styles.locked : ''}`}>
      <div className={styles.header}>
        <span className={styles.name}>{def.name}</span>
        <span className={styles.headerRight}>
          {isLocked && <span className={styles.lockedBadge}>Locked</span>}
          <span className={styles.level}>Lv {level}</span>
        </span>
      </div>

      {level > 0 && hasOutput ? (
        <div className={styles.output}>
          {outputEntries.map(([rid, amt]) => (
            <span key={rid}>
              +{amt.toFixed(1)} {RESOURCE_LABELS[rid]}/sec{'  '}
            </span>
          ))}
        </div>
      ) : level === 0 ? (
        <div className={styles.description}>{def.description}</div>
      ) : (
        <div className={styles.output}>Defense</div>
      )}

      {!isThisUpgrading && (
        <div className={styles.cost}>
          {costEntries.map(([rid, amt]) => (
            <span key={rid}>
              {Math.floor(amt)} {RESOURCE_LABELS[rid]}
              {'  '}
            </span>
          ))}
        </div>
      )}

      {upgradeButton}

      <div
        className={`${styles.reason} ${
          upgradeCheck.reason?.startsWith('Requires') ? styles.reasonDanger : ''
        }`}
      >
        {isThisUpgrading
          ? '\u00A0'
          : !upgradeCheck.allowed && upgradeCheck.reason
            ? upgradeCheck.reason
            : '\u00A0'}
      </div>
    </div>
  );
}
