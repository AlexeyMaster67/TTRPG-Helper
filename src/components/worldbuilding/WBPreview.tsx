import React, { useMemo } from 'react';
import clsx from 'clsx';
import {
  Wand2,
  Shield,
  User,
  Map as MapIcon,
  Link as LinkIcon,
  CornerDownRight,
  CheckSquare,
  Square,
} from 'lucide-react';
import { useTranslation } from '../../i18n';
import {
  WBAstNode,
  WBAstInlineNode,
  WBHeadingNode,
  WBParagraphNode,
  WBListNode,
  WBTableNode,
  WBCodeBlockNode,
  WBBlockquoteNode,
  WBSecretBlockNode,
  WBPageInsertNode,
  WBWikilinkNode,
  WBEntityLinkNode,
  WBDiceChipNode,
  WBSpoilerNode,
  WBTagNode,
  WBImageNode,
  WBLinkNode,
  WBInlineCodeNode,
  WBBoldNode,
  WBItalicNode,
  WBStrikethroughNode,
  WBTextNode,
} from '../../types/wbmd';
import { parseMarkdownToAST } from '../../utils/wbMarkdownParser';
import { useWBStore } from '../../store/wbStore';
import { WBDiceChip } from './WBDiceChip';
import { WBMonsterBadge } from './WBMonsterBadge';
import { WBSpoiler } from './WBSpoiler';
import { WBSecretBlock } from './WBSecretBlock';
import { Badge, Button, Card } from '../ui';

const MAX_EMBED_DEPTH = 10;

/**
 * Sanitizes hyperlink URLs in markdown preview.
 * Permits only http:, https:, mailto:, fragment (#...), or relative paths.
 * Rejects javascript:, data:, vbscript:, protocol-relative //, and control characters.
 */
export function sanitizeLinkUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const cleaned = rawUrl.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!cleaned) return null;
  if (cleaned.startsWith('#')) return cleaned;
  if (cleaned.startsWith('//')) return null;

  const beforeDelimiter = cleaned.split(/[/?#]/, 1)[0];
  const schemeMatch = beforeDelimiter.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    return scheme === 'http' || scheme === 'https' || scheme === 'mailto' ? cleaned : null;
  }

  // Reject any unexpected colon in the first path segment (obfuscated schemes)
  if (beforeDelimiter.includes(':')) return null;
  return cleaned;
}

/**
 * Sanitizes image URLs, additionally allowing safe raster data:image/*;base64 and blob: URLs.
 */
export function sanitizeImageUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const cleaned = rawUrl.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!cleaned) return null;
  if (/^data:image\/(png|jpe?g|gif|webp|avif);base64,[a-zA-Z0-9+/=]+$/i.test(cleaned)) {
    return cleaned;
  }
  if (/^blob:/i.test(cleaned)) {
    return cleaned;
  }
  return sanitizeLinkUrl(cleaned);
}

interface WBPreviewProps {
  content?: string;
  className?: string;
  visitedNoteIds?: Set<string>;
  depth?: number;
}

