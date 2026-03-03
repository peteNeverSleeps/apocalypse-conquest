'use client';

import styles from './PlaceholderScreen.module.css';

interface PlaceholderScreenProps {
  title: string;
  items?: string[];
  text?: string;
  subtitle: string;
}

export default function PlaceholderScreen({
  title,
  items,
  text,
  subtitle,
}: PlaceholderScreenProps) {
  return (
    <div className={styles.wrapper}>
      <div className={styles.card}>
        <h2 className={styles.title}>{title}</h2>

        {items && items.length > 0 && (
          <ul className={styles.list}>
            {items.map((item) => (
              <li key={item} className={styles.listItem}>
                {item}
              </li>
            ))}
          </ul>
        )}

        {text && <p className={styles.body}>{text}</p>}

        <p className={styles.subtitle}>{subtitle}</p>
      </div>
    </div>
  );
}
