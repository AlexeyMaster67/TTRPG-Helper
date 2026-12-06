import React, { useState } from 'react';
import clsx from 'clsx';
import {
  Folder,
  FolderOpen,
  FileText,
  User,
  MapPin,
  Shield,
  Scroll,
  Plus,
  FolderPlus,
  Search,
  X,
  ChevronDown,
  ChevronRight,
  MoreVertical,
  Trash2,
  Edit2,
  HardDrive,
} from 'lucide-react';
import { useTranslation } from '../../i18n';
import { useWBStore } from '../../store/wbStore';
import { wbIndexEngine } from '../../services/wbIndexEngine';
import { WBNote, WBEntityType } from '../../types/wbmd';
import { Button, Chip, EmptyState, Input, Modal, Popover } from '../ui';

export const WBFileTree: React.FC = () => {
  const { t } = useTranslation();
  const vaultName = useWBStore((s) => s.vaultName);
  const notes = useWBStore((s) => s.notes);
  const activeNoteId = useWBStore((s) => s.activeNoteId);
  const selectNote = useWBStore((s) => s.selectNote);
  const openVaultDialog = useWBStore((s) => s.openVaultDialog);
  const createNote = useWBStore((s) => s.createNote);
  const createFolder = useWBStore((s) => s.createFolder);
  const deleteNote = useWBStore((s) => s.deleteNote);
  const renameNote = useWBStore((s) => s.renameNote);
  const searchQuery = useWBStore((s) => s.searchQuery);
  const setSearchQuery = useWBStore((s) => s.setSearchQuery);
  const activeTagFilter = useWBStore((s) => s.activeTagFilter);
  const setActiveTagFilter = useWBStore((s) => s.setActiveTagFilter);

  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({});
  const [openMenuNoteId, setOpenMenuNoteId] = useState<string | null>(null);

  const [modalDialog, setModalDialog] = useState<
    | null
    | { type: 'newNote'; folder: string; inputValue: string }
    | { type: 'newFolder'; inputValue: string }
    | { type: 'rename'; note: WBNote; inputValue: string }
    | { type: 'delete'; note: WBNote }
  >(null);

  const allNotesList = Object.values(notes);
  const filteredNotes = wbIndexEngine.searchNotes(
    searchQuery,
    allNotesList,
    activeTagFilter ? [activeTagFilter] : undefined
  );

  const folderGroups: Record<string, WBNote[]> = { '': [] };
  for (const note of filteredNotes) {
    const parts = note.id.split('/');
    if (parts.length > 1) {
      const folder = parts.slice(0, -1).join('/');
      if (!folderGroups[folder]) folderGroups[folder] = [];
      folderGroups[folder].push(note);
    } else {
      folderGroups[''].push(note);
    }
  }

  const toggleFolder = (folder: string) => {
    setCollapsedFolders((prev) => ({ ...prev, [folder]: !prev[folder] }));
  };

  const handleOpenNewNoteModal = (folder = '') => {
    setModalDialog({
      type: 'newNote',
      folder,
      inputValue: t('wb.newNoteDefault'),
    });
  };

  const handleOpenNewFolderModal = () => {
    setModalDialog({
      type: 'newFolder',
      inputValue: '',
    });
  };

  const handleOpenRenameModal = (note: WBNote) => {
    setOpenMenuNoteId(null);
    setModalDialog({
      type: 'rename',
      note,
      inputValue: note.title,
    });
  };

  const handleOpenDeleteModal = (note: WBNote) => {
    setOpenMenuNoteId(null);
    setModalDialog({
      type: 'delete',
      note,
    });
  };

  const handleModalConfirm = async () => {
    if (!modalDialog) return;

    if (modalDialog.type === 'newNote') {
      const val = modalDialog.inputValue.trim();
      if (val) {
        await createNote(modalDialog.folder, val);
      }
    } else if (modalDialog.type === 'newFolder') {
      const val = modalDialog.inputValue.trim();
      if (val) {
        await createFolder(val);
      }
    } else if (modalDialog.type === 'rename') {
      const val = modalDialog.inputValue.trim();
      if (val && val !== modalDialog.note.title) {
        await renameNote(modalDialog.note.id, val);
      }
    } else if (modalDialog.type === 'delete') {
      await deleteNote(modalDialog.note.id);
    }

    setModalDialog(null);
  };

  const getNodeIcon = (type?: WBEntityType) => {
    switch (type) {
      case 'npc':
        return <User className="w-3.5 h-3.5 text-semantic-magic shrink-0" />;
      case 'location':
        return <MapPin className="w-3.5 h-3.5 text-semantic-heal shrink-0" />;
      case 'faction':
        return <Shield className="w-3.5 h-3.5 text-accent shrink-0" />;
      case 'quest':
        return <Scroll className="w-3.5 h-3.5 text-semantic-save shrink-0" />;
      case 'item':
        return <Shield className="w-3.5 h-3.5 text-semantic-warning shrink-0" />;
      default:
        return <FileText className="w-3.5 h-3.5 text-muted shrink-0" />;
    }
  };

  const modalTitle = modalDialog
    ? modalDialog.type === 'newNote'
      ? t('wb.newNote')
      : modalDialog.type === 'newFolder'
      ? t('wb.newFolder')
      : modalDialog.type === 'rename'
      ? t('wb.rename')
      : t('wb.delete')
    : '';

  return (
    <div className="flex flex-col h-full bg-surface border-r border-hairline text-primary select-none w-64 shrink-0">
      {/* Vault Title and Switcher */}
      <div className="p-3 border-b border-hairline flex items-center justify-between gap-2 bg-canvas">
        <div className="flex items-center gap-2 overflow-hidden min-w-0" title={vaultName}>
          <HardDrive className="w-4 h-4 text-accent shrink-0" />
          <span className="font-semibold text-xs truncate text-primary">{vaultName}</span>
        </div>
        <Button
          variant="secondary"
          size="xs"
          onClick={openVaultDialog}
          title={t('wb.changeVaultTitle')}
          className="shrink-0"
        >
          {t('wb.changeVault')}
        </Button>
      </div>

      {/* Action Bar & Search */}
      <div className="p-2 border-b border-hairline space-y-2 bg-surface">
        <Input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onClear={() => setSearchQuery('')}
          placeholder={t('wb.searchPlaceholder')}
          icon={<Search className="w-3.5 h-3.5" />}
        />

        {/* Active Tag Filter */}
        {activeTagFilter && (
          <Chip variant="accent" size="sm" className="w-full justify-between">
            <span className="truncate">{t('wb.tagFilter', { tag: activeTagFilter })}</span>
            <Button
              variant="icon"
              size="xs"
              onClick={() => setActiveTagFilter(null)}
              className="!w-5 !h-5 !min-w-[20px] !min-h-[20px] text-accent"
              aria-label={t('common.clear')}
            >
              <X className="w-3 h-3" />
            </Button>
          </Chip>
        )}

        {/* Quick Add Buttons */}
        <div className="flex items-center gap-1.5 pt-0.5">
          <Button
            variant="primary"
            size="xs"
            onClick={() => handleOpenNewNoteModal('')}
            className="flex-1"
            icon={<Plus className="w-3.5 h-3.5" />}
          >
            <span>{t('wb.newNote')}</span>
          </Button>
          <Button
            variant="secondary"
            size="xs"
            onClick={handleOpenNewFolderModal}
            title={t('wb.newFolder')}
            aria-label={t('wb.newFolder')}
            icon={<FolderPlus className="w-3.5 h-3.5" />}
          />
        </div>
      </div>

      {/* Files Tree */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {Object.entries(folderGroups).map(([folder, notesInFolder]) => {
          if (folder === '' && notesInFolder.length === 0) return null;
          const isCollapsed = collapsedFolders[folder];

          return (
            <div key={folder || 'root'} className="space-y-0.5">
              {folder && (
                <div
                  onClick={() => toggleFolder(folder)}
                  className="flex items-center justify-between px-2 py-1 rounded-sm hover:bg-hover cursor-pointer text-xs font-semibold text-muted hover:text-primary transition-colors group"
                >
                  <div className="flex items-center gap-1.5 truncate">
                    {isCollapsed ? (
                      <ChevronRight className="w-3.5 h-3.5 text-dim shrink-0" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-dim shrink-0" />
                    )}
                    {isCollapsed ? (
                      <Folder className="w-3.5 h-3.5 text-accent/80 shrink-0" />
                    ) : (
                      <FolderOpen className="w-3.5 h-3.5 text-accent shrink-0" />
                    )}
                    <span className="truncate">{folder}</span>
                  </div>
                  <Button
                    variant="icon"
                    size="xs"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenNewNoteModal(folder);
                    }}
                    className="!w-5 !h-5 !min-w-[20px] !min-h-[20px] opacity-0 group-hover:opacity-100"
                    title={t('wb.createInFolder', { folder })}
                    aria-label={t('wb.createInFolder', { folder })}
                  >
                    <Plus className="w-3 h-3" />
                  </Button>
                </div>
              )}

              {(!folder || !isCollapsed) && (
                <div className={folder ? 'pl-3 space-y-0.5 border-l border-hairline ml-3' : 'space-y-0.5'}>
                  {notesInFolder.map((note) => {
                    const isActive = note.id === activeNoteId;

                    return (
                      <div
                        key={note.id}
                        onClick={() => selectNote(note.id)}
                        className={clsx(
                          'flex items-center justify-between px-2 py-1 rounded-sm text-xs cursor-pointer transition-colors group border',
                          isActive
                            ? 'bg-accent-subtle text-accent font-medium border-border-accent'
                            : 'border-transparent hover:bg-hover text-secondary hover:text-primary'
                        )}
                      >
                        <div className="flex items-center gap-1.5 truncate min-w-0">
                          {getNodeIcon(note.meta.type)}
                          <span className="truncate">{note.title}</span>
                        </div>

                        <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                          <Popover
                            open={openMenuNoteId === note.id}
                            onOpenChange={(open) => setOpenMenuNoteId(open ? note.id : null)}
                            align="right"
                            panelClassName="w-36 p-1"
                            trigger={
                              <Button
                                variant="icon"
                                size="xs"
                                className="!w-6 !h-6 !min-w-[24px] !min-h-[24px] opacity-0 group-hover:opacity-100"
                                aria-label={t('wb.rename')}
                              >
                                <MoreVertical className="w-3.5 h-3.5" />
                              </Button>
                            }
                          >
                            <div className="flex flex-col gap-0.5">
                              <Button
                                variant="ghost"
                                size="xs"
                                onClick={() => handleOpenRenameModal(note)}
                                className="w-full justify-start"
                                icon={<Edit2 className="w-3 h-3 text-accent" />}
                              >
                                {t('wb.rename')}
                              </Button>
                              <Button
                                variant="ghost"
                                size="xs"
                                onClick={() => handleOpenDeleteModal(note)}
                                className="w-full justify-start text-semantic-damage hover:text-semantic-damage"
                                icon={<Trash2 className="w-3 h-3 text-semantic-damage" />}
                              >
                                {t('wb.delete')}
                              </Button>
                            </div>
                          </Popover>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {filteredNotes.length === 0 && (
          <EmptyState compact title={t('wb.noNotesFound')} />
        )}
      </div>

      {/* In-app Modal Dialog */}
      <Modal
        isOpen={modalDialog !== null}
        onClose={() => setModalDialog(null)}
        title={modalTitle}
        size="sm"
        footer={
          modalDialog && (
            <>
              <Button variant="ghost" size="sm" onClick={() => setModalDialog(null)}>
                {t('common.cancel')}
              </Button>
              <Button
                variant={modalDialog.type === 'delete' ? 'danger' : 'primary'}
                size="sm"
                onClick={handleModalConfirm}
              >
                {modalDialog.type === 'delete'
                  ? t('common.delete')
                  : modalDialog.type === 'rename'
                  ? t('wb.rename')
                  : t('common.save')}
              </Button>
            </>
          )
        }
      >
        {modalDialog &&
          (modalDialog.type === 'delete' ? (
            <p className="text-xs text-secondary leading-relaxed">
              {t('wb.deleteConfirm', { title: modalDialog.note.title })}
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              <label className="text-xs text-muted font-medium">
                {modalDialog.type === 'newNote' && t('wb.newNotePrompt')}
                {modalDialog.type === 'newFolder' && t('wb.newFolderPrompt')}
                {modalDialog.type === 'rename' && t('wb.renamePrompt')}
              </label>
              <Input
                type="text"
                autoFocus
                value={modalDialog.inputValue}
                onChange={(e) => setModalDialog({ ...modalDialog, inputValue: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleModalConfirm();
                }}
              />
            </div>
          ))}
      </Modal>
    </div>
  );
};
