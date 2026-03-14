import * as React from 'react';
import {
  Dialog, DialogType, DialogFooter,
  TextField, Dropdown,
  PrimaryButton, DefaultButton,
  MessageBar, MessageBarType,
  IDropdownOption,
} from '@fluentui/react';
import styles from './UploadDialog.module.scss';
import { IPortal, ISection } from '../../models';

// ── Types ────────────────────────────────────────────────────────

export interface IConvertedFile {
  title: string;
  content: string;
  type: 'md' | 'json';
  originalName: string;
}

export interface IUploadDialogProps {
  isOpen: boolean;
  files: IConvertedFile[];
  portals: IPortal[];
  contentIndices: Map<string, ISection[]>;
  defaultPortalId?: string;
  defaultSectionId?: string;
  onSave: (portalId: string, sectionId: string, title: string, path: string, content: string, type: 'md' | 'json') => Promise<void>;
  onCreateSection: (portalId: string, title: string, folderName: string) => Promise<string>;
  onDismiss: () => void;
}

// ── Helpers (before main component for no-use-before-define) ─────

const NEW_SECTION_KEY = '__new_section__';
const PREVIEW_LIMIT = 800;

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// ── Component ────────────────────────────────────────────────────

export const UploadDialog: React.FunctionComponent<IUploadDialogProps> = (props) => {
  const {
    isOpen, files, portals, contentIndices,
    defaultPortalId, defaultSectionId,
    onSave, onCreateSection, onDismiss,
  } = props;

  const [currentIndex, setCurrentIndex] = React.useState<number>(0);
  const [portalId, setPortalId] = React.useState<string>('');
  const [sectionId, setSectionId] = React.useState<string>('');
  const [newSectionName, setNewSectionName] = React.useState<string>('');
  const [title, setTitle] = React.useState<string>('');
  const [isSaving, setIsSaving] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string>('');

  const currentFile = files[currentIndex];
  const isBatch = files.length > 1;

  // Reset state when dialog opens or file changes
  React.useEffect(() => {
    if (isOpen && currentFile) {
      setPortalId(defaultPortalId || (portals.length > 0 ? portals[0].id : ''));
      setSectionId(defaultSectionId || '');
      setNewSectionName('');
      setTitle(currentFile.title);
      setError('');
    }
    if (isOpen) {
      setCurrentIndex(0);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Update title when currentIndex changes (batch)
  React.useEffect(() => {
    if (currentFile) {
      setTitle(currentFile.title);
      setError('');
    }
  }, [currentIndex, currentFile]);

  // Auto-select first section when portal changes
  React.useEffect(() => {
    if (!defaultSectionId && portalId) {
      const sections = contentIndices.get(portalId) || [];
      setSectionId(sections.length > 0 ? sections[0].id : NEW_SECTION_KEY);
    }
  }, [portalId, contentIndices, defaultSectionId]);

  // Build dropdown options
  const portalOptions: IDropdownOption[] = React.useMemo(() =>
    portals.map(p => ({ key: p.id, text: p.title })),
    [portals]
  );

  const sectionOptions: IDropdownOption[] = React.useMemo(() => {
    const sections = contentIndices.get(portalId) || [];
    const opts: IDropdownOption[] = sections.map(s => ({ key: s.id, text: s.title }));
    opts.push({ key: NEW_SECTION_KEY, text: '+ New Section...' });
    return opts;
  }, [portalId, contentIndices]);

  const handleUpload = React.useCallback(async (): Promise<void> => {
    if (!currentFile || !portalId || !title.trim()) return;

    let targetSectionId = sectionId;
    let targetSectionPath = '';

    // Resolve section
    if (sectionId === NEW_SECTION_KEY) {
      if (!newSectionName.trim()) {
        setError('Please enter a section name.');
        return;
      }
      const folderName = slugify(newSectionName);
      if (!folderName) {
        setError('Section name must contain at least one letter or number.');
        return;
      }
      setIsSaving(true);
      try {
        // onCreateSection returns the new section's UUID
        const newSectionId = await onCreateSection(portalId, newSectionName.trim(), folderName);
        targetSectionId = newSectionId;
        targetSectionPath = folderName;
      } catch {
        setError('Failed to create section.');
        setIsSaving(false);
        return;
      }
    } else {
      const sections = contentIndices.get(portalId) || [];
      const section = sections.find(s => s.id === sectionId);
      if (section) {
        targetSectionPath = section.path;
      }
    }

    if (!targetSectionPath) {
      setError('Could not resolve section path.');
      setIsSaving(false);
      return;
    }

    const ext = currentFile.type === 'json' ? '.json' : '.txt';
    const fileName = slugify(title) + ext;
    const path = `${targetSectionPath}/${fileName}`;

    setIsSaving(true);
    setError('');
    try {
      await onSave(portalId, targetSectionId, title.trim(), path, currentFile.content, currentFile.type);

      // Move to next file or close
      if (currentIndex < files.length - 1) {
        setCurrentIndex(prev => prev + 1);
        setIsSaving(false);
      } else {
        onDismiss();
      }
    } catch (err) {
      console.error('Failed to upload file:', err);
      setError('Failed to upload file. Check the console for details.');
      setIsSaving(false);
    }
  }, [currentFile, portalId, sectionId, newSectionName, title, currentIndex, files.length, contentIndices, onSave, onCreateSection, onDismiss]);

  const handleSkip = React.useCallback((): void => {
    if (currentIndex < files.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      onDismiss();
    }
  }, [currentIndex, files.length, onDismiss]);

  if (!currentFile) return React.createElement(React.Fragment);

  const previewText = currentFile.content.length > PREVIEW_LIMIT
    ? currentFile.content.substring(0, PREVIEW_LIMIT) + '\n... (truncated)'
    : currentFile.content;

  return (
    <Dialog
      hidden={!isOpen}
      onDismiss={onDismiss}
      dialogContentProps={{
        type: DialogType.largeHeader,
        title: 'Upload File',
      }}
      modalProps={{ isBlocking: true }}
      minWidth={520}
    >
      {isBatch && (
        <div className={styles.batchIndicator}>
          File {currentIndex + 1} of {files.length}: {currentFile.originalName}
        </div>
      )}

      {error && (
        <MessageBar className={styles.errorBar} messageBarType={MessageBarType.error} onDismiss={() => setError('')}>
          {error}
        </MessageBar>
      )}

      <Dropdown
        label="Portal"
        selectedKey={portalId}
        options={portalOptions}
        onChange={(_, opt) => { if (opt) setPortalId(opt.key as string); }}
        required
      />

      <Dropdown
        label="Section"
        selectedKey={sectionId}
        options={sectionOptions}
        onChange={(_, opt) => { if (opt) { setSectionId(opt.key as string); setNewSectionName(''); } }}
        required
      />

      {sectionId === NEW_SECTION_KEY && (
        <TextField
          label="New Section Name"
          value={newSectionName}
          onChange={(_, v) => setNewSectionName(v || '')}
          placeholder="e.g., Getting Started"
          required
        />
      )}

      <TextField
        label="Title"
        value={title}
        onChange={(_, v) => setTitle(v || '')}
        required
      />

      <div className={styles.previewContainer}>
        <div className={styles.previewLabel}>
          Preview <span className={styles.typeBadge}>{currentFile.type.toUpperCase()}</span>
        </div>
        <div className={styles.previewBox}>{previewText}</div>
      </div>

      <DialogFooter>
        {isBatch && (
          <DefaultButton text="Skip" onClick={handleSkip} disabled={isSaving} />
        )}
        <DefaultButton text="Cancel" onClick={onDismiss} />
        <PrimaryButton
          text={isSaving ? 'Uploading...' : 'Upload'}
          onClick={handleUpload}
          disabled={isSaving || !title.trim() || !portalId}
        />
      </DialogFooter>
    </Dialog>
  );
};
