import { SharePointService } from './SharePointService';
import { ISection, IPage } from '../models';

const INDEX_LIST = 'EasiDocContentIndex';

/**
 * Content file and content-index management.
 */
export class ContentService {
  private _spService: SharePointService;
  private _libraryName: string;

  public constructor(spService: SharePointService, libraryName: string) {
    this._spService = spService;
    this._libraryName = libraryName;
  }

  // ── Content Index ──────────────────────────────────────────────────

  /**
   * Get the full section→page tree for a portal.
   */
  public async getContentIndex(portalId: string): Promise<ISection[]> {
    const items = await this._spService.getListItems(
      INDEX_LIST,
      `PortalId eq '${portalId}'`,
      ['Id', 'Title', 'EasiDocId', 'PortalId', 'ParentId', 'ItemType', 'Path', 'ContentType_', 'Order'],
      'Order'
    );

    // Build sections
    const sections: ISection[] = [];
    const sectionMap = new Map<string, ISection>();

    // First pass: create section objects
    for (const item of items) {
      if (item.ItemType === 'section') {
        const section: ISection = {
          id: item.EasiDocId as string,
          portalId: item.PortalId as string,
          title: item.Title as string,
          path: item.Path as string,
          order: (item.Order as number) || 0,
          pages: [],
        };
        sections.push(section);
        sectionMap.set(section.id, section);
      }
    }

    // Second pass: attach pages to sections
    for (const item of items) {
      if (item.ItemType === 'page') {
        const page: IPage = {
          id: item.EasiDocId as string,
          title: item.Title as string,
          path: item.Path as string,
          type: (item.ContentType_ as 'md' | 'json') || 'md',
          order: (item.Order as number) || 0,
          createdAt: (item.Created as string) || new Date().toISOString(),
          modifiedAt: (item.Modified as string) || new Date().toISOString(),
        };

        const parentSection = sectionMap.get(item.ParentId as string);
        if (parentSection) {
          parentSection.pages.push(page);
        }
      }
    }

    // Sort sections and their pages by order
    sections.sort((a, b) => a.order - b.order);
    for (const section of sections) {
      section.pages.sort((a, b) => a.order - b.order);
    }

    return sections;
  }

  // ── Sync ──────────────────────────────────────────────────────────

  /**
   * Supported content file extensions.
   */
  private static readonly CONTENT_EXTENSIONS = new Set(['.txt', '.md', '.json']);

