export interface IPage {
  id: string;          // UUID v4
  title: string;
  path: string;        // Relative path from portal root (e.g., "section/page.md")
  type: 'md' | 'json';
  order: number;
  createdAt: string;   // ISO 8601
  modifiedAt: string;  // ISO 8601
}

export interface ISection {
  id: string;          // UUID v4
  portalId: string;
  title: string;
  path: string;        // Folder name relative to portal root
  order: number;
  pages: IPage[];
}
