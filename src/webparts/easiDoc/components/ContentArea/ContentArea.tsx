import * as React from 'react';
import { useAppContext } from '../../context/useAppContext';
import { Dashboard } from './Dashboard';
import { PortalWelcome } from './PortalWelcome';
import { MarkdownViewer } from './MarkdownViewer';
import { JsonCatalogue } from './JsonCatalogue';
import { SearchResults } from './SearchResults';
import { IHeading } from '../../utils/markdownUtils';

export interface IContentAreaProps {
  onHeadingsChange?: (headings: IHeading[]) => void;
}

export const ContentArea: React.FunctionComponent<IContentAreaProps> = (props) => {
  const { onHeadingsChange } = props;
  const { navigation } = useAppContext();

  switch (navigation.currentView) {
    case 'dashboard':
      return <Dashboard />;

    case 'welcome':
      return <PortalWelcome />;

    case 'markdown':
      return <MarkdownViewer onHeadingsChange={onHeadingsChange} />;

    case 'json-catalogue':
      return <JsonCatalogue />;

    case 'search':
      return <SearchResults />;

    default:
      return <Dashboard />;
  }
};
