export interface IHeading {
  id: string;
  text: string;
  level: number; // 2 or 3
}

/**
 * Generate a URL-safe slug from heading text.
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

/**
 * Extract h2 and h3 headings from rendered HTML for table of contents.
 */
export function extractHeadings(container: HTMLElement): IHeading[] {
  const headings: IHeading[] = [];
  const elements = container.querySelectorAll('h2, h3');

  elements.forEach((el) => {
    const text = el.textContent || '';
    const id = el.id || slugify(text);
    const level = el.tagName === 'H2' ? 2 : 3;

    // Ensure the heading has an ID for anchor linking
    if (!el.id) {
      el.id = id;
    }

    headings.push({ id, text, level });
  });

  return headings;
}

/**
 * Resolve a relative path from a base content path.
 * e.g., resolveRelativePath("section/page.md", "../other-section/file.md")
 *       -> "other-section/file.md"
 */
export function resolveRelativePath(basePath: string, relativePath: string): string {
  // Get the directory of the base path
  const baseDir = basePath.substring(0, basePath.lastIndexOf('/'));
  const parts = baseDir.split('/').filter(Boolean);

  for (const segment of relativePath.split('/')) {
    if (segment === '..') {
      parts.pop();
    } else if (segment !== '.') {
      parts.push(segment);
    }
  }

  return parts.join('/');
}
