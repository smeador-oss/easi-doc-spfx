import * as React from 'react';
import { Icon } from '@fluentui/react';
import styles from './SearchBar.module.scss';
import { useAppContext } from '../../context/useAppContext';
import { ISearchResult } from '../../services';

export const SearchBar: React.FunctionComponent = () => {
  const { searchService, navigateTo, setSearchQuery } = useAppContext();

  const [query, setQuery] = React.useState<string>('');
  const [results, setResults] = React.useState<ISearchResult[]>([]);
  const [isSearching, setIsSearching] = React.useState<boolean>(false);
  const [showDropdown, setShowDropdown] = React.useState<boolean>(false);
  const [selectedIndex, setSelectedIndex] = React.useState<number>(-1);

  // eslint-disable-next-line @rushstack/no-new-null
  const inputRef = React.useRef<HTMLInputElement>(null);
  const debounceRef = React.useRef<number>(0);

  // Debounced search
  React.useEffect(() => {
    if (query.length < 2) {
      setResults([]);
      setShowDropdown(false);
      return;
    }

    setIsSearching(true);
    setShowDropdown(true);

    window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      searchService.search(query, undefined, 8)
        .then(searchResults => {
          setResults(searchResults);
          setIsSearching(false);
          setSelectedIndex(-1);
        })
        .catch(err => {
          console.error('Search failed:', err);
          setResults([]);
          setIsSearching(false);
        });
    }, 300);

    return () => window.clearTimeout(debounceRef.current);
  }, [query, searchService]);

  // Global Ctrl+K shortcut
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleResultClick = React.useCallback((result: ISearchResult): void => {
    const view = result.fileType === 'json' ? 'json-catalogue' as const : 'markdown' as const;
    const pathParts = result.path.split('/');
    const portalId = pathParts[0];
    const contentPath = pathParts.slice(1).join('/');
    navigateTo(view, portalId, contentPath);
    setShowDropdown(false);
    setQuery('');
  }, [navigateTo]);

  const handleInputKeyDown = React.useCallback((e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Escape') {
      setShowDropdown(false);
      inputRef.current?.blur();
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, results.length - 1));
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, -1));
      return;
    }

    if (e.key === 'Enter') {
      if (selectedIndex >= 0 && selectedIndex < results.length) {
        handleResultClick(results[selectedIndex]);
      } else if (query.length >= 2) {
        setSearchQuery(query);
        setShowDropdown(false);
      }
    }
  }, [results, selectedIndex, query, navigateTo, handleResultClick]);

  const handleBlur = React.useCallback((): void => {
    // Delay to allow click events on results
    setTimeout(() => setShowDropdown(false), 200);
  }, []);

  return (
    <div className={styles.searchContainer}>
      <Icon className={styles.searchIcon} iconName="Search" />
      <input
        ref={inputRef}
        type="text"
        className={styles.searchInput}
        placeholder="Search docs..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => { if (query.length >= 2) setShowDropdown(true); }}
        onBlur={handleBlur}
        onKeyDown={handleInputKeyDown}
        aria-label="Search documentation"
      />
      {!query && <span className={styles.shortcutHint}>Ctrl+K</span>}

      {showDropdown && (
        <div className={styles.dropdown} role="listbox">
          {isSearching ? (
            <div className={styles.searching}>Searching...</div>
          ) : results.length === 0 ? (
            <div className={styles.noResults}>No results found</div>
          ) : (
            results.map((result, idx) => (
              <button
                key={`${result.portalId}-${result.path}`}
                className={`${styles.resultItem} ${idx === selectedIndex ? styles.resultItemSelected : ''}`}
                onClick={() => handleResultClick(result)}
                role="option"
                aria-selected={idx === selectedIndex}
              >
                <div className={styles.resultTitle}>{result.title}</div>
                <div className={styles.resultMeta}>{result.portalId} / {result.path}</div>
                {result.snippet && <div className={styles.resultSnippet}>{result.snippet}</div>}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};
