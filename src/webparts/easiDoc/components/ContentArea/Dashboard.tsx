import * as React from 'react';
import { Icon, ActionButton } from '@fluentui/react';
import styles from './Dashboard.module.scss';
import { useAppContext } from '../../context/useAppContext';

const PORTAL_ICONS: Record<string, string> = {
  book: 'BookAnswers',
  database: 'Database',
  chart: 'BarChart4',
  settings: 'Settings',
  code: 'Code',
  shield: 'Shield',
  people: 'People',
  cloud: 'Cloud',
  default: 'Documentation',
};

export const Dashboard: React.FunctionComponent = () => {
  const { config, portals, navigateTo, isAdmin, adminActions } = useAppContext();

  return (
    <div className={styles.dashboard}>
      <div className={styles.hero}>
        <h1 className={styles.heroTitle}>{config.appName}</h1>
        <p className={styles.heroSubtitle}>{config.appSubtitle}</p>
      </div>

      {portals.length === 0 ? (
        <div className={styles.emptyState}>
          <p>No portals have been created yet.</p>
          {isAdmin ? (
            <ActionButton
              iconProps={{ iconName: 'Add' }}
              text="Create your first portal"
              onClick={adminActions.openCreatePortal}
            />
          ) : (
            <p>A site owner can create portals using the admin tools.</p>
          )}
        </div>
      ) : (
        <div className={styles.portalGrid}>
          {portals.map(portal => (
            <div
              key={portal.id}
              className={styles.portalCard}
              onClick={() => navigateTo('welcome', portal.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter') navigateTo('welcome', portal.id); }}
            >
              <Icon
                className={styles.cardIcon}
                iconName={PORTAL_ICONS[portal.icon] || PORTAL_ICONS.default}
              />
              <h3 className={styles.cardTitle}>{portal.title}</h3>
              <p className={styles.cardSubtitle}>{portal.subtitle}</p>
            </div>
          ))}
          {isAdmin && (
            <div
              className={`${styles.portalCard} ${styles.createCard}`}
              onClick={adminActions.openCreatePortal}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter') adminActions.openCreatePortal(); }}
            >
              <Icon className={styles.cardIcon} iconName="Add" />
              <h3 className={styles.cardTitle}>Create Portal</h3>
              <p className={styles.cardSubtitle}>Add a new documentation portal</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
