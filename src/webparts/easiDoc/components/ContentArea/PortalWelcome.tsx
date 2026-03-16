import * as React from 'react';
import { Icon } from '@fluentui/react';
import styles from './PortalWelcome.module.scss';
import { useAppContext } from '../../context/useAppContext';
import { ViewType } from '../../models';

const CARD_ICONS: Record<string, string> = {
  file: 'Page',
  folder: 'FolderOpen',
  book: 'BookAnswers',
  database: 'Database',
  chart: 'BarChart4',
  code: 'Code',
  settings: 'Settings',
  default: 'Documentation',
};

export const PortalWelcome: React.FunctionComponent = () => {
  const { portals, navigation, navigateTo } = useAppContext();

  const portal = portals.find(p => p.id === navigation.currentPortalId);

  if (!portal) {
    return (
      <div className={styles.noWelcome}>
        <p>Portal not found.</p>
      </div>
    );
  }

  const welcome = portal.welcomeConfig;

  const handleCardClick = React.useCallback((link: string): void => {
    if (!navigation.currentPortalId) return;
    const view: ViewType = link.endsWith('.json') ? 'json-catalogue' : 'markdown';
    navigateTo(view, navigation.currentPortalId, link);
  }, [navigation.currentPortalId, navigateTo]);

  const hasCards = welcome?.cards && welcome.cards.length > 0;

  return (
    <div className={styles.welcomeRoot}>
      {welcome?.heroImage && (
        <div className={styles.heroBanner}>
          <img src={welcome.heroImage} alt={`${portal.title} banner`} className={styles.heroBannerImage} />
        </div>
      )}

      <div className={styles.welcome}>
      <div className={styles.welcomeHero}>
        <h1 className={styles.welcomeTitle}>
          {welcome?.title || portal.title}
        </h1>
        {(welcome?.subtitle || portal.subtitle) && (
          <p className={styles.welcomeSubtitle}>
            {welcome?.subtitle || portal.subtitle}
          </p>
        )}
      </div>

      {hasCards ? (
        <div className={styles.cardsGrid}>
          {welcome!.cards.map((card, idx) => (
            <div
              key={idx}
              className={styles.card}
              onClick={() => handleCardClick(card.link)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter') handleCardClick(card.link); }}
            >
              <Icon
                className={styles.cardIcon}
                iconName={CARD_ICONS[card.icon] || CARD_ICONS.default}
              />
              <h3 className={styles.cardTitle}>{card.title}</h3>
              <p className={styles.cardDescription}>{card.description}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.noWelcome}>
          <p>Welcome to {portal.title}. Browse sections in the sidebar to get started.</p>
        </div>
      )}
      </div>
    </div>
  );
};
