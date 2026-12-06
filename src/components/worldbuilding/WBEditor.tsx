import React, { useRef } from 'react';
import {
  Bold,
  Italic,
  Heading1,
  Heading2,
  List,
  Table as TableIcon,
  Code,
  Dices,
  Skull,
  Link as LinkIcon,
  ShieldAlert,
  Send,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { useTranslation } from '../../i18n';
import { useWBStore } from '../../store/wbStore';
import { wbBroadcastBridge } from '../../services/wbBroadcastBridge';
import { usePartyStore } from '../../store/partyStore';
import { Button, Textarea } from '../ui';

export const WBEditor: React.FC = () => {
  const { t } = useTranslation();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const activeNoteContent = useWBStore((s) => s.activeNoteContent);
  const activeNoteId = useWBStore((s) => s.activeNoteId);
  const notes = useWBStore((s) => s.notes);
  const isDirty = useWBStore((s) => s.isDirty);
  const isSaving = useWBStore((s) => s.isSaving);
  const updateActiveContent = useWBStore((s) => s.updateActiveContent);

  const activeNote = activeNoteId ? notes[activeNoteId] : null;

  const insertText = (prefix: string, suffix = '', defaultText = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const current = textarea.value;
    const selection = current.substring(start, end) || defaultText;

    const before = current.substring(0, start);
    const after = current.substring(end);

    const replacement = `${prefix}${selection}${suffix}`;
    const nextContent = `${before}${replacement}${after}`;

    updateActiveContent(nextContent);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + prefix.length,
        start + prefix.length + selection.length
      );
    }, 10);
  };

  const handleBroadcast = () => {
    if (!activeNote) return;
    const result = wbBroadcastBridge.broadcastNoteToPlayerDisplay(activeNote);
    if (result.success) {
      usePartyStore.getState().showToast(
        t('wb.broadcastSuccess', {
          title: result.title,
          count: result.removedSecretsCount,
        })
      );
    }
  };

  const wordCount = activeNoteContent
    ? activeNoteContent.trim().split(/\s+/).filter(Boolean).length
    : 0;
  const charCount = activeNoteContent ? activeNoteContent.length : 0;

  return (
    <div className="flex flex-col h-full bg-canvas border-r border-hairline">
      {/* Top Editor Toolbar */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-hairline bg-surface text-secondary select-none overflow-x-auto gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Typography Group */}
          <div className="flex items-center bg-canvas p-0.5 rounded-md border border-hairline gap-0.5">
            <Button
              variant="icon"
              size="xs"
              onClick={() => insertText('**', '**', t('wb.boldDefault'))}
              title={t('wb.boldTitle')}
            >
              <Bold className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="icon"
              size="xs"
              onClick={() => insertText('*', '*', t('wb.italicDefault'))}
              title={t('wb.italicTitle')}
            >
              <Italic className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="icon"
              size="xs"
              onClick={() => insertText('```\n', '\n```', t('wb.codeDefault'))}
              title={t('wb.codeTitle')}
            >
              <Code className="w-3.5 h-3.5" />
            </Button>
          </div>

          {/* Headings Group */}
          <div className="flex items-center bg-canvas p-0.5 rounded-md border border-hairline gap-0.5">
            <Button
              variant="icon"
              size="xs"
              onClick={() => insertText('# ', '\n', t('wb.h1Default'))}
              title={t('wb.h1Title')}
            >
              <Heading1 className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="icon"
              size="xs"
              onClick={() => insertText('## ', '\n', t('wb.h2Default'))}
              title={t('wb.h2Title')}
            >
              <Heading2 className="w-3.5 h-3.5" />
            </Button>
          </div>

          {/* Lists & Tables */}
          <div className="flex items-center bg-canvas p-0.5 rounded-md border border-hairline gap-0.5">
            <Button
              variant="icon"
              size="xs"
              onClick={() => insertText('- ', '\n', t('wb.listDefault'))}
              title={t('wb.listTitle')}
            >
              <List className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="icon"
              size="xs"
              onClick={() => insertText(t('wb.tableDefault'))}
              title={t('wb.tableTitle')}
            >
              <TableIcon className="w-3.5 h-3.5" />
            </Button>
          </div>

          {/* TTRPG Specialized Inserts */}
          <div className="flex items-center bg-canvas p-0.5 rounded-md border border-hairline gap-1">
            <Button
              variant="ghost"
              size="xs"
              onClick={() => insertText('[[', ']]', t('wb.linkDefault'))}
              className="text-accent hover:text-accent-hover"
              title={t('wb.linkTitle')}
              icon={<LinkIcon className="w-3 h-3 text-accent" />}
            >
              <span>{t('wb.linkButton')}</span>
            </Button>

            <Button
              variant="ghost"
              size="xs"
              onClick={() => insertText('dice:1d20+')}
              className="text-accent hover:text-accent-hover"
              title={t('wb.diceTitle')}
              icon={<Dices className="w-3 h-3 text-accent" />}
            >
              <span>{t('wb.diceButton')}</span>
            </Button>

            <Button
              variant="danger"
              size="xs"
              onClick={() => insertText('@monster:', '', t('wb.monsterDefault'))}
              title={t('wb.monsterTitle')}
              icon={<Skull className="w-3 h-3" />}
            >
              <span>{t('wb.monsterButton')}</span>
            </Button>

            <Button
              variant="ghost"
              size="xs"
              onClick={() =>
                insertText(t('wb.secretDefaultPrefix'), '\n:::\n', t('wb.secretDefaultBody'))
              }
              className="text-accent hover:text-accent-hover"
              title={t('wb.secretTitle')}
              icon={<ShieldAlert className="w-3 h-3 text-accent" />}
            >
              <span>{t('wb.secretButton')}</span>
            </Button>
          </div>
        </div>

        {/* Broadcast to Players Button */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="success"
            size="xs"
            onClick={handleBroadcast}
            disabled={!activeNote}
            title={t('wb.broadcastToPlayers')}
            icon={<Send className="w-3 h-3" />}
          >
            <span className="hidden sm:inline">{t('wb.toPlayers')}</span>
          </Button>
        </div>
      </div>

      {/* Editor Textarea */}
      <div className="flex-1 relative overflow-hidden">
        <Textarea
          ref={textareaRef}
          monospace
          value={activeNoteContent}
          onChange={(e) => updateActiveContent(e.target.value)}
          placeholder={t('wb.editorPlaceholder')}
          className="h-full !min-h-full !p-4 !bg-canvas hover:!bg-canvas text-primary !text-xs md:!text-sm leading-relaxed !resize-none !border-0 !rounded-none selection:bg-accent-subtle"
          spellCheck={false}
        />
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between px-3 py-1 bg-surface border-t border-hairline text-[11px] font-mono text-muted select-none">
        <div className="flex items-center gap-3 tabular-nums">
          <span>{t('wb.wordsCount', { count: wordCount })}</span>
          <span>{t('wb.charsCount', { count: charCount })}</span>
        </div>
        <div className="flex items-center gap-2">
          {isSaving ? (
            <span className="flex items-center gap-1 text-accent">
              <Loader2 className="w-3 h-3 animate-spin" />
              {t('wb.saving')}
            </span>
          ) : isDirty ? (
            <span className="text-dim">{t('wb.unsaved')}</span>
          ) : (
            <span className="flex items-center gap-1 text-semantic-heal">
              <CheckCircle2 className="w-3 h-3" />
              {t('wb.saved')}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
