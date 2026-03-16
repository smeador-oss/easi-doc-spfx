import * as React from 'react';
import {
  Panel, PanelType,
  TextField, Dropdown, SpinButton,
  PrimaryButton, DefaultButton, IconButton, Stack, Label,
  IDropdownOption, Separator,
} from '@fluentui/react';
import { IPortal, IWelcomeCard, IWelcomeConfig } from '../../models';

const ICON_OPTIONS: IDropdownOption[] = [
  { key: 'book', text: 'Book' },
  { key: 'database', text: 'Database' },
  { key: 'chart', text: 'Chart' },
  { key: 'code', text: 'Code' },
  { key: 'settings', text: 'Settings' },
  { key: 'shield', text: 'Shield' },
  { key: 'people', text: 'People' },
  { key: 'cloud', text: 'Cloud' },
];

const CARD_ICON_OPTIONS: IDropdownOption[] = [
  { key: 'file', text: 'File' },
  { key: 'folder', text: 'Folder' },
  { key: 'book', text: 'Book' },
  { key: 'database', text: 'Database' },
  { key: 'chart', text: 'Chart' },
  { key: 'code', text: 'Code' },
  { key: 'settings', text: 'Settings' },
];

// ── Welcome Card Row ──────────────────────────────────────────────

interface ICardRowProps {
  card: IWelcomeCard;
  index: number;
  onChange: (index: number, card: IWelcomeCard) => void;
  onRemove: (index: number) => void;
}

const CardRow: React.FunctionComponent<ICardRowProps> = (cardProps) => {
  const { card, index, onChange, onRemove } = cardProps;

  return (
    <Stack tokens={{ childrenGap: 6 }} styles={{ root: { padding: '8px 0', borderBottom: '1px solid #edebe9' } }}>
      <Stack horizontal tokens={{ childrenGap: 8 }} verticalAlign="end">
        <Stack.Item grow>
          <TextField
            label="Title"
            value={card.title}
            onChange={(_, v) => onChange(index, { ...card, title: v || '' })}
          />
        </Stack.Item>
        <Dropdown
          label="Icon"
          selectedKey={card.icon || 'file'}
          options={CARD_ICON_OPTIONS}
          styles={{ root: { width: 110 } }}
          onChange={(_, option) => { if (option) onChange(index, { ...card, icon: option.key as string }); }}
        />
        <IconButton
          iconProps={{ iconName: 'Delete' }}
          title="Remove card"
          onClick={() => onRemove(index)}
          styles={{ root: { marginBottom: 2 } }}
        />
      </Stack>
      <TextField
        label="Description"
        value={card.description}
        onChange={(_, v) => onChange(index, { ...card, description: v || '' })}
      />
      <TextField
        label="Link (relative path to page)"
        value={card.link}
        onChange={(_, v) => onChange(index, { ...card, link: v || '' })}
        placeholder="e.g., getting-started/overview.txt"
      />
    </Stack>
  );
};

// ── Portal Dialog ─────────────────────────────────────────────────

export interface IPortalDialogProps {
  isOpen: boolean;
  portal?: IPortal; // If provided, editing; otherwise creating
  onSave: (data: {
    id: string;
    title: string;
    subtitle: string;
    icon: string;
    order: number;
    welcomeConfig?: IWelcomeConfig;
    heroImageFile?: File;
  }) => Promise<void>;
  onDismiss: () => void;
}

