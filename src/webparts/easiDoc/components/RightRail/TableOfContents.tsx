import * as React from 'react';
import styles from './TableOfContents.module.scss';
import { IHeading } from '../../utils/markdownUtils';

export interface ITableOfContentsProps {
  headings: IHeading[];
}

export const TableOfContents: React.FunctionComponent<ITableOfContentsProps> = (props) => {
  const { headings } = props;
  const [activeId, setActiveId] = React.useState<string>('');

  // Intersection Observer for active heading tracking
  React.useEffect(() => {
    if (headings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: '-80px 0px -70% 0px', threshold: 0 }
    );

    for (const heading of headings) {
      const el = document.getElementById(heading.id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [headings]);

  const handleClick = React.useCallback((id: string): void => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
      setActiveId(id);
    }
  }, []);

  if (headings.length === 0) {
    return (
      <div className={styles.toc}>
        <p className={styles.empty}>No headings on this page</p>
      </div>
    );
  }

  return (
    <div className={styles.toc}>
      <p className={styles.tocTitle}>On this page</p>
      <ul className={styles.tocList}>
        {headings.map(heading => (
          <li key={heading.id} className={styles.tocItem}>
            <button
              className={`${styles.tocLink} ${heading.level === 3 ? styles.tocLinkH3 : ''} ${activeId === heading.id ? styles.tocLinkActive : ''}`}
              onClick={() => handleClick(heading.id)}
            >
              {heading.text}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};
