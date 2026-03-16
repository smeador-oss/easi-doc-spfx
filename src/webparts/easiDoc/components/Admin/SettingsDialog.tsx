import * as React from 'react';
import {
  Panel, PanelType,
  TextField, MessageBar, MessageBarType,
  PrimaryButton, DefaultButton, Stack,
} from '@fluentui/react';

export interface ISettingsDialogProps {
  isOpen: boolean;
  copilotAgentUrl: string;
  onSave: (settings: { copilotAgentUrl?: string }) => Promise<void>;
  onDismiss: () => void;
}

export const SettingsDialog: React.FunctionComponent<ISettingsDialogProps> = (props) => {
  const { isOpen, copilotAgentUrl, onSave, onDismiss } = props;

  const [agentUrl, setAgentUrl] = React.useState<string>('');
  const [isSaving, setIsSaving] = React.useState<boolean>(false);
  const [errorMsg, setErrorMsg] = React.useState<string>('');

  React.useEffect(() => {
    setAgentUrl(copilotAgentUrl || '');
    setErrorMsg('');
  }, [copilotAgentUrl, isOpen]);

  const handleSave = React.useCallback(async (): Promise<void> => {
    setIsSaving(true);
    setErrorMsg('');
    try {
      await onSave({ copilotAgentUrl: agentUrl.trim() });
    } catch (err) {
      console.error('Failed to save settings:', err);
      setErrorMsg(`Save failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsSaving(false);
    }
  }, [agentUrl, onSave]);

  return (
    <Panel
      isOpen={isOpen}
      onDismiss={onDismiss}
      type={PanelType.medium}
      headerText="Settings"
      isFooterAtBottom={true}
      onRenderFooterContent={() => (
        <Stack horizontal tokens={{ childrenGap: 8 }}>
          <PrimaryButton
            text={isSaving ? 'Saving...' : 'Save'}
            onClick={handleSave}
            disabled={isSaving}
          />
          <DefaultButton text="Cancel" onClick={onDismiss} />
        </Stack>
      )}
    >
      <Stack tokens={{ childrenGap: 16 }} style={{ marginTop: 16 }}>
        {errorMsg && (
          <MessageBar messageBarType={MessageBarType.error}>{errorMsg}</MessageBar>
        )}
        <TextField
          label="Copilot Agent URL"
          description="URL to a Copilot Studio agent or chatbot. Leave blank to hide the chat button."
          value={agentUrl}
          onChange={(_, v) => setAgentUrl(v || '')}
          placeholder="https://copilotstudio.microsoft.com/..."
        />
      </Stack>
    </Panel>
  );
};