export const PortalDialog: React.FunctionComponent<IPortalDialogProps> = (props) => {
  const { isOpen, portal, onSave, onDismiss } = props;

  // Basic fields
  const [portalId, setPortalId] = React.useState<string>('');
  const [title, setTitle] = React.useState<string>('');
  const [subtitle, setSubtitle] = React.useState<string>('');
  const [icon, setIcon] = React.useState<string>('book');
  const [order, setOrder] = React.useState<number>(999);

  // Welcome config
  const [welcomeTitle, setWelcomeTitle] = React.useState<string>('');
  const [welcomeSubtitle, setWelcomeSubtitle] = React.useState<string>('');
  const [cards, setCards] = React.useState<IWelcomeCard[]>([]);
  const [heroImageFile, setHeroImageFile] = React.useState<File | undefined>(undefined);
  const [heroImagePreview, setHeroImagePreview] = React.useState<string>('');
  const [isSaving, setIsSaving] = React.useState<boolean>(false);

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  // Populate form when editing
  React.useEffect(() => {
    if (portal) {
      setPortalId(portal.id);
      setTitle(portal.title);
      setSubtitle(portal.subtitle);
      setIcon(portal.icon);
      setOrder(portal.order);
      setWelcomeTitle(portal.welcomeConfig?.title || '');
      setWelcomeSubtitle(portal.welcomeConfig?.subtitle || '');
      setCards(portal.welcomeConfig?.cards ? [...portal.welcomeConfig.cards] : []);
      setHeroImagePreview(portal.welcomeConfig?.heroImage || '');
    } else {
      setPortalId('');
      setTitle('');
      setSubtitle('');
      setIcon('book');
      setOrder(999);
      setWelcomeTitle('');
      setWelcomeSubtitle('');
      setCards([]);
      setHeroImagePreview('');
    }
    setHeroImageFile(undefined);
  }, [portal, isOpen]);

  const handleHeroFileChange = React.useCallback((e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file) return;
    setHeroImageFile(file);
    // Create a local preview URL
    const url = URL.createObjectURL(file);
    setHeroImagePreview(url);
    // Reset input so re-selecting the same file still fires onChange
    e.target.value = '';
  }, []);

  const handleRemoveHero = React.useCallback((): void => {
    setHeroImageFile(undefined);
    setHeroImagePreview('');
  }, []);

  const handleCardChange = React.useCallback((index: number, card: IWelcomeCard): void => {
    setCards(prev => {
      const next = [...prev];
      next[index] = card;
      return next;
    });
  }, []);

  const handleCardRemove = React.useCallback((index: number): void => {
    setCards(prev => prev.filter((_, i) => i !== index));
  }, []);

  const handleAddCard = React.useCallback((): void => {
    setCards(prev => [...prev, { title: '', description: '', icon: 'file', link: '' }]);
  }, []);

  const handleSave = React.useCallback(async (): Promise<void> => {
    if (!title.trim()) return;

    const id = portal ? portal.id : portalId.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    if (!id) return;

    // Build welcomeConfig — preserve existing heroImage if no new file
    const existingHeroImage = portal?.welcomeConfig?.heroImage;
    const welcomeConfig: IWelcomeConfig = {
      title: welcomeTitle.trim() || title.trim(),
      subtitle: welcomeSubtitle.trim(),
      heroImage: heroImagePreview && !heroImageFile ? existingHeroImage : undefined,
      cards: cards.filter(c => c.title.trim()),
    };

    setIsSaving(true);
    try {
      await onSave({
        id,
        title: title.trim(),
        subtitle: subtitle.trim(),
        icon,
        order,
        welcomeConfig,
        heroImageFile,
      });
      onDismiss();
    } catch (err) {
      console.error('Failed to save portal:', err);
    } finally {
      setIsSaving(false);
    }
  }, [portal, portalId, title, subtitle, icon, order, welcomeTitle, welcomeSubtitle, cards, heroImageFile, heroImagePreview, onSave, onDismiss]);

  return (
    <Panel
      isOpen={isOpen}
      onDismiss={onDismiss}
      type={PanelType.medium}
      headerText={portal ? 'Edit Portal' : 'Create Portal'}
      isFooterAtBottom={true}
      onRenderFooterContent={() => (
        <Stack horizontal tokens={{ childrenGap: 8 }}>
          <PrimaryButton
            text={isSaving ? 'Saving...' : 'Save'}
            onClick={handleSave}
            disabled={isSaving || !title.trim()}
          />
          <DefaultButton text="Cancel" onClick={onDismiss} />
        </Stack>
      )}
    >
      <Stack tokens={{ childrenGap: 12 }} style={{ marginTop: 16 }}>
        {/* ── Basic Settings ── */}
        {!portal && (
          <TextField
            label="Portal ID (slug)"
            value={portalId}
            onChange={(_, v) => setPortalId(v || '')}
            placeholder="e.g., getting-started"
            required
          />
        )}
        <TextField
          label="Title"
          value={title}
          onChange={(_, v) => setTitle(v || '')}
          required
        />
        <TextField
          label="Subtitle"
          value={subtitle}
          onChange={(_, v) => setSubtitle(v || '')}
        />
        <Dropdown
          label="Icon"
          selectedKey={icon}
          options={ICON_OPTIONS}
          onChange={(_, option) => { if (option) setIcon(option.key as string); }}
        />
        <SpinButton
          label="Sort Order"
          value={String(order)}
          min={0}
          max={9999}
          step={1}
          onChange={(_, v) => setOrder(Number(v) || 0)}
        />

        <Separator>Welcome Page</Separator>

        {/* ── Hero Banner Image ── */}
        <Label>Hero Banner Image</Label>
        {heroImagePreview ? (
          <Stack tokens={{ childrenGap: 8 }}>
            <img
              src={heroImagePreview}
              alt="Hero preview"
              style={{ width: '100%', maxHeight: 180, objectFit: 'cover', borderRadius: 6, border: '1px solid #edebe9' }}
            />
            <Stack horizontal tokens={{ childrenGap: 8 }}>
              <DefaultButton
                text="Change image"
                iconProps={{ iconName: 'EditPhoto' }}
                onClick={() => fileInputRef.current?.click()}
              />
              <DefaultButton
                text="Remove"
                iconProps={{ iconName: 'Delete' }}
                onClick={handleRemoveHero}
              />
            </Stack>
          </Stack>
        ) : (
          <DefaultButton
            text="Upload hero image"
            iconProps={{ iconName: 'FileImage' }}
            onClick={() => fileInputRef.current?.click()}
          />
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handleHeroFileChange}
        />

        {/* ── Welcome Title / Subtitle overrides ── */}
        <TextField
          label="Welcome Title (defaults to portal title)"
          value={welcomeTitle}
          onChange={(_, v) => setWelcomeTitle(v || '')}
          placeholder={title || 'Portal title'}
        />
        <TextField
          label="Welcome Subtitle"
          value={welcomeSubtitle}
          onChange={(_, v) => setWelcomeSubtitle(v || '')}
        />

        {/* ── Welcome Cards ── */}
        <Separator>Quick-Link Cards</Separator>
        {cards.map((card, idx) => (
          <CardRow
            key={idx}
            card={card}
            index={idx}
            onChange={handleCardChange}
            onRemove={handleCardRemove}
          />
        ))}
        <DefaultButton
          text="Add card"
          iconProps={{ iconName: 'Add' }}
          onClick={handleAddCard}
        />
      </Stack>
    </Panel>
  );
};
