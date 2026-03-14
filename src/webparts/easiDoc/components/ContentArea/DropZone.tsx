import * as React from 'react';
import { Icon } from '@fluentui/react';
import styles from './DropZone.module.scss';
import { IConvertedFile } from '../Admin/UploadDialog';

// ── Helpers ──────────────────────────────────────────────────────

const ACCEPTED_EXTENSIONS = ['.md', '.txt', '.json'];

function humanizeFilename(name: string): string {
  const base = name.replace(/\.(md|txt|json)$/i, '');
  return base
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase())
    .trim();
}

function getFileExtension(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot >= 0 ? name.substring(dot).toLowerCase() : '';
}

function hasDragFiles(e: React.DragEvent): boolean {
  if (e.dataTransfer.types) {
    for (let i = 0; i < e.dataTransfer.types.length; i++) {
      if (e.dataTransfer.types[i] === 'Files') return true;
    }
  }
  return false;
}

async function convertFile(file: File): Promise<IConvertedFile | undefined> {
  const ext = getFileExtension(file.name);
  if (!ACCEPTED_EXTENSIONS.includes(ext)) return undefined;

  const content = await file.text();
  const type: 'md' | 'json' = ext === '.json' ? 'json' : 'md';

  // Validate and pretty-print JSON
  let finalContent = content;
  if (type === 'json') {
    try {
      const parsed = JSON.parse(content);
      finalContent = JSON.stringify(parsed, undefined, 2);
    } catch {
      // Invalid JSON — still allow upload, user can fix later
    }
  }

  return {
    title: humanizeFilename(file.name),
    content: finalContent,
    type,
    originalName: file.name,
  };
}

// ── Component ────────────────────────────────────────────────────

export interface IDropZoneProps {
  onFilesDropped: (files: IConvertedFile[]) => void;
}

export const DropZone: React.FunctionComponent<IDropZoneProps> = (props) => {
  const { onFilesDropped } = props;
  const [isDragOver, setIsDragOver] = React.useState<boolean>(false);
  const dragCounterRef = React.useRef<number>(0);

  const handleDragEnter = React.useCallback((e: React.DragEvent): void => {
    e.preventDefault();
    e.stopPropagation();
    if (!hasDragFiles(e)) return;
    dragCounterRef.current++;
    if (dragCounterRef.current === 1) {
      setIsDragOver(true);
    }
  }, []);

  const handleDragOver = React.useCallback((e: React.DragEvent): void => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
  }, []);

  const handleDragLeave = React.useCallback((e: React.DragEvent): void => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current--;
    if (dragCounterRef.current <= 0) {
      dragCounterRef.current = 0;
      setIsDragOver(false);
    }
  }, []);

  const handleDrop = React.useCallback(async (e: React.DragEvent): Promise<void> => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current = 0;
    setIsDragOver(false);

    const droppedFiles = Array.from(e.dataTransfer.files);
    const converted: IConvertedFile[] = [];

    for (const file of droppedFiles) {
      const result = await convertFile(file);
      if (result) {
        converted.push(result);
      }
    }

    if (converted.length > 0) {
      onFilesDropped(converted);
    }
  }, [onFilesDropped]);

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      style={{ position: 'relative', height: '100%' }}
    >
      {isDragOver && (
        <div className={styles.dropZoneOverlay}>
          <div className={styles.dropZoneContent}>
            <Icon className={styles.dropZoneIcon} iconName="Upload" />
            <div className={styles.dropZoneText}>Drop files to upload</div>
            <div className={styles.dropZoneHint}>.md, .txt, .json</div>
          </div>
        </div>
      )}
      {props.children}
    </div>
  );
};
