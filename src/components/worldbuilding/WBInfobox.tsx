import React, { useState } from 'react';
import {
  User,
  MapPin,
  Shield,
  Scroll,
  BookOpen,
  Link as LinkIcon,
  Plus,
  Trash2,
  Image as ImageIcon,
  ExternalLink,
} from 'lucide-react';
import { useTranslation } from '../../i18n';
import { useWBStore } from '../../store/wbStore';
import { WBEntityType } from '../../types/wbmd';
import { Badge, Button, Card, Input, SectionHeader, Select } from '../ui';

export const WBInfobox: React.FC = () => {
  const { t } = useTranslation();
  const activeNoteId = useWBStore((s) => s.activeNoteId);
  const notes = useWBStore((s) => s.notes);
  const activeNoteMeta = useWBStore((s) => s.activeNoteMeta);
  const updateActiveMeta = useWBStore((s) => s.updateActiveMeta);
  const graphIndex = useWBStore((s) => s.graphIndex);
  const selectNote = useWBStore((s) => s.selectNote);
  const setActiveTagFilter = useWBStore((s) => s.setActiveTagFilter);

  const [isEditingCustom, setIsEditingCustom] = useState(false);
  const [newKey, setNewKey] = useState('');
  const [newVal, setNewVal] = useState('');
  const [avatarDraft, setAvatarDraft] = useState('');

  const activeNote = activeNoteId ? notes[activeNoteId] : null;
  if (!activeNote) return null;

  const backlinks =
    graphIndex?.backlinksMap[activeNote.id] || graphIndex?.backlinksMap[activeNote.title] || [];

  const handleTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    updateActiveMeta({ type: e.target.value as WBEntityType });
  };

  const commitAvatarDraft = () => {
    const trimmed = avatarDraft.trim();
    if (trimmed) {
      updateActiveMeta({ avatar: trimmed });
      setAvatarDraft('');
    }
  };

  const handleAddCustomField = () => {
    if (!newKey.trim()) return;
    const current = activeNoteMeta.custom_fields || {};
    updateActiveMeta({
      custom_fields: {
        ...current,
        [newKey.trim()]: newVal.trim(),
      },
    });
    setNewKey('');
    setNewVal('');
    setIsEditingCustom(false);
  };

  const handleRemoveCustomField = (key: string) => {
    const current = { ...(activeNoteMeta.custom_fields || {}) };
    delete current[key];
    updateActiveMeta({ custom_fields: current });
  };

  const getTypeIcon = (type?: WBEntityType) => {
    switch (type) {
      case 'npc':
        return <User className="w-4 h-4 text-semantic-magic shrink-0" />;
      case 'location':
        return <MapPin className="w-4 h-4 text-semantic-heal shrink-0" />;
      case 'faction':
        return <Shield className="w-4 h-4 text-accent shrink-0" />;
      case 'quest':
        return <Scroll className="w-4 h-4 text-semantic-save shrink-0" />;
      default:
        return <BookOpen className="w-4 h-4 text-muted shrink-0" />;
    }
  };

  const entityTypeOptions = [
    { value: 'npc', label: t('wb.entityNpc') },
    { value: 'location', label: t('wb.entityLocation') },
    { value: 'faction', label: t('wb.entityFaction') },
    { value: 'quest', label: t('wb.entityQuest') },
    { value: 'item', label: t('wb.entityItem') },
    { value: 'session', label: t('wb.entitySession') },
    { value: 'lore', label: t('wb.entityLore') },
  ];

  return (
    <div className="flex flex-col h-full bg-surface border-l border-hairline text-primary overflow-y-auto w-72 select-none shrink-0">
      {/* Header Info Banner */}
      <div className="p-3 border-b border-hairline bg-canvas flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 shrink-0">
          {getTypeIcon(activeNoteMeta.type)}
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            {t('wb.infoboxTitle')}
          </span>
        </div>
        <div className="w-36 min-w-0">
          <Select
            value={activeNoteMeta.type || 'lore'}
            onChange={handleTypeChange}
            options={entityTypeOptions}
            className="text-accent"
          />
        </div>
      </div>

      <div className="p-3 space-y-4">
        {/* Avatar / Portrait */}
        {activeNoteMeta.avatar ? (
          <Card variant="surface" className="relative group overflow-hidden max-h-48">
            <img
              src={activeNoteMeta.avatar}
              alt={activeNoteMeta.title}
              className="w-full h-auto object-cover"
            />
            <Button
              variant="danger"
              size="xs"
              onClick={() => updateActiveMeta({ avatar: undefined })}
              className="!w-7 !h-7 !p-0 absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
              title={t('wb.delete')}
              aria-label={t('wb.delete')}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </Card>
        ) : (
          <Card variant="subtle" className="p-3 border-dashed text-center space-y-2">
            <ImageIcon className="w-5 h-5 text-dim mx-auto" />
            <Input
              type="text"
              value={avatarDraft}
              onChange={(e) => setAvatarDraft(e.target.value)}
              placeholder={t('wb.avatarPlaceholder')}
              onBlur={commitAvatarDraft}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitAvatarDraft();
              }}
            />
          </Card>
        )}

        {/* Core Attributes */}
        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between text-muted border-b border-hairline pb-1.5 gap-2">
            <span>{t('wb.fieldTitle')}</span>
            <span className="font-semibold text-primary truncate">{activeNoteMeta.title}</span>
          </div>

          {activeNoteMeta.status !== undefined && (
            <div className="flex items-center justify-between text-muted border-b border-hairline pb-1.5 gap-2">
              <span>{t('wb.fieldStatus')}</span>
              <Badge variant="accent" size="sm" className="font-mono">
                {activeNoteMeta.status}
              </Badge>
            </div>
          )}

          {activeNoteMeta.cr !== undefined && (
            <div className="flex items-center justify-between text-muted border-b border-hairline pb-1.5 gap-2">
              <span>{t('wb.fieldCr')}</span>
              <Badge variant="damage" size="sm" value={`${t('common.crShort')} ${activeNoteMeta.cr}`} />
            </div>
          )}

          {activeNoteMeta.location && (
            <div className="flex items-center justify-between text-muted border-b border-hairline pb-1.5 gap-2">
              <span>{t('wb.fieldLocation')}</span>
              <span className="text-semantic-heal font-medium truncate">{activeNoteMeta.location}</span>
            </div>
          )}

          {activeNoteMeta.faction && (
            <div className="flex items-center justify-between text-muted border-b border-hairline pb-1.5 gap-2">
              <span>{t('wb.fieldFaction')}</span>
              <span className="text-accent font-medium truncate">{activeNoteMeta.faction}</span>
            </div>
          )}
        </div>

        {/* Custom Fields */}
        <div>
          <SectionHeader
            title={t('wb.propertiesHeader')}
            action={
              <Button
                variant="icon"
                size="xs"
                onClick={() => setIsEditingCustom((prev) => !prev)}
                title={t('wb.addProperty')}
                aria-label={t('wb.addProperty')}
              >
                <Plus className="w-3.5 h-3.5 text-accent" />
              </Button>
            }
          />

          {isEditingCustom && (
            <Card variant="subtle" className="p-2.5 mb-2 space-y-2">
              <Input
                type="text"
                placeholder={t('wb.propertyKeyPlaceholder')}
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
              />
              <Input
                type="text"
                placeholder={t('wb.propertyValuePlaceholder')}
                value={newVal}
                onChange={(e) => setNewVal(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddCustomField();
                }}
              />
              <div className="flex justify-end gap-1.5 pt-1">
                <Button variant="ghost" size="xs" onClick={() => setIsEditingCustom(false)}>
                  {t('wb.cancel')}
                </Button>
                <Button variant="primary" size="xs" onClick={handleAddCustomField}>
                  {t('wb.add')}
                </Button>
              </div>
            </Card>
          )}

          {activeNoteMeta.custom_fields && Object.keys(activeNoteMeta.custom_fields).length > 0 ? (
            <div className="space-y-1.5 text-xs">
              {Object.entries(activeNoteMeta.custom_fields).map(([k, v]) => (
                <Card
                  key={k}
                  variant="subtle"
                  className="flex items-center justify-between px-2 py-1.5 group"
                >
                  <span className="text-muted truncate">{k}:</span>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-medium text-primary truncate">{String(v)}</span>
                    <Button
                      variant="icon"
                      size="xs"
                      onClick={() => handleRemoveCustomField(k)}
                      className="!w-5 !h-5 !min-w-[20px] !min-h-[20px] opacity-0 group-hover:opacity-100 text-semantic-damage"
                      title={t('wb.deleteProperty')}
                      aria-label={t('wb.deleteProperty')}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-dim italic">{t('wb.noCustomProperties')}</p>
          )}
        </div>

        {/* Tags */}
        <div>
          <SectionHeader title={t('wb.tagsHeader')} />
          <div className="flex flex-wrap gap-1.5">
            {activeNote.tags.length > 0 ? (
              activeNote.tags.map((tTag) => (
                <Button
                  key={tTag}
                  variant="secondary"
                  size="xs"
                  onClick={() => setActiveTagFilter(tTag)}
                  className="!h-6 !min-h-[24px] !px-2 rounded-pill font-mono text-[11px] text-secondary hover:text-accent"
                >
                  #{tTag}
                </Button>
              ))
            ) : (
              <span className="text-[11px] text-dim italic">{t('wb.noTags')}</span>
            )}
          </div>
        </div>

        {/* Backlinks */}
        <div className="pt-1">
          <SectionHeader
            title={t('wb.backlinksHeader', { count: backlinks.length })}
            icon={<LinkIcon className="w-3.5 h-3.5 text-accent" />}
          />

          {backlinks.length > 0 ? (
            <div className="space-y-1">
              {backlinks.map((srcId) => {
                const srcNote = notes[srcId];
                const title = srcNote ? srcNote.title : srcId;
                return (
                  <Button
                    key={srcId}
                    variant="secondary"
                    size="xs"
                    onClick={() => selectNote(srcId)}
                    className="w-full justify-between text-accent hover:text-accent-hover"
                  >
                    <span className="truncate">{title}</span>
                    <ExternalLink className="w-3 h-3 text-muted shrink-0 ml-1" />
                  </Button>
                );
              })}
            </div>
          ) : (
            <p className="text-[11px] text-dim italic">{t('wb.noBacklinks')}</p>
          )}
        </div>
      </div>
    </div>
  );
};