  /**
   * Sync the content index with the actual document library contents.
   * Adds index entries for files/folders found in the library but missing from the index.
   * Removes index entries whose files/folders no longer exist in the library.
   */
  public async syncContentIndex(portalId: string): Promise<void> {
    const siteUrl = this._spService.siteUrl;
    const portalFolderUrl = `${siteUrl}/${this._libraryName}/${portalId}`;

    // Get actual subfolders (sections) from the library
    const actualFolders = await this._spService.getSubfolders(portalFolderUrl);

    // Get current index entries
    const indexItems = await this._spService.getListItems(
      INDEX_LIST,
      `PortalId eq '${portalId}'`,
      ['Id', 'EasiDocId', 'ParentId', 'ItemType', 'Path', 'Title']
    );

    const indexedSections = indexItems.filter((i: Record<string, unknown>) => i.ItemType === 'section');
    const indexedPages = indexItems.filter((i: Record<string, unknown>) => i.ItemType === 'page');

    // Build lookup maps
    const sectionByPath = new Map<string, Record<string, unknown>>();
    for (const s of indexedSections) {
      sectionByPath.set(s.Path as string, s);
    }

    const pageByPath = new Map<string, Record<string, unknown>>();
    for (const p of indexedPages) {
      pageByPath.set(p.Path as string, p);
    }

    // --- Forward sync: add missing sections and pages ---
    for (const folderName of actualFolders) {
      // Skip hidden/system folders
      if (folderName.startsWith('_') || folderName.startsWith('.')) continue;

      let sectionId: string;

      if (!sectionByPath.has(folderName)) {
        // Section folder exists in library but not in index — add it
        sectionId = crypto.randomUUID();
        await this._spService.addListItem(INDEX_LIST, {
          Title: ContentService._titleFromFileName(folderName),
          EasiDocId: sectionId,
          PortalId: portalId,
          ParentId: '',
          ItemType: 'section',
          Path: folderName,
          Order: 999,
        });
      } else {
        sectionId = sectionByPath.get(folderName)!.EasiDocId as string;
      }

      // Scan files in this section folder
      const sectionFolderUrl = `${portalFolderUrl}/${folderName}`;
      const actualFiles = await this._spService.getFiles(sectionFolderUrl);

      for (const fileName of actualFiles) {
        const ext = fileName.lastIndexOf('.') >= 0
          ? fileName.substring(fileName.lastIndexOf('.')).toLowerCase()
          : '';
        if (!ContentService.CONTENT_EXTENSIONS.has(ext)) continue;

        const filePath = `${folderName}/${fileName}`;

        if (!pageByPath.has(filePath)) {
          // File exists in library but not in index — add it
          const contentType: 'md' | 'json' = ext === '.json' ? 'json' : 'md';
          await this._spService.addListItem(INDEX_LIST, {
            Title: ContentService._titleFromFileName(fileName),
            EasiDocId: crypto.randomUUID(),
            PortalId: portalId,
            ParentId: sectionId,
            ItemType: 'page',
            Path: filePath,
            ContentType_: contentType,
            Order: 999,
          });
        }
      }

      // --- Reverse sync for pages in this section: remove stale page entries ---
      const actualFileSet = new Set(actualFiles.map(f => `${folderName}/${f}`));
      const stalePages: number[] = [];
      pageByPath.forEach((item, path) => {
        if (path.startsWith(`${folderName}/`) && !actualFileSet.has(path)) {
          stalePages.push(item.Id as number);
        }
      });
      for (const id of stalePages) {
        await this._spService.deleteListItem(INDEX_LIST, id);
      }
    }

    // --- Reverse sync for sections: remove index entries for deleted folders ---
    const actualFolderSet = new Set(actualFolders);
    const staleSections: Array<{ id: number; easiDocId: string }> = [];
    sectionByPath.forEach((item, path) => {
      if (!actualFolderSet.has(path)) {
        staleSections.push({ id: item.Id as number, easiDocId: item.EasiDocId as string });
      }
    });
    for (const stale of staleSections) {
      // Delete orphan pages for this section
      const orphanPages: number[] = [];
      pageByPath.forEach((pageItem) => {
        if ((pageItem.ParentId as string) === stale.easiDocId) {
          orphanPages.push(pageItem.Id as number);
        }
      });
      for (const id of orphanPages) {
        await this._spService.deleteListItem(INDEX_LIST, id);
      }
      // Delete section
      await this._spService.deleteListItem(INDEX_LIST, stale.id);
    }
  }

  /**
   * Derive a human-readable title from a file or folder name.
   * e.g. "naming-conventions.txt" → "Naming Conventions"
   */
  private static _titleFromFileName(name: string): string {
    // Strip extension
    const dotIdx = name.lastIndexOf('.');
    const base = dotIdx >= 0 ? name.substring(0, dotIdx) : name;
    // Replace hyphens and underscores with spaces, then title-case
    return base
      .replace(/[-_]/g, ' ')
      .replace(/\b\w/g, c => c.toUpperCase());
  }

  // ── File Content ───────────────────────────────────────────────────

  /**
   * Read a content file from the document library.
   */
  public async getPageContent(portalId: string, contentPath: string): Promise<string> {
    const siteUrl = this._spService.siteUrl;
    const fileUrl = `${siteUrl}/${this._libraryName}/${portalId}/${contentPath}`;
    return this._spService.getFileContent(fileUrl);
  }

  // ── Page CRUD ──────────────────────────────────────────────────────

