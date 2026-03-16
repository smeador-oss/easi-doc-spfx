import { SPFI } from "@pnp/sp";
import "@pnp/sp/webs";
import "@pnp/sp/lists";
import "@pnp/sp/items";
import "@pnp/sp/files";
import "@pnp/sp/folders";
import "@pnp/sp/search";

export interface IListEnsureResult {
  created: boolean;
  list: unknown;
  data: unknown;
}

/**
 * Core service wrapping PnP JS for SharePoint list, library, file, and folder operations.
 * All other services depend on this.
 */
export class SharePointService {
  private _sp: SPFI;
  private _siteUrl: string;

  public constructor(sp: SPFI, siteUrl: string) {
    this._sp = sp;
    // Strip trailing slash so root site "/" becomes "" and path joins work correctly
    this._siteUrl = siteUrl.replace(/\/$/, '');
  }

  public get sp(): SPFI {
    return this._sp;
  }

  public get siteUrl(): string {
    return this._siteUrl;
  }

  // ── Infrastructure Provisioning ───────────────────────────────────

  /**
   * Ensure required lists and document library exist. Creates them if missing.
   * Requires site owner permissions.
   */
  public async ensureInfrastructure(libraryName: string): Promise<void> {
    await this._ensureDocumentLibrary(libraryName);
    await this._ensurePortalsList();
    await this._ensureContentIndexList();
    await this._ensureAppConfigList();
  }

  private async _ensureDocumentLibrary(name: string): Promise<void> {
    // Template 101 = Document Library
    await this._sp.web.lists.ensure(name, "easi-doc content storage", 101);
  }

  private async _ensurePortalsList(): Promise<void> {
    const result = await this._sp.web.lists.ensure(
      "EasiDocPortals",
      "Portal metadata for easi-doc",
      100 // Custom List
    );

    if (result.created) {
      const list = this._sp.web.lists.getByTitle("EasiDocPortals");
      // Add custom fields
      await list.fields.addText("PortalId", { MaxLength: 255 });
      await list.fields.addText("Subtitle", { MaxLength: 255 });
      await list.fields.addText("Icon", { MaxLength: 100 });
      await list.fields.addNumber("Order", { MinimumValue: 0 });
      await list.fields.addMultilineText("WelcomeConfig", {
        NumberOfLines: 6,
        RichText: false,
      });
    }
  }

  private async _ensureContentIndexList(): Promise<void> {
    const result = await this._sp.web.lists.ensure(
      "EasiDocContentIndex",
      "Section and page index for easi-doc",
      100
    );

    if (result.created) {
      const list = this._sp.web.lists.getByTitle("EasiDocContentIndex");
      await list.fields.addText("EasiDocId", { MaxLength: 36 });
      await list.fields.addText("PortalId", { MaxLength: 255 });
      await list.fields.addText("ParentId", { MaxLength: 36 });
      await list.fields.addChoice("ItemType", { Choices: ["section", "page"] });
      await list.fields.addText("Path", { MaxLength: 255 });
      await list.fields.addChoice("ContentType_", { Choices: ["md", "json"] });
      await list.fields.addNumber("Order", { MinimumValue: 0 });
    }
  }

  private async _ensureAppConfigList(): Promise<void> {
    await this._sp.web.lists.ensure(
      "EasiDocAppConfig",
      "Application settings for easi-doc",
      100 // Custom List
    );

    // Always try to add fields — no-op if they already exist
    const list = this._sp.web.lists.getByTitle("EasiDocAppConfig");
    try {
      await list.fields.addMultilineText("CopilotAgentUrl", {
        NumberOfLines: 2,
        RichText: false,
      });
    } catch {
      // Field already exists
    }
  }

  // ── App Config ──────────────────────────────────────────────────

  /**
   * Read app config from the EasiDocAppConfig list (single-item list).
   * Returns undefined if no config row exists yet.
   */
  public async getAppConfig(): Promise<Record<string, unknown> | undefined> {
    const items = await this._sp.web.lists.getByTitle("EasiDocAppConfig")
      .items
      .select("Id", "CopilotAgentUrl")
      .top(1)();
    return items.length > 0 ? items[0] : undefined;
  }

  /**
   * Save app config. Creates or updates the single config row.
   */
  public async saveAppConfig(properties: Record<string, unknown>): Promise<void> {
    const existing = await this.getAppConfig();
    if (existing) {
      await this._sp.web.lists.getByTitle("EasiDocAppConfig")
        .items.getById(existing.Id as number).update(properties);
    } else {
      await this._sp.web.lists.getByTitle("EasiDocAppConfig")
        .items.add({ Title: 'AppConfig', ...properties });
    }
  }

