'use client';

import styles from './TabBar.module.css';

export type TabId = 'outpost' | 'research' | 'squads' | 'wasteland' | 'events';

interface TabDef {
  id: TabId;
  label: string;
  icon: string;
}

const TABS: TabDef[] = [
  { id: 'outpost', label: 'Outpost', icon: '🏗' },
  { id: 'research', label: 'Research', icon: '🔬' },
  { id: 'squads', label: 'Squads', icon: '⚔' },
  { id: 'wasteland', label: 'Wasteland', icon: '🗺' },
  { id: 'events', label: 'Events', icon: '⚡' },
];

interface TabBarProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
}

export default function TabBar({ activeTab, onTabChange }: TabBarProps) {
  return (
    <nav className={styles.tabBar}>
      {TABS.map((tab) => (
        <button
          key={tab.id}
          className={`${styles.tab} ${activeTab === tab.id ? styles.active : ''}`}
          onClick={() => onTabChange(tab.id)}
          aria-label={tab.label}
          aria-current={activeTab === tab.id ? 'page' : undefined}
        >
          <span className={styles.icon}>{tab.icon}</span>
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
