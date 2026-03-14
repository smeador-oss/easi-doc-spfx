import * as React from 'react';
import { Icon, IconButton, ContextualMenuItemType } from '@fluentui/react';
import styles from './NavTree.module.scss';
import { useAppContext } from '../../context/useAppContext';
import { IPortal, ISection, IPage, ViewType } from '../../models';
import { IConvertedFile } from '../Admin/UploadDialog';
/** Map portal icon names to Fluent UI icon names */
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

/** Map section-related concepts to Fluent UI icon names */
const SECTION_ICON = 'FolderOpen';

function getPortalIcon(iconName: string): string {
  return PORTAL_ICONS[iconName] || PORTAL_ICONS.default;
}

// ── Section Group (defined first to satisfy no-use-before-define) ──

interface ISectionGroupProps {
  section: ISection;
  portalId: string;
  isExpanded: boolean;
  currentContentPath: string | undefined;
  isAdmin: boolean;
  onToggle: (sectionId: string) => void;
  onPageClick: (portalId: string, page: IPage) => void;
  onUploadFile: (portalId: string, section: ISection) => void;
  onRenameSection: (portalId: string, section: ISection) => void;
  onDeleteSection: (portalId: string, section: ISection) => void;
  onEditPage: (portalId: string, section: ISection, page: IPage) => void;
  onDeletePage: (portalId: string, page: IPage) => void;
}

