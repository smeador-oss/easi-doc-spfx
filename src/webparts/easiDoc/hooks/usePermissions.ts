import * as React from 'react';
import { WebPartContext } from '@microsoft/sp-webpart-base';
import { SPPermission } from '@microsoft/sp-page-context';

export interface IPermissions {
  isAdmin: boolean;       // Can manage web (site owner)
  canEdit: boolean;       // Can add/edit list items (contributor)
}

/**
 * Check the current user's permissions against the SharePoint site.
 */
export function usePermissions(context: WebPartContext): IPermissions {
  return React.useMemo(() => {
    const perms = context.pageContext.web.permissions;
    return {
      isAdmin: perms.hasPermission(SPPermission.manageWeb),
      canEdit: perms.hasPermission(SPPermission.addListItems),
    };
  }, [context]);
}
