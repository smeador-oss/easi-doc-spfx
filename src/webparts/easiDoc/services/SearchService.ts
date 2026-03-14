import { SharePointService } from './SharePointService';

export interface ISearchResult {
  title: string;
  path: string;            // Content path relative to library (e.g., "portal/section/page.md")
  portalId: string;
  snippet: string;
  fileType: string;
}

/**
 * Full-text search using SharePoint Search REST API.
 */
export class SearchService {
  private _spService: SharePointService;
  private _libraryName: string;

  public constructor(spService: SharePointService, libraryName: string) {
    this._spService = spService;
    this._libraryName = libraryName;
  }

  /**
   * Search content across all portals (or a specific portal).
   */
  public async search(query: string, portalId?: string, limit: number = 10): Promise<ISearchResult[]> {
    const siteUrl = this._spService.siteUrl;
    const scopePath = portalId
      ? `${siteUrl}/${this._libraryName}/${portalId}`
      : `${siteUrl}/${this._libraryName}`;

    const queryText = `${query} path:"${scopePath}"`;

    const results = await this._spService.search(
      queryText,
      limit,
      ["Title", "Path", "HitHighlightedSummary", "FileExtension", "ParentLink"]
    );

    return results.PrimarySearchResults.map((r: Record<string, string>) =>
      this._mapSearchResult(r)
    );
  }

  private _mapSearchResult(raw: Record<string, string>): ISearchResult {
    const fullPath = raw.Path || '';
    const contentPath = this._extractContentPath(fullPath);
    const portalId = this._extractPortalId(contentPath);

    return {
      title: raw.Title || 'Untitled',
      path: contentPath,
      portalId,
      snippet: this._stripHtml(raw.HitHighlightedSummary || ''),
      fileType: raw.FileExtension || '',
    };
  }

  /**
   * Extract the path relative to the document library root.
   * e.g., "https://tenant.sharepoint.com/sites/site/EasiDocContent/portal/section/page.md"
   * -> "portal/section/page.md"
   */
  private _extractContentPath(fullPath: string): string {
    const librarySegment = `/${this._libraryName}/`;
    const idx = fullPath.indexOf(librarySegment);
    if (idx === -1) return fullPath;
    return fullPath.substring(idx + librarySegment.length);
  }

  /**
   * Extract portalId from a content path (first path segment).
   */
  private _extractPortalId(contentPath: string): string {
    const parts = contentPath.split('/');
    return parts[0] || '';
  }

  /**
   * Strip HTML tags from search snippet.
   */
  private _stripHtml(html: string): string {
    return html.replace(/<[^>]*>/g, '');
  }
}