const SectionGroup: React.FunctionComponent<ISectionGroupProps> = (props) => {
  const {
    section, portalId, isExpanded, currentContentPath, isAdmin,
    onToggle, onPageClick, onUploadFile, onRenameSection, onDeleteSection, onEditPage, onDeletePage,
  } = props;

  return (
    <li className={styles.sectionGroup}>
      <div className={styles.sectionHeaderRow}>
        <button
          className={styles.sectionHeader}
          onClick={() => onToggle(section.id)}
          aria-expanded={isExpanded}
        >
          <Icon
            className={`${styles.chevron} ${isExpanded ? styles.chevronExpanded : ''}`}
            iconName="ChevronRight"
          />
          <Icon className={styles.sectionIcon} iconName={SECTION_ICON} />
          <span className={styles.sectionTitle}>{section.title}</span>
        </button>
        {isAdmin && (
          <IconButton
            className={styles.kebabButton}
            iconProps={{ iconName: 'MoreVertical' }}
            title="Section actions"
            menuProps={{
              items: [
                { key: 'uploadFile', text: 'Upload file', iconProps: { iconName: 'Upload' }, onClick: () => onUploadFile(portalId, section) },
                { key: 'rename', text: 'Rename section', iconProps: { iconName: 'Rename' }, onClick: () => onRenameSection(portalId, section) },
                { key: 'divider', text: '-', itemType: ContextualMenuItemType.Divider },
                { key: 'delete', text: 'Delete section', iconProps: { iconName: 'Delete' }, onClick: () => onDeleteSection(portalId, section) },
              ],
            }}
          />
        )}
      </div>

      {isExpanded && section.pages.length > 0 && (
        <ul className={styles.pageList} role="group">
          {section.pages.map(page => {
            const isActive = currentContentPath === page.path;
            return (
              <li key={page.id}>
                <div className={styles.pageLinkRow}>
                  <button
                    className={`${styles.pageLink} ${isActive ? styles.pageLinkActive : ''}`}
                    onClick={() => onPageClick(portalId, page)}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <span className={styles.pageTitle}>{page.title}</span>
                  </button>
                  {isAdmin && (
                    <IconButton
                      className={styles.kebabButton}
                      iconProps={{ iconName: 'MoreVertical' }}
                      title="Page actions"
                      menuProps={{
                        items: [
                          { key: 'edit', text: 'Edit page', iconProps: { iconName: 'Edit' }, onClick: () => onEditPage(portalId, section, page) },
                          { key: 'delete', text: 'Delete page', iconProps: { iconName: 'Delete' }, onClick: () => onDeletePage(portalId, page) },
                        ],
                      }}
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
};

// ── Portal Group ─────────────────────────────────────────────────

interface IPortalGroupProps {
  portal: IPortal;
  sections: ISection[];
  isExpanded: boolean;
  expandedSections: Set<string>;
  currentPortalId: string | undefined;
  currentContentPath: string | undefined;
  currentView: ViewType;
  isAdmin: boolean;
  onTogglePortal: (portalId: string) => void;
  onToggleSection: (sectionId: string) => void;
  onPageClick: (portalId: string, page: IPage) => void;
  onHomeClick: (portalId: string) => void;
  onEditPortal: (portal: IPortal) => void;
  onDeletePortal: (portal: IPortal) => void;
  onAddSection: (portalId: string) => void;
  onRenameSection: (portalId: string, section: ISection) => void;
  onDeleteSection: (portalId: string, section: ISection) => void;
  onUploadFile: (portalId: string, section: ISection) => void;
  onEditPage: (portalId: string, section: ISection, page: IPage) => void;
  onDeletePage: (portalId: string, page: IPage) => void;
}

const PortalGroup: React.FunctionComponent<IPortalGroupProps> = (props) => {
  const {
    portal, sections, isExpanded, expandedSections,
    currentPortalId, currentContentPath, currentView,
    isAdmin,
    onTogglePortal, onToggleSection, onPageClick, onHomeClick,
    onEditPortal, onDeletePortal, onAddSection,
    onRenameSection, onDeleteSection, onUploadFile, onEditPage, onDeletePage,
  } = props;

  const isActivePortal = currentPortalId === portal.id;
  const isHomeActive = isActivePortal && currentView === 'welcome';

  return (
    <div className={styles.portalGroup}>
      <div className={styles.portalHeaderRow}>
        <button
          className={styles.portalHeader}
          onClick={() => onTogglePortal(portal.id)}
          aria-expanded={isExpanded}
        >
          <Icon
            className={`${styles.chevron} ${isExpanded ? styles.chevronExpanded : ''}`}
            iconName="ChevronRight"
          />
          <Icon className={styles.portalIcon} iconName={getPortalIcon(portal.icon)} />
          <span className={styles.portalTitle}>{portal.title}</span>
        </button>
        {isAdmin && (
          <IconButton
            className={styles.kebabButton}
            iconProps={{ iconName: 'MoreVertical' }}
            title="Portal actions"
            menuProps={{
              items: [
                { key: 'addSection', text: 'Add section', iconProps: { iconName: 'FabricNewFolder' }, onClick: () => onAddSection(portal.id) },
                { key: 'edit', text: 'Edit portal', iconProps: { iconName: 'Edit' }, onClick: () => onEditPortal(portal) },
                { key: 'divider', text: '-', itemType: ContextualMenuItemType.Divider },
                { key: 'delete', text: 'Delete portal', iconProps: { iconName: 'Delete' }, onClick: () => onDeletePortal(portal) },
              ],
            }}
          />
        )}
      </div>

      {isExpanded && (
        <ul className={styles.sectionList} role="group">
          <li>
            <button
              className={`${styles.homeLink} ${isHomeActive ? styles.homeLinkActive : ''}`}
              onClick={() => onHomeClick(portal.id)}
            >
              <Icon className={styles.pageIcon} iconName="Home" />
              <span className={styles.pageTitle}>Home</span>
            </button>
          </li>

          {sections.map(section => (
            <SectionGroup
              key={section.id}
              section={section}
              portalId={portal.id}
              isExpanded={expandedSections.has(section.id)}
              currentContentPath={isActivePortal ? currentContentPath : undefined}
              isAdmin={isAdmin}
              onToggle={onToggleSection}
              onPageClick={onPageClick}
              onUploadFile={onUploadFile}
              onRenameSection={onRenameSection}
              onDeleteSection={onDeleteSection}
              onEditPage={onEditPage}
              onDeletePage={onDeletePage}
            />
          ))}
        </ul>
      )}
    </div>
  );
};

// ── NavTree (main export) ────────────────────────────────────────

export const NavTree: React.FunctionComponent = () => {
  const {
    portals,
    contentIndices,
    navigation,
    navigateTo,
    isAdmin,
    adminActions,
  } = useAppContext();

  const [expandedPortals, setExpandedPortals] = React.useState<Set<string>>(new Set());
  const [expandedSections, setExpandedSections] = React.useState<Set<string>>(new Set());

  // Auto-expand the active portal and section
  React.useEffect(() => {
    if (navigation.currentPortalId) {
      setExpandedPortals(prev => {
        if (prev.has(navigation.currentPortalId!)) return prev;
        const next = new Set(prev);
        next.add(navigation.currentPortalId!);
        return next;
      });

      if (navigation.currentContentPath) {
        const sections = contentIndices.get(navigation.currentPortalId) || [];
        for (const section of sections) {
          const hasPage = section.pages.some(p => p.path === navigation.currentContentPath);
          if (hasPage) {
            setExpandedSections(prev => {
              if (prev.has(section.id)) return prev;
              const next = new Set(prev);
              next.add(section.id);
              return next;
            });
            break;
          }
        }
      }
    }
  }, [navigation.currentPortalId, navigation.currentContentPath, contentIndices]);

  const togglePortal = React.useCallback((portalId: string): void => {
    setExpandedPortals(prev => {
      const next = new Set(prev);
      if (next.has(portalId)) {
        next.delete(portalId);
      } else {
        next.add(portalId);
      }
      return next;
    });
  }, []);

  const toggleSection = React.useCallback((sectionId: string): void => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      return next;
    });
  }, []);

  const handlePageClick = React.useCallback((portalId: string, page: IPage): void => {
    const view: ViewType = page.type === 'json' ? 'json-catalogue' : 'markdown';
    navigateTo(view, portalId, page.path);
  }, [navigateTo]);

  const handleHomeClick = React.useCallback((portalId: string): void => {
    navigateTo('welcome', portalId);
  }, [navigateTo]);

  // Hidden file input ref for upload picker
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const uploadContextRef = React.useRef<{ portalId: string; sectionId: string }>({ portalId: '', sectionId: '' });

  const handleUploadFile = React.useCallback((portalId: string, section: ISection): void => {
    uploadContextRef.current = { portalId, sectionId: section.id };
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  }, []);

  const handleFileInputChange = React.useCallback(async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const converted: IConvertedFile[] = [];
    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      const ext = file.name.lastIndexOf('.') >= 0 ? file.name.substring(file.name.lastIndexOf('.')).toLowerCase() : '';
      if (ext !== '.md' && ext !== '.txt' && ext !== '.json') continue;

      const content = await file.text();
      const type: 'md' | 'json' = ext === '.json' ? 'json' : 'md';

      let finalContent = content;
      if (type === 'json') {
        try {
          const parsed = JSON.parse(content);
          finalContent = JSON.stringify(parsed, undefined, 2);
        } catch { /* keep raw */ }
      }

      const base = file.name.replace(/\.(md|txt|json)$/i, '');
      const title = base.replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()).trim();

      converted.push({ title, content: finalContent, type, originalName: file.name });
    }

    if (converted.length > 0) {
      adminActions.openUploadFiles(converted, uploadContextRef.current.portalId, uploadContextRef.current.sectionId);
    }
  }, [adminActions]);

  if (portals.length === 0) {
    return (
      <div className={styles.emptyState}>
        No portals found. Create one to get started.
      </div>
    );
  }

  return (
    <nav className={styles.navTree} aria-label="Documentation navigation">
      <input
        ref={fileInputRef}
        type="file"
        accept=".md,.txt,.json"
        multiple
        style={{ display: 'none' }}
        onChange={handleFileInputChange}
      />
      {portals.map(portal => (
        <PortalGroup
          key={portal.id}
          portal={portal}
          sections={contentIndices.get(portal.id) || []}
          isExpanded={expandedPortals.has(portal.id)}
          expandedSections={expandedSections}
          currentPortalId={navigation.currentPortalId}
          currentContentPath={navigation.currentContentPath}
          currentView={navigation.currentView}
          isAdmin={isAdmin}
          onTogglePortal={togglePortal}
          onToggleSection={toggleSection}
          onPageClick={handlePageClick}
          onHomeClick={handleHomeClick}
          onEditPortal={adminActions.openEditPortal}
          onDeletePortal={adminActions.openDeletePortal}
          onAddSection={adminActions.openCreateSection}
          onRenameSection={adminActions.openRenameSection}
          onDeleteSection={adminActions.openDeleteSection}
          onUploadFile={handleUploadFile}
          onEditPage={adminActions.openEditPage}
          onDeletePage={adminActions.openDeletePage}
        />
      ))}
    </nav>
  );
};