  // ── List Operations ───────────────────────────────────────────────

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  public async getListItems(listTitle: string, filter?: string, select?: string[], orderBy?: string): Promise<any[]> {
    let query = this._sp.web.lists.getByTitle(listTitle).items;
    if (select && select.length > 0) {
      query = query.select(...select);
    }
    if (filter) {
      query = query.filter(filter);
    }
    if (orderBy) {
      query = query.orderBy(orderBy, true);
    }
    return query();
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  public async addListItem(listTitle: string, properties: Record<string, unknown>): Promise<any> {
    return this._sp.web.lists.getByTitle(listTitle).items.add(properties);
  }

  public async updateListItem(listTitle: string, id: number, properties: Record<string, unknown>): Promise<void> {
    await this._sp.web.lists.getByTitle(listTitle).items.getById(id).update(properties);
  }

  public async deleteListItem(listTitle: string, id: number): Promise<void> {
    await this._sp.web.lists.getByTitle(listTitle).items.getById(id).recycle();
  }

  // ── File Operations ───────────────────────────────────────────────

  public async getFileContent(serverRelativeUrl: string): Promise<string> {
    const blob = await this._sp.web.getFileByServerRelativePath(serverRelativeUrl).getBlob();
    return blob.text();
  }

  public async uploadFile(folderServerRelativeUrl: string, fileName: string, content: string): Promise<void> {
    const folder = this._sp.web.getFolderByServerRelativePath(folderServerRelativeUrl);
    await folder.files.addUsingPath(fileName, content, { Overwrite: true });
  }

  public async uploadBinaryFile(folderServerRelativeUrl: string, fileName: string, content: ArrayBuffer): Promise<string> {
    const folder = this._sp.web.getFolderByServerRelativePath(folderServerRelativeUrl);
    const result = await folder.files.addUsingPath(fileName, content, { Overwrite: true });
    return result.ServerRelativeUrl;
  }

  public async renameFile(oldServerRelativeUrl: string, newServerRelativeUrl: string): Promise<void> {
    await this._sp.web
      .getFileByServerRelativePath(oldServerRelativeUrl)
      .moveByPath(newServerRelativeUrl, false);
  }

  public async deleteFile(serverRelativeUrl: string): Promise<void> {
    await this._sp.web.getFileByServerRelativePath(serverRelativeUrl).recycle();
  }

  // ── Folder Operations ─────────────────────────────────────────────

  public async ensureFolder(serverRelativeUrl: string): Promise<void> {
    // Recursively create all intermediate folders (like mkdir -p).
    // Uses parent.folders.addUsingPath(childName) to add subfolders
    // relative to a known parent, skipping the library root (index 0).
    const parts = serverRelativeUrl.split('/').filter(p => p);
    if (parts.length <= 1) return;

    let parentPath = '/' + parts[0]; // Document library root
    for (let i = 1; i < parts.length; i++) {
      const childName = parts[i];
      try {
        const parent = this._sp.web.getFolderByServerRelativePath(parentPath);
        await parent.folders.addUsingPath(childName);
      } catch {
        // Subfolder already exists — continue
      }
      parentPath += '/' + childName;
    }
  }

  public async deleteFolder(serverRelativeUrl: string): Promise<void> {
    await this._sp.web.getFolderByServerRelativePath(serverRelativeUrl).recycle();
  }

  // ── Folder Listing ──────────────────────────────────────────────────

  /**
   * List subfolders in a folder. Returns folder names (not full paths).
   */
  public async getSubfolders(serverRelativeUrl: string): Promise<string[]> {
    try {
      const folders = await this._sp.web
        .getFolderByServerRelativePath(serverRelativeUrl)
        .folders
        .select("Name")();
      return folders.map((f: { Name: string }) => f.Name);
    } catch {
      return [];
    }
  }

  /**
   * List files in a folder. Returns file names (not full paths).
   */
  public async getFiles(serverRelativeUrl: string): Promise<string[]> {
    try {
      const files = await this._sp.web
        .getFolderByServerRelativePath(serverRelativeUrl)
        .files
        .select("Name")();
      return files.map((f: { Name: string }) => f.Name);
    } catch {
      return [];
    }
  }

  // ── Search ─────────────────────────────────────────────────────────

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  public async search(queryText: string, rowLimit: number = 10, selectProperties?: string[]): Promise<any> {
    return this._sp.search({
      Querytext: queryText,
      RowLimit: rowLimit,
      SelectProperties: selectProperties || ["Title", "Path", "HitHighlightedSummary", "FileExtension"],
      TrimDuplicates: true,
    });
  }
}
