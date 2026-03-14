import * as React from 'react';
import { Spinner, SpinnerSize } from '@fluentui/react';
import { marked } from 'marked';
import hljs from 'highlight.js';
import mermaid from 'mermaid';
import styles from './MarkdownViewer.module.scss';
import { useAppContext } from '../../context/useAppContext';
import { extractHeadings, resolveRelativePath, slugify, IHeading } from '../../utils/markdownUtils';
import { ViewType } from '../../models';

// Initialize mermaid once
mermaid.initialize({ startOnLoad: false, theme: 'default' });

export interface IMarkdownViewerProps {
  onHeadingsChange?: (headings: IHeading[]) => void;
}

export const MarkdownViewer: React.FunctionComponent<IMarkdownViewerProps> = (props) => {
  const { onHeadingsChange } = props;
  const { navigation, contentService, navigateTo } = useAppContext();

  const [content, setContent] = React.useState<string>('');
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | undefined>(undefined);

  // eslint-disable-next-line @rushstack/no-new-null
  const contentRef = React.useRef<HTMLDivElement>(null);

  const portalId = navigation.currentPortalId;
  const contentPath = navigation.currentContentPath;

  // Load content when path changes
  React.useEffect(() => {
    if (!portalId || !contentPath) return;

    let cancelled = false;
    setIsLoading(true);
    setError(undefined);

    contentService.getPageContent(portalId, contentPath)
      .then(raw => {
        if (!cancelled) {
          setContent(raw);
          setIsLoading(false);
        }
      })
      .catch(err => {
        if (!cancelled) {
          console.error('Failed to load content:', err);
          setError('Failed to load this page. The file may not exist.');
          setIsLoading(false);
        }
      });

    return () => { cancelled = true; };
  }, [portalId, contentPath, contentService]);

  // Parse markdown and post-process after render
  React.useEffect(() => {
    if (!contentRef.current || isLoading || error) return;

    const container = contentRef.current;

    // Render Mermaid diagrams — find code blocks with class "language-mermaid"
    let mermaidId = 0;
    container.querySelectorAll('pre code.language-mermaid').forEach((block) => {
      const pre = block.parentElement;
      if (!pre) return;
      const source = block.textContent || '';
      const div = document.createElement('div');
      div.className = 'mermaid';
      div.id = `mermaid-${Date.now()}-${mermaidId++}`;
      div.textContent = source;
      pre.replaceWith(div);
    });
    mermaid.run({ nodes: container.querySelectorAll('.mermaid') }).catch(err => {
      console.warn('Mermaid rendering error:', err);
    });

    // Syntax highlighting (skip mermaid blocks since they've been replaced)
    container.querySelectorAll('pre code').forEach((block) => {
      hljs.highlightElement(block as HTMLElement);
    });

    // Add IDs to headings and extract for ToC BEFORE adding anchor links
    container.querySelectorAll('h2, h3, h4').forEach((heading) => {
      const text = heading.textContent || '';
      heading.id = slugify(text);
    });

    // Extract headings for ToC (before anchors are appended)
    const headings = extractHeadings(container);
    if (onHeadingsChange) {
      onHeadingsChange(headings);
    }

    // Add anchor links to headings (after extraction so '#' isn't in ToC text)
    container.querySelectorAll('h2, h3, h4').forEach((heading) => {
      if (!heading.querySelector('.heading-anchor')) {
        const anchor = document.createElement('a');
        anchor.className = 'heading-anchor';
        anchor.href = `#${heading.id}`;
        anchor.textContent = '#';
        anchor.addEventListener('click', (e) => {
          e.preventDefault();
          heading.scrollIntoView({ behavior: 'smooth' });
        });
        heading.appendChild(anchor);
      }
    });
  }, [content, isLoading, error, onHeadingsChange]);

  // Intercept link clicks for internal navigation
  const handleClick = React.useCallback((e: React.MouseEvent<HTMLDivElement>): void => {
    const target = e.target as HTMLElement;
    const anchor = target.closest('a');
    if (!anchor) return;

    const href = anchor.getAttribute('href');
    if (!href) return;

    // External links — let browser handle them
    if (href.startsWith('http://') || href.startsWith('https://')) return;

    // Heading anchor links — scroll
    if (href.startsWith('#')) {
      e.preventDefault();
      const targetId = href.substring(1);
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }

    // Internal .md, .txt, or .json links
    if (href.endsWith('.md') || href.endsWith('.txt') || href.endsWith('.json')) {
      e.preventDefault();
      if (portalId && contentPath) {
        const resolved = resolveRelativePath(contentPath, href);
        const view: ViewType = href.endsWith('.json') ? 'json-catalogue' : 'markdown';
        navigateTo(view, portalId, resolved);
      }
    }
  }, [portalId, contentPath, navigateTo]);

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <Spinner size={SpinnerSize.large} label="Loading content..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.errorState}>
        <p>{error}</p>
      </div>
    );
  }

  // Parse markdown to HTML
  const html = marked.parse(content, { gfm: true, breaks: false }) as string;

  return (
    <div className={styles.viewer}>
      <div
        ref={contentRef}
        className={styles.markdownContent}
        onClick={handleClick}
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
};
