import * as React from 'react';
import { Spinner, SpinnerSize, Icon, DefaultButton } from '@fluentui/react';
import styles from './JsonCatalogue.module.scss';
import { useAppContext } from '../../context/useAppContext';

// Flexible schema: the JSON may use different key names
interface ICatalogueColumn {
  name: string;
  type: string;
  description?: string;
  primary_key?: boolean;   // eslint-disable-line @rushstack/no-new-null
  foreign_key?: boolean;   // eslint-disable-line @rushstack/no-new-null
  nullable?: boolean;      // eslint-disable-line @rushstack/no-new-null
}

interface ICatalogueTable {
  name: string;
  description?: string;
  domain?: string;
  columns: ICatalogueColumn[];
}

interface ICatalogueData {
  layer?: string;
  title?: string;
  description?: string;
  tables: ICatalogueTable[];
}

// ── Table Card (defined first to satisfy no-use-before-define) ───

interface ITableCardProps {
  table: ICatalogueTable;
  isExpanded: boolean;
  onToggle: (name: string) => void;
}

const TableCard: React.FunctionComponent<ITableCardProps> = (props) => {
  const { table, isExpanded, onToggle } = props;

  return (
    <div className={styles.tableCard}>
      <button
        className={styles.tableCardHeader}
        onClick={() => onToggle(table.name)}
        aria-expanded={isExpanded}
      >
        <Icon
          className={`${styles.chevron} ${isExpanded ? styles.chevronExpanded : ''}`}
          iconName="ChevronRight"
        />
        <span className={styles.tableName}>{table.name}</span>
        <span className={styles.tableMeta}>
          {table.columns?.length || 0} cols
          {table.domain ? ` | ${table.domain}` : ''}
        </span>
      </button>

      {isExpanded && (
        <div className={styles.tableCardBody}>
          {table.description && (
            <div className={styles.tableDescription}>{table.description}</div>
          )}

          {table.columns && table.columns.length > 0 && (
            <table className={styles.columnTable}>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Description</th>
                  <th>Constraints</th>
                </tr>
              </thead>
              <tbody>
                {table.columns.map(col => (
                  <tr key={col.name}>
                    <td><strong>{col.name}</strong></td>
                    <td><span className={styles.typeBadge}>{col.type}</span></td>
                    <td>{col.description || ''}</td>
                    <td>
                      {col.primary_key && <span className={`${styles.keyBadge} ${styles.pkBadge}`}>PK</span>}
                      {col.foreign_key && <span className={`${styles.keyBadge} ${styles.fkBadge}`}>FK</span>}
                      {col.nullable === false && <span className={`${styles.keyBadge} ${styles.notNullBadge}`}>NOT NULL</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
};

// ── JsonCatalogue (main export) ──────────────────────────────────

export const JsonCatalogue: React.FunctionComponent = () => {
  const { navigation, contentService } = useAppContext();

  const [data, setData] = React.useState<ICatalogueData | undefined>(undefined);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | undefined>(undefined);
  const [filter, setFilter] = React.useState<string>('');
  const [expandedTables, setExpandedTables] = React.useState<Set<string>>(new Set());
  const [showRaw, setShowRaw] = React.useState<boolean>(false);
  const [rawJson, setRawJson] = React.useState<string>('');

  const portalId = navigation.currentPortalId;
  const contentPath = navigation.currentContentPath;

  // Load JSON content
  React.useEffect(() => {
    if (!portalId || !contentPath) return;

    let cancelled = false;
    setIsLoading(true);
    setError(undefined);

    contentService.getPageContent(portalId, contentPath)
      .then(raw => {
        if (cancelled) return;
        setRawJson(raw);
        try {
          const parsed = JSON.parse(raw) as ICatalogueData;
          // Normalize: support "tables", "datasets", "entities" keys
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const tables = parsed.tables || (parsed as any).datasets || (parsed as any).entities || [];
          setData({ ...parsed, tables });
          setIsLoading(false);
        } catch {
          setError('Invalid JSON format.');
          setIsLoading(false);
        }
      })
      .catch(err => {
        if (!cancelled) {
          console.error('Failed to load JSON:', err);
          setError('Failed to load this file.');
          setIsLoading(false);
        }
      });

    return () => { cancelled = true; };
  }, [portalId, contentPath, contentService]);

  const toggleTable = React.useCallback((tableName: string): void => {
    setExpandedTables(prev => {
      const next = new Set(prev);
      if (next.has(tableName)) {
        next.delete(tableName);
      } else {
        next.add(tableName);
      }
      return next;
    });
  }, []);

  const expandAll = React.useCallback((): void => {
    if (!data) return;
    setExpandedTables(new Set(data.tables.map(t => t.name)));
  }, [data]);

  const collapseAll = React.useCallback((): void => {
    setExpandedTables(new Set());
  }, []);

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <Spinner size={SpinnerSize.large} label="Loading catalogue..." />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className={styles.errorState}>
        <p>{error || 'No data available.'}</p>
      </div>
    );
  }

  // Filter tables
  const filterLower = filter.toLowerCase();
  const filteredTables = filterLower
    ? data.tables.filter(t => t.name.toLowerCase().includes(filterLower))
    : data.tables;

  // Summary stats
  const totalTables = data.tables.length;
  const totalColumns = data.tables.reduce((sum, t) => sum + (t.columns?.length || 0), 0);
  const domains = new Set(data.tables.map(t => t.domain).filter(Boolean));

  return (
    <div className={styles.catalogue}>
      {/* Header */}
      <div className={styles.catalogueHeader}>
        <div>
          <h1 className={styles.catalogueTitle}>
            {data.layer || data.title || 'Data Catalogue'}
          </h1>
          {data.description && (
            <p className={styles.catalogueDescription}>{data.description}</p>
          )}
        </div>
        <div className={styles.headerActions}>
          <input
            type="text"
            className={styles.filterInput}
            placeholder="Filter tables..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          <DefaultButton text="Expand All" onClick={expandAll} />
          <DefaultButton text="Collapse All" onClick={collapseAll} />
          <DefaultButton
            text={showRaw ? 'Table View' : 'Raw JSON'}
            onClick={() => setShowRaw(!showRaw)}
          />
        </div>
      </div>

      {/* Summary */}
      <div className={styles.summary}>
        <div className={styles.summaryCard}>
          <div className={styles.summaryValue}>{totalTables}</div>
          <div className={styles.summaryLabel}>Tables</div>
        </div>
        <div className={styles.summaryCard}>
          <div className={styles.summaryValue}>{totalColumns}</div>
          <div className={styles.summaryLabel}>Columns</div>
        </div>
        {domains.size > 0 && (
          <div className={styles.summaryCard}>
            <div className={styles.summaryValue}>{domains.size}</div>
            <div className={styles.summaryLabel}>Domains</div>
          </div>
        )}
      </div>

      {/* Raw JSON view */}
      {showRaw ? (
        <div className={styles.rawJson}>
          <pre>{rawJson}</pre>
        </div>
      ) : (
        <>
          {filteredTables.length === 0 ? (
            <div className={styles.noTables}>
              <p>{filter ? 'No tables match your filter.' : 'No tables found.'}</p>
            </div>
          ) : (
            filteredTables.map(table => (
              <TableCard
                key={table.name}
                table={table}
                isExpanded={expandedTables.has(table.name)}
                onToggle={toggleTable}
              />
            ))
          )}
        </>
      )}
    </div>
  );
};
