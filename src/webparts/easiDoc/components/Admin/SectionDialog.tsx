import * as React from 'react';
import { Dialog, DialogType, DialogFooter, TextField, PrimaryButton, DefaultButton } from '@fluentui/react';

export interface ISectionDialogProps {
  isOpen: boolean;
  portalId: string;
  existingTitle?: string; // If provided, renaming; otherwise creating
  onSave: (title: string, folderName: string) => Promise<void>;
  onDismiss: () => void;
}

export const SectionDialog: React.FunctionComponent<ISectionDialogProps> = (props) => {
  const { isOpen, existingTitle, onSave, onDismiss } = props;

  const [title, setTitle] = React.useState<string>('');
  const [isSaving, setIsSaving] = React.useState<boolean>(false);

  React.useEffect(() => {
    setTitle(existingTitle || '');
  }, [existingTitle, isOpen]);

  const handleSave = React.useCallback(async (): Promise<void> => {
    if (!title.trim()) return;

    const folderName = title.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    if (!folderName) return;

    setIsSaving(true);
    try {
      await onSave(title.trim(), folderName);
      onDismiss();
    } catch (err) {
      console.error('Failed to save section:', err);
    } finally {
      setIsSaving(false);
    }
  }, [title, onSave, onDismiss]);

  return (
    <Dialog
      hidden={!isOpen}
      onDismiss={onDismiss}
      dialogContentProps={{
        type: DialogType.normal,
        title: existingTitle ? 'Rename Section' : 'Create Section',
      }}
      modalProps={{ isBlocking: true }}
    >
      <TextField
        label="Section Title"
        value={title}
        onChange={(_, v) => setTitle(v || '')}
        required
        autoFocus
      />
      <DialogFooter>
        <PrimaryButton
          text={isSaving ? 'Saving...' : 'Save'}
          onClick={handleSave}
          disabled={isSaving || !title.trim()}
        />
        <DefaultButton text="Cancel" onClick={onDismiss} />
      </DialogFooter>
    </Dialog>
  );
};