  /**
   * Save (create or update) a page: upload file + upsert content index entry.
   */
  public async savePage(
    portalId: string,
    sectionId: string,
    title: string,
    path: string,
    content: string,
    type: 'md' | 'json',
    oldPath?: string
  ): Promise<string> {
    const siteUrl = this._spService.siteUrl;
    const folderPath = path.substring(0, path.lastIndexOf('/'));
    const fileName = path.substring(path.lastIndexOf('/') + 1);
    const folderUrl = `${siteUrl}/${this._libraryName}/${portalId}/${folderPath}`;

    // Ensure folder exists before uploading
    await this._spService.ensureFolder(folderUrl);

    // If the path changed (rename), move the file first
    if (oldPath && oldPath !== path) {
      const oldFileUrl = `${siteUrl}/${this._libraryName}/${portalId}/${oldPath}`;
      const newFileUrl = `${siteUrl}/${this._libraryName}/${portalId}/${path}`;
      try {
        await this._spService.renameFile(oldFileUrl, newFileUrl);
      } catch {
        // File may not exist at old path — continue with upload
      }
    }

    // Upload file (overwrites after rename, or creates new)
    await this._spService.uploadFile(folderUrl, fileName, content);

    // Look up index entry by old path (if renamed) or current path
    const lookupPath = oldPath || path;
    const existing = await this._spService.getListItems(
      INDEX_LIST,
      `PortalId eq '${portalId}' and Path eq '${lookupPath}' and ItemType eq 'page'`,
      ['Id', 'EasiDocId']
    );

    const now = new Date().toISOString();

    if (existing.length > 0) {
      // Update existing — include new path if renamed
      const updates: Record<string, unknown> = {
        Title: title,
        Modified: now,
      };
      if (oldPath && oldPath !== path) {
        updates.Path = path;
      }
      await this._spService.updateListItem(INDEX_LIST, existing[0].Id as number, updates);
      return existing[0].EasiDocId as string;
    } else {
      // Create new entry
      const pageId = crypto.randomUUID();
      await this._spService.addListItem(INDEX_LIST, {
        Title: title,
        EasiDocId: pageId,
        PortalId: portalId,
        ParentId: sectionId,
        ItemType: 'page',
        Path: path,
        ContentType_: type,
        Order: 999,
      });
      return pageId;
    }
  }

  /**
   * Delete a page: remove file + content index entry.
   */
  public async deletePage(portalId: string, contentPath: string): Promise<void> {
    // Delete file
    const siteUrl = this._spService.siteUrl;
    const fileUrl = `${siteUrl}/${this._libraryName}/${portalId}/${contentPath}`;
    try {
      await this._spService.deleteFile(fileUrl);
    } catch {
      // File may not exist
    }

    // Delete index entry
    const items = await this._spService.getListItems(
      INDEX_LIST,
      `PortalId eq '${portalId}' and Path eq '${contentPath}' and ItemType eq 'page'`,
      ['Id']
    );
    for (const item of items) {
      await this._spService.deleteListItem(INDEX_LIST, item.Id as number);
    }
  }

  // ── Section CRUD ───────────────────────────────────────────────────

  /**
   * Add a new section: create folder + content index entry.
   */
  public async addSection(portalId: string, title: string, folderName: string): Promise<string> {
    const siteUrl = this._spService.siteUrl;
    const folderUrl = `${siteUrl}/${this._libraryName}/${portalId}/${folderName}`;
    await this._spService.ensureFolder(folderUrl);

    const sectionId = crypto.randomUUID();
    await this._spService.addListItem(INDEX_LIST, {
      Title: title,
      EasiDocId: sectionId,
      PortalId: portalId,
      ParentId: '',
      ItemType: 'section',
      Path: folderName,
      Order: 999,
    });

    return sectionId;
  }

  /**
   * Rename a section (title only, not folder).
   */
  public async renameSection(sectionEasiDocId: string, newTitle: string): Promise<void> {
    const items = await this._spService.getListItems(
      INDEX_LIST,
      `EasiDocId eq '${sectionEasiDocId}' and ItemType eq 'section'`,
      ['Id']
    );

    if (items.length > 0) {
      await this._spService.updateListItem(INDEX_LIST, items[0].Id as number, { Title: newTitle });
    }
  }

  /**
   * Delete a section: remove folder + all child page index entries + section index entry.
   */
  public async deleteSection(portalId: string, sectionEasiDocId: string, folderName: string): Promise<void> {
    // Delete child pages from index
    const childPages = await this._spService.getListItems(
      INDEX_LIST,
      `ParentId eq '${sectionEasiDocId}' and ItemType eq 'page'`,
      ['Id']
    );
    for (const page of childPages) {
      await this._spService.deleteListItem(INDEX_LIST, page.Id as number);
    }

    // Delete section from index
    const sectionItems = await this._spService.getListItems(
      INDEX_LIST,
      `EasiDocId eq '${sectionEasiDocId}' and ItemType eq 'section'`,
      ['Id']
    );
    for (const item of sectionItems) {
      await this._spService.deleteListItem(INDEX_LIST, item.Id as number);
    }

    // Delete folder
    const siteUrl = this._spService.siteUrl;
    const folderUrl = `${siteUrl}/${this._libraryName}/${portalId}/${folderName}`;
    try {
      await this._spService.deleteFolder(folderUrl);
    } catch {
      // Folder may not exist
    }
  }
}
