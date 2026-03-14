import * as React from 'react';
import { Spinner, SpinnerSize } from '@fluentui/react';
import styles from './SearchResults.module.scss';
import { useAppContext } from '../../context/useAppContext';
import { ISearchResult } from '../../services';
import { ViewType } from '../../models';

export const SearchResults: React.FunctionComponent = () => {
  const { navigation, searchService, navigateTo } = useAppContext();

  const [results, setResults] = React.useState<ISearchResult[]>([]);
  const [isLoading, setIsLoading] = React.useState<boolean>(false);

  const query = navigation.searchQuery;

  React.useEffect(() => {
    if (!query || query.length < 2) {
      setResults([]);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    searchService.search(query, undefined, 20)
      .then(searchResults => {
        if (!cancelled) {
          setResults(searchResults);
          setIsLoading(false);
        }
      })
      .catch(err => {
        console.error('Search failed:', err);
        if (!cancelled) {
          setResults([]);
          setIsLoading(false);
        }
      });

    return () => { cancelled = true; };
  }, [query, searchService]);

  const handleResultClick = React.useCallback((result: ISearchResult): void => {
    const view: ViewType = result.fileType === 'json' ? 'json-catalogue' : 'markdown';
    const pathParts = result.path.split('/');
    const portalId = pathParts[0];
    const contentPath = pathParts.slice(1).join('/');
    navigateTo(view, portalId, contentPath);
  }, [navigateTo]);

  if (!query) {
    return (
      <div className={styles.noQuery}>
        <p>Use the search bar to find documentation.</p>
      </div>
    );
  }

  return (
    <div className={styles.searchResults}>
      <div className={styles.searchHeader}>
        <h1 className={styles.searchTitle}>Search Results</h1>
        <p className={styles.searchMeta}>
          {isLoading ? 'Searching...' : `${results.length} result${results.length !== 1 ? 's' : ''} for "${query}"`}
        </p>
      </div>

      {isLoading ? (
        <div className={styles.loading}>
          <Spinner size={SpinnerSize.large} label="Searching..." />
        </div>
      ) : results.length === 0 ? (
        <div className={styles.noResults}>
          <p>No results found for &ldquo;{query}&rdquo;.</p>
          <p>Try a different search term or browse the navigation tree.</p>
        </div>
      ) : (
        <ul className={styles.resultsList}>
          {results.map((result, idx) => (
            <li
              key={`${result.portalId}-${result.path}-${idx}`}
              className={styles.resultItem}
              onClick={() => handleResultClick(result)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter') handleResultClick(result); }}
            >
              <h3 className={styles.resultTitle}>{result.title}</h3>
              <p className={styles.resultBreadcrumb}>{result.portalId} / {result.path}</p>
              {result.snippet && <p className={styles.resultSnippet}>{result.snippet}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
