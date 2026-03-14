import * as React from 'react';
import {
  Panel, PanelType,
  TextField, Dropdown,
  PrimaryButton, DefaultButton, Stack,
  IDropdownOption,
} from '@fluentui/react';
import styles from './PageEditor.module.scss';

const TYPE_OPTIONS: IDropdownOption[] = [
  { key: 'md', text: 'Markdown (.txt)' },
  { key: 'json', text: 'JSON (.json)' },
];

export interface IPageEditorProps {
  isOpen: boolean;
  portalId: string;
  sectionId: string;
  sectionPath: string;
  existingContent?: string;
  existingTitle?: string;
  existingPath?: string;
  existingType?: 'md' | 'json';
  onSave: (title: string, path: string, content: string, type: 'md' | 'json', oldPath?: string) => Promise<void>;
  onDismiss: () => void;
}

export const PageEditor: React.FunctionComponent<IPageEditorProps> = (props) => {
  const {
    isOpen, sectionPath,
    existingContent, existingTitle, existingPath, existingType,
    onSave, onDismiss,
  } = props;

  const [title, setTitle] = React.useState<string>('');
  const [fileName, setFileName] = React.useState<string>('');
  const [content, setContent] = React.useState<string>('');
  const [type, setType] = React.useState<'md' | 'json'>('md');
  const [isSaving, setIsSaving] = React.useState<boolean>(false);

  const isEditing = !!existingPath;

  React.useEffect(() => {
    setTitle(existingTitle || '');
    setFileName(existingPath ? existingPath.split('/').pop() || '' : '');
    setContent(existingContent || '');
    setType(existingType || 'md');
  }, [existingTitle, existingPath, existingContent, existingType, isOpen]);

  const handleSave = React.useCallback(async (): Promise<void> => {
    if (!title.trim() || (!isEditing && !fileName.trim())) return;

    const ext = type === 'json' ? '.json' : '.txt';

    let path: string;
    let oldPath: string | undefined;

    if (isEditing) {
      // Derive new filename from the (possibly changed) title
      const slug = title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const existingExt = existingPath!.substring(existingPath!.lastIndexOf('.'));
      const newFileName = `${slug}${existingExt}`;
      const folderPath = existingPath!.substring(0, existingPath!.lastIndexOf('/'));
      path = `${folderPath}/${newFileName}`;
      oldPath = existingPath!;
    } else {
      const name = fileName.endsWith(ext) ? fileName : `${fileName}${ext}`;
      path = `${sectionPath}/${name}`;
    }

    setIsSaving(true);
    try {
      await onSave(title.trim(), path, content, type, oldPath);
      onDismiss();
    } catch (err) {
      console.error('Failed to save page:', err);
    } finally {
      setIsSaving(false);
    }
  }, [title, fileName, content, type, isEditing, existingPath, sectionPath, onSave, onDismiss]);

  return (
    <Panel
      isOpen={isOpen}
      onDismiss={onDismiss}
      type={PanelType.large}
      headerText={isEditing ? 'Edit Page' : 'Create Page'}
      isFooterAtBottom={true}
      onRenderFooterContent={() => (
        <Stack horizontal tokens={{ childrenGap: 8 }}>
          <PrimaryButton
            text={isSaving ? 'Saving...' : 'Save'}
            onClick={handleSave}
            disabled={isSaving || !title.trim() || (!isEditing && !fileName.trim())}
          />
          <DefaultButton text="Cancel" onClick={onDismiss} />
        </Stack>
      )}
    >
      <div className={styles.editorPanel}>
        <Stack tokens={{ childrenGap: 12 }} style={{ flexShrink: 0 }}>
          <TextField
            label="Title"
            value={title}
            onChange={(_, v) => setTitle(v || '')}
            required
          />
          {!isEditing && (
            <Stack horizontal tokens={{ childrenGap: 12 }}>
              <Stack.Item grow>
                <TextField
                  label="File Name"
                  value={fileName}
                  onChange={(_, v) => setFileName(v || '')}
                  placeholder="e.g., overview"
                  required
                />
              </Stack.Item>
              <Dropdown
                label="Type"
                selectedKey={type}
                options={TYPE_OPTIONS}
                onChange={(_, option) => { if (option) setType(option.key as 'md' | 'json'); }}
                style={{ width: 160 }}
              />
            </Stack>
          )}
        </Stack>
        <textarea
          className={styles.editorTextarea}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={type === 'md' ? '# Your markdown here...' : '{\n  "tables": []\n}'}
          spellCheck={false}
        />
      </div>
    </Panel>
  );
};
