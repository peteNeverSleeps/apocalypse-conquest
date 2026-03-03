'use client';

import { ResourceId } from '@/game/state';
import { RESOURCE_LABELS, ALL_RESOURCE_IDS } from '@/game/buildings';
import styles from './ResourceBar.module.css';

interface ResourceBarProps {
  resources: Record<ResourceId, number>;
}

function formatValue(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 10_000) return (n / 1_000).toFixed(1) + 'K';
  return n.toFixed(1);
}

export default function ResourceBar({ resources }: ResourceBarProps) {
  return (
    <div className={styles.bar}>
      {ALL_RESOURCE_IDS.map((id: ResourceId) => (
        <div key={id} className={styles.item}>
          <span className={styles.label}>{RESOURCE_LABELS[id]}</span>
          <span className={styles.value}>{formatValue(resources[id])}</span>
        </div>
      ))}
    </div>
  );
}
