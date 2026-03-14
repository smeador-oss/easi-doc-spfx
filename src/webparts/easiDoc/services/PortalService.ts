import { SharePointService } from './SharePointService';
import { IPortal, IWelcomeConfig } from '../models';

const LIST_TITLE = 'EasiDocPortals';

/**
 * Portal discovery and CRUD operations.
 */
export class PortalService {
  private _spService: SharePointService;
  private _libraryName: string;

  public constructor(spService: SharePointService, libraryName: string) {
    this._spService = spService;
    this._libraryName = libraryName;
  }

  /**
   * Ensure required SharePoint lists and document library exist.
   * Must be called before any other operations on first load.
   */
  public async ensureInfrastructure(): Promise<void> {
    await this._spService.ensureInfrastructure(this._libraryName);
  }

  /**
   * Get all portals sorted by order.
   */
  public async getPortals(): Promise<IPortal[]> {
    const items = await this._spService.getListItems(
      LIST_TITLE,
      undefined,
      ['Id', 'Title', 'PortalId', 'Subtitle', 'Icon', 'Order', 'WelcomeConfig'],
      'Order'
    );

    return items.map((item: Record<string, unknown>) => this._mapToPortal(item));
  }

  /**
   * Get a single portal by its slug ID.
   */
  public async getPortal(portalId: string): Promise<IPortal | undefined> {
    const items = await this._spService.getListItems(
      LIST_TITLE,
      `PortalId eq '${portalId}'`,
      ['Id', 'Title', 'PortalId', 'Subtitle', 'Icon', 'Order', 'WelcomeConfig']
    );

    return items.length > 0 ? this._mapToPortal(items[0]) : undefined;
  }

  /**
   * Create a new portal (list item + root folder in doc library).
   */
  public async createPortal(portal: Omit<IPortal, 'id'> & { id: string }): Promise<void> {
    // Create list item
    await this._spService.addListItem(LIST_TITLE, {
      Title: portal.title,
      PortalId: portal.id,
      Subtitle: portal.subtitle || '',
      Icon: portal.icon || 'Page',
      Order: portal.order || 999,
      WelcomeConfig: portal.welcomeConfig ? JSON.stringify(portal.welcomeConfig) : '',
    });

    // Create root folder in document library
    const siteUrl = this._spService.siteUrl;
    const folderUrl = `${siteUrl}/${this._libraryName}/${portal.id}`;
    await this._spService.ensureFolder(folderUrl);
  }

  /**
   * Update an existing portal's metadata.
   */
  public async updatePortal(portalId: string, updates: Partial<IPortal>): Promise<void> {
    const items = await this._spService.getListItems(
      LIST_TITLE,
      `PortalId eq '${portalId}'`,
      ['Id']
    );

    if (items.length === 0) {
      throw new Error(`Portal "${portalId}" not found`);
    }

    const spItemId = items[0].Id as number;
    const props: Record<string, unknown> = {};

    if (updates.title !== undefined) props.Title = updates.title;
    if (updates.subtitle !== undefined) props.Subtitle = updates.subtitle;
    if (updates.icon !== undefined) props.Icon = updates.icon;
    if (updates.order !== undefined) props.Order = updates.order;
    if (updates.welcomeConfig !== undefined) {
      props.WelcomeConfig = JSON.stringify(updates.welcomeConfig);
    }

    await this._spService.updateListItem(LIST_TITLE, spItemId, props);
  }

  /**
   * Delete a portal (list item + folder tree in doc library).
   */
  public async deletePortal(portalId: string): Promise<void> {
    // Delete list item
    const items = await this._spService.getListItems(
      LIST_TITLE,
      `PortalId eq '${portalId}'`,
      ['Id']
    );

    if (items.length > 0) {
      await this._spService.deleteListItem(LIST_TITLE, items[0].Id as number);
    }

    // Delete folder tree
    const siteUrl = this._spService.siteUrl;
    const folderUrl = `${siteUrl}/${this._libraryName}/${portalId}`;
    try {
      await this._spService.deleteFolder(folderUrl);
    } catch {
      // Folder may not exist, ignore
    }
  }

  /**
   * Upload a hero banner image for a portal. Returns the server-relative URL.
   */
  public async uploadHeroImage(portalId: string, fileName: string, content: ArrayBuffer): Promise<string> {
    const siteUrl = this._spService.siteUrl;
    const folderUrl = `${siteUrl}/${this._libraryName}/${portalId}`;
    await this._spService.ensureFolder(folderUrl);
    // Normalise extension
    const ext = fileName.lastIndexOf('.') >= 0 ? fileName.substring(fileName.lastIndexOf('.')) : '.png';
    const heroFileName = `_hero${ext}`;
    return this._spService.uploadBinaryFile(folderUrl, heroFileName, content);
  }

  private _mapToPortal(item: Record<string, unknown>): IPortal {
    let welcomeConfig: IWelcomeConfig | undefined;
    if (item.WelcomeConfig && typeof item.WelcomeConfig === 'string') {
      try {
        welcomeConfig = JSON.parse(item.WelcomeConfig as string) as IWelcomeConfig;
      } catch {
        // Invalid JSON, skip
      }
    }

    return {
      id: item.PortalId as string,
      title: item.Title as string,
      subtitle: (item.Subtitle as string) || '',
      icon: (item.Icon as string) || 'Page',
      order: (item.Order as number) || 999,
      welcomeConfig,
    };
  }
}
