import * as React from 'react';
import { AppContext, IAppContext } from './AppContext';

export function useAppContext(): IAppContext {
  const context = React.useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}