export const WBPreview: React.FC<WBPreviewProps> = ({
  content,
  className = '',
  visitedNoteIds,
  depth = 0,
}) => {
  const { t } = useTranslation();
  const storeBody = useWBStore((s) => s.activeNoteBody);
  const activeNoteId = useWBStore((s) => s.activeNoteId);
  const notes = useWBStore((s) => s.notes);
  const selectNote = useWBStore((s) => s.selectNote);
  const setActiveTagFilter = useWBStore((s) => s.setActiveTagFilter);

  const rawText = content !== undefined ? content : storeBody;

  const currentVisited = useMemo(() => {
    const next = new Set<string>(visitedNoteIds ? Array.from(visitedNoteIds) : []);
    if (content === undefined && activeNoteId) {
      next.add(activeNoteId);
    }
    return next;
  }, [visitedNoteIds, content, activeNoteId]);

  const ast = useMemo(() => {
    return parseMarkdownToAST(rawText);
  }, [rawText]);

  const findNoteByTarget = (target: string): string | null => {
    const cleanTarget = target.trim().toLowerCase();
    for (const [id, note] of Object.entries(notes)) {
      if (
        id.toLowerCase() === cleanTarget ||
        note.title.toLowerCase() === cleanTarget ||
        note.fileName.replace(/\.md$/i, '').toLowerCase() === cleanTarget
      ) {
        return id;
      }
    }
    return null;
  };

  const renderInline = (node: WBAstInlineNode, index: number): React.ReactNode => {
    switch (node.type) {
      case 'text':
        return <span key={index}>{(node as WBTextNode).content}</span>;

      case 'bold':
        return (
          <strong key={index} className="font-semibold text-primary">
            {(node as WBBoldNode).children
              ? (node as WBBoldNode).children!.map((child, ci) => renderInline(child, ci))
              : (node as WBBoldNode).content}
          </strong>
        );

      case 'italic':
        return (
          <em key={index} className="italic text-secondary">
            {(node as WBItalicNode).children
              ? (node as WBItalicNode).children!.map((child, ci) => renderInline(child, ci))
              : (node as WBItalicNode).content}
          </em>
        );

      case 'strikethrough':
        return (
          <s key={index} className="line-through text-muted">
            {(node as WBStrikethroughNode).children
              ? (node as WBStrikethroughNode).children!.map((child, ci) => renderInline(child, ci))
              : (node as WBStrikethroughNode).content}
          </s>
        );

      case 'inline_code':
        return (
          <code
            key={index}
            className="px-1.5 py-0.5 mx-0.5 rounded-sm bg-elevated text-accent font-mono text-xs border border-hairline"
          >
            {(node as WBInlineCodeNode).content}
          </code>
        );

      case 'wikilink': {
        const linkNode = node as WBWikilinkNode;
        const resolvedId = findNoteByTarget(linkNode.target);
        const displayText = linkNode.alias || linkNode.target;

        if (resolvedId) {
          return (
            <Button
              key={index}
              variant="ghost"
              size="xs"
              onClick={() => selectNote(resolvedId)}
              className="!h-auto !min-h-0 !px-1 !py-0.5 text-accent hover:text-accent-hover hover:bg-accent-subtle underline underline-offset-2 inline-flex align-baseline"
              title={t('wb.navigateToNote', { target: linkNode.target })}
              icon={<LinkIcon className="w-3 h-3 text-accent/80" />}
            >
              <span>{displayText}</span>
            </Button>
          );
        }

        return (
          <span
            key={index}
            className="inline-flex items-center gap-1 font-medium text-semantic-damage line-through decoration-dotted px-1 py-0.5 rounded-sm bg-semantic-damage/10 border border-semantic-damage/25"
            title={t('wb.noteNotFoundYet', { target: linkNode.target })}
          >
            <span>{displayText}</span>
            <span className="text-[10px]">?</span>
          </span>
        );
      }

      case 'entitylink': {
        const entNode = node as WBEntityLinkNode;
        if (entNode.entityType === 'monster') {
          return <WBMonsterBadge key={index} id={entNode.id} />;
        }
        if (entNode.entityType === 'spell') {
          return (
            <Badge
              key={index}
              variant="magic"
              size="sm"
              className="mx-1"
              icon={<Wand2 className="w-3 h-3" />}
            >
              {entNode.id}
            </Badge>
          );
        }
        if (entNode.entityType === 'item') {
          return (
            <Badge
              key={index}
              variant="heal"
              size="sm"
              className="mx-1"
              icon={<Shield className="w-3 h-3" />}
            >
              {entNode.id}
            </Badge>
          );
        }
        if (entNode.entityType === 'char') {
          return (
            <Badge
              key={index}
              variant="accent"
              size="sm"
              className="mx-1"
              icon={<User className="w-3 h-3" />}
            >
              {entNode.id}
            </Badge>
          );
        }
        if (entNode.entityType === 'map') {
          return (
            <Badge
              key={index}
              variant="info"
              size="sm"
              className="mx-1"
              icon={<MapIcon className="w-3 h-3" />}
            >
              {entNode.id}
            </Badge>
          );
        }
        return <span key={index}>{entNode.raw}</span>;
      }

      case 'dicechip': {
        const diceNode = node as WBDiceChipNode;
        return <WBDiceChip key={index} formula={diceNode.formula} label={diceNode.label} />;
      }

      case 'spoiler': {
        const spNode = node as WBSpoilerNode;
        return <WBSpoiler key={index} text={spNode.text} />;
      }

      case 'tag': {
        const tagNode = node as WBTagNode;
        return (
          <Button
            key={index}
            variant="secondary"
            size="xs"
            onClick={() => setActiveTagFilter(tagNode.tag)}
            className="!h-auto !min-h-0 !px-1.5 !py-0.5 mx-0.5 text-[11px] font-mono text-secondary hover:text-accent"
            title={t('wb.filterByTag', { tag: tagNode.tag })}
          >
            #{tagNode.tag}
          </Button>
        );
      }

      case 'image': {
        const imgNode = node as WBImageNode;
        const safeSrc = sanitizeImageUrl(imgNode.url);
        if (!safeSrc) {
          return (
            <span key={index} className="text-xs text-muted italic">
              {imgNode.alt || t('wb.unsafeUrlBlocked')}
            </span>
          );
        }
        return (
          <img
            key={index}
            src={safeSrc}
            alt={imgNode.alt || t('wb.imageAlt')}
            className="my-3 max-w-full max-h-96 rounded-md border border-hairline shadow-panel object-contain"
          />
        );
      }

      case 'link': {
        const lNode = node as WBLinkNode;
        const safeHref = sanitizeLinkUrl(lNode.url);
        if (!safeHref) {
          return (
            <span
              key={index}
              className="text-muted line-through cursor-not-allowed"
              title={t('wb.unsafeUrlBlocked')}
            >
              {lNode.text}
            </span>
          );
        }
        return (
          <a
            key={index}
            href={safeHref}
            target={safeHref.startsWith('#') ? undefined : '_blank'}
            rel={safeHref.startsWith('#') ? undefined : 'noopener noreferrer'}
            className="text-accent hover:text-accent-hover underline underline-offset-2 inline-flex items-center gap-1"
          >
            {lNode.text}
          </a>
        );
      }

      default:
        return null;
    }
  };

  const renderBlockNode = (node: WBAstNode, index: number): React.ReactNode => {
    switch (node.type) {
      case 'heading': {
        const hNode = node as WBHeadingNode;
        const HeadingTag = `h${Math.min(6, Math.max(1, hNode.level))}` as keyof JSX.IntrinsicElements;
        const styles = clsx(
          'font-heading font-semibold text-primary my-4 tracking-tight',
          hNode.level === 1 && 'text-2xl border-b border-hairline pb-2 text-accent',
          hNode.level === 2 && 'text-xl border-b border-hairline/70 pb-1 text-primary',
          hNode.level === 3 && 'text-lg text-primary',
          hNode.level >= 4 && 'text-base text-secondary'
        );

        return (
          <HeadingTag key={index} id={hNode.id} className={styles}>
            {hNode.children ? hNode.children.map((c, ci) => renderInline(c, ci)) : hNode.text}
          </HeadingTag>
        );
      }

      case 'paragraph': {
        const pNode = node as WBParagraphNode;
        return (
          <p key={index} className="my-2.5 leading-relaxed text-secondary text-sm">
            {pNode.children.map((c, ci) => renderInline(c, ci))}
          </p>
        );
      }

      case 'secretblock': {
        const sNode = node as WBSecretBlockNode;
        return (
          <WBSecretBlock key={index} title={sNode.title}>
            {sNode.children && sNode.children.length > 0
              ? sNode.children.map((c, ci) => renderBlockNode(c, ci))
              : sNode.content}
          </WBSecretBlock>
        );
      }

      case 'pageinsert': {
        const insNode = node as WBPageInsertNode;
        const resolvedId = findNoteByTarget(insNode.target);
        const targetNote = resolvedId ? notes[resolvedId] : null;
        const isCycle = Boolean(resolvedId && currentVisited.has(resolvedId)) || depth >= MAX_EMBED_DEPTH;

        return (
          <Card
            key={index}
            variant={insNode.borderless ? 'subtle' : 'surface'}
            className={clsx(
              'my-3 p-3',
              insNode.borderless && '!border-transparent !bg-transparent'
            )}
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted mb-2 border-b border-hairline pb-1.5">
              <CornerDownRight className="w-3.5 h-3.5 text-accent shrink-0" />
              <span>{insNode.title || t('wb.embedInsert', { target: insNode.target })}</span>
            </div>
            {isCycle ? (
              <p className="text-xs text-semantic-warning italic">
                {t('wb.embedCycleDetected', { target: insNode.target })}
              </p>
            ) : targetNote && resolvedId ? (
              <WBPreview
                content={targetNote.body}
                visitedNoteIds={new Set([...Array.from(currentVisited), resolvedId])}
                depth={depth + 1}
              />
            ) : (
              <p className="text-xs text-muted italic">
                {t('wb.embedNotFound', { target: insNode.target })}
              </p>
            )}
          </Card>
        );
      }

      case 'list': {
        const lNode = node as WBListNode;
        if (lNode.ordered) {
          return (
            <ol key={index} className="list-decimal list-inside my-2 space-y-1 text-sm text-secondary">
              {lNode.items.map((it, ii) => (
                <li key={ii}>{it.children.map((c, ci) => renderInline(c, ci))}</li>
              ))}
            </ol>
          );
        }
        return (
          <ul key={index} className="list-disc list-inside my-2 space-y-1 text-sm text-secondary">
            {lNode.items.map((it, ii) => (
              <li key={ii} className={it.checked !== undefined ? 'list-none flex items-center gap-2' : ''}>
                {it.checked !== undefined && (
                  it.checked ? (
                    <CheckSquare className="w-3.5 h-3.5 text-accent shrink-0" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-muted shrink-0" />
                  )
                )}
                <span>{it.children.map((c, ci) => renderInline(c, ci))}</span>
              </li>
            ))}
          </ul>
        );
      }

      case 'table': {
        const tNode = node as WBTableNode;
        return (
          <Card key={index} variant="surface" className="my-3 overflow-x-auto">
            <table className="w-full text-left text-xs text-secondary divide-y divide-hairline">
              <thead className="bg-elevated font-semibold text-primary">
                <tr>
                  {tNode.headers.map((h, hi) => (
                    <th key={hi} className="px-3 py-2">
                      {tNode.headerNodes?.[hi]?.map((c, ci) => renderInline(c, ci)) || h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline bg-canvas/60">
                {tNode.rows.map((row, ri) => (
                  <tr key={ri} className="hover:bg-hover/50 transition-colors">
                    {row.map((cell, ci) => (
                      <td key={ci} className="px-3 py-2 whitespace-nowrap">
                        {tNode.rowNodes?.[ri]?.[ci]?.map((c, cii) => renderInline(c, cii)) || cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        );
      }

      case 'codeblock': {
        const cNode = node as WBCodeBlockNode;
        return (
          <pre
            key={index}
            className="my-3 p-3 rounded-md bg-canvas border border-hairline font-mono text-xs text-accent overflow-x-auto"
          >
            <code>{cNode.code}</code>
          </pre>
        );
      }

      case 'blockquote': {
        const bNode = node as WBBlockquoteNode;
        return (
          <blockquote
            key={index}
            className="my-3 pl-4 border-l-2 border-accent text-muted italic text-sm"
          >
            {bNode.children && bNode.children.length > 0
              ? bNode.children.map((c, ci) => renderBlockNode(c, ci))
              : bNode.text}
          </blockquote>
        );
      }

      case 'hr':
        return <hr key={index} className="my-4 border-hairline" />;

      default:
        return null;
    }
  };

  return (
    <div className={clsx('wbmd-preview text-primary font-sans selection:bg-accent-subtle', className)}>
      {ast.map((node, i) => renderBlockNode(node, i))}
    </div>
  );
};
