import * as React from 'react';
import type { IEasiDocProps } from './IEasiDocProps';
import { AppProvider } from '../context/AppProvider';
import { AppShell } from './AppShell';
import { SharePointService, PortalService, ContentService, SearchService } from '../services';
import styles from './EasiDoc.module.scss';

const EasiDoc: React.FunctionComponent<IEasiDocProps> = (props) => {
  const { sp, spContext, hasTeamsContext, isAdmin, userDisplayName, config } = props;

  // Initialize services (memoized — only re-create if sp instance changes)
  const services = React.useMemo(() => {
    const siteUrl = spContext.pageContext.web.serverRelativeUrl;
    const spService = new SharePointService(sp, siteUrl);
    return {
      spService,
      portalService: new PortalService(spService, config.documentLibraryName),
      contentService: new ContentService(spService, config.documentLibraryName),
      searchService: new SearchService(spService, config.documentLibraryName),
    };
  }, [sp, spContext, config.documentLibraryName]);

  return (
    <div className={`${styles.easiDoc} ${hasTeamsContext ? styles.teams : ''}`}>
      <AppProvider
        spService={services.spService}
        portalService={services.portalService}
        contentService={services.contentService}
        searchService={services.searchService}
        config={config}
        isAdmin={isAdmin}
        userDisplayName={userDisplayName}
      >
        <AppShell />
      </AppProvider>
    </div>
  );
};

export default EasiDoc;
