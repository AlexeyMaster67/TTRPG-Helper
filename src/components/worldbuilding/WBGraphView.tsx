import React, { useRef, useEffect, useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, ArrowLeft } from 'lucide-react';
import { useTranslation } from '../../i18n';
import { useWBStore } from '../../store/wbStore';
import { WBGraphNode, WBEntityType } from '../../types/wbmd';
import { Button, Card } from '../ui';

interface GraphPalette {
  bgCanvas: string;
  edge: string;
  labelDefault: string;
  labelHover: string;
  ringActive: string;
  ringHover: string;
  types: Record<WBEntityType, string>;
}

const DEFAULT_GRAPH_PALETTE: GraphPalette = {
  bgCanvas: '#0b0d11',
  edge: 'rgba(255, 255, 255, 0.16)',
  labelDefault: '#c9cfd9',
  labelHover: '#f3f4f6',
  ringActive: '#f3f4f6',
  ringHover: 'rgba(243, 244, 246, 0.7)',
  types: {
    npc: '#8b5cf6',
    location: '#3dd68c',
    faction: '#e5b84b',
    quest: '#4f9cf9',
    item: '#f59e0b',
    session: '#e5484d',
    lore: '#939cad',
    custom: '#c9cfd9',
  },
};

function readGraphPalette(): GraphPalette {
  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    typeof getComputedStyle !== 'function'
  ) {
    return DEFAULT_GRAPH_PALETTE;
  }

  const styles = getComputedStyle(document.documentElement);
  const readVar = (name: string, fallback: string) =>
    styles.getPropertyValue(name).trim() || fallback;

  return {
    bgCanvas: readVar('--bg-canvas', DEFAULT_GRAPH_PALETTE.bgCanvas),
    edge: readVar('--border-strong', DEFAULT_GRAPH_PALETTE.edge),
    labelDefault: readVar('--text-secondary', DEFAULT_GRAPH_PALETTE.labelDefault),
    labelHover: readVar('--text-primary', DEFAULT_GRAPH_PALETTE.labelHover),
    ringActive: readVar('--text-primary', DEFAULT_GRAPH_PALETTE.ringActive),
    ringHover: readVar('--text-secondary', DEFAULT_GRAPH_PALETTE.ringHover),
    types: {
      npc: readVar('--semantic-magic', DEFAULT_GRAPH_PALETTE.types.npc),
      location: readVar('--semantic-heal', DEFAULT_GRAPH_PALETTE.types.location),
      faction: readVar('--accent', DEFAULT_GRAPH_PALETTE.types.faction),
      quest: readVar('--semantic-save', DEFAULT_GRAPH_PALETTE.types.quest),
      item: readVar('--semantic-warning', DEFAULT_GRAPH_PALETTE.types.item),
      session: readVar('--semantic-damage', DEFAULT_GRAPH_PALETTE.types.session),
      lore: readVar('--text-muted', DEFAULT_GRAPH_PALETTE.types.lore),
      custom: readVar('--text-secondary', DEFAULT_GRAPH_PALETTE.types.custom),
    },
  };
}

export const WBGraphView: React.FC = () => {
  const { t } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const graphIndex = useWBStore((s) => s.graphIndex);
  const selectNote = useWBStore((s) => s.selectNote);
  const setViewMode = useWBStore((s) => s.setViewMode);
  const activeNoteId = useWBStore((s) => s.activeNoteId);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hoveredNode, setHoveredNode] = useState<WBGraphNode | null>(null);

  const paletteRef = useRef<GraphPalette>(readGraphPalette());
  const nodesRef = useRef<WBGraphNode[]>([]);
  const edgesRef = useRef<{ source: string; target: string }[]>([]);
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const draggedNodeRef = useRef<WBGraphNode | null>(null);
  const viewRef = useRef({ pan, zoom, hoveredNodeId: hoveredNode?.id ?? null, activeNoteId });

  useEffect(() => {
    viewRef.current = { pan, zoom, hoveredNodeId: hoveredNode?.id ?? null, activeNoteId };
  }, [pan, zoom, hoveredNode, activeNoteId]);

  // Sync palette with active CSS theme variables
  useEffect(() => {
    paletteRef.current = readGraphPalette();
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') {
      return;
    }
    const observer = new MutationObserver(() => {
      paletteRef.current = readGraphPalette();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-system', 'class', 'style'],
    });
    return () => observer.disconnect();
  }, []);

  // Initialize simulation positions
  useEffect(() => {
    if (!graphIndex) return;

    const count = graphIndex.graphNodes.length;
    const radius = Math.min(260, 60 + count * 15);

    nodesRef.current = graphIndex.graphNodes.map((n, i) => {
      const angle = (i / Math.max(1, count)) * 2 * Math.PI;
      return {
        ...n,
        x: n.x ?? Math.cos(angle) * radius + (Math.random() - 0.5) * 50,
        y: n.y ?? Math.sin(angle) * radius + (Math.random() - 0.5) * 50,
        vx: 0,
        vy: 0,
      };
    });

    edgesRef.current = graphIndex.graphEdges;
  }, [graphIndex]);

  // Main animation / rendering loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const render = () => {
      const palette = paletteRef.current;
      const { pan: curPan, zoom: curZoom, hoveredNodeId, activeNoteId: curActiveId } =
        viewRef.current;
      const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width <= 0 || height <= 0) {
        animId = requestAnimationFrame(render);
        return;
      }
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = palette.bgCanvas;
      ctx.fillRect(0, 0, width, height);

      // Subtle background dot grid
      const gridStep = 28 * curZoom;
      if (gridStep >= 10) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
        const ox = ((width / 2 + curPan.x) % gridStep + gridStep) % gridStep;
        const oy = ((height / 2 + curPan.y) % gridStep + gridStep) % gridStep;
        for (let gx = ox; gx < width; gx += gridStep) {
          for (let gy = oy; gy < height; gy += gridStep) {
            ctx.fillRect(gx - 0.75, gy - 0.75, 1.5, 1.5);
          }
        }
      }

      ctx.translate(width / 2 + curPan.x, height / 2 + curPan.y);
      ctx.scale(curZoom, curZoom);

      const nodes = nodesRef.current;
      const edges = edgesRef.current;
      const nodeMap = new Map<string, WBGraphNode>();
      for (const n of nodes) nodeMap.set(n.id, n);

      // 1. Repulsion between all nodes
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const n1 = nodes[i];
          const n2 = nodes[j];
          const dx = (n1.x || 0) - (n2.x || 0);
          const dy = (n1.y || 0) - (n2.y || 0);
          const distSq = dx * dx + dy * dy + 0.1;
          const dist = Math.sqrt(distSq);
          if (dist < 420) {
            const force = 2800 / distSq;
            const fx = (dx / dist) * force;
            const fy = (dy / dist) * force;
            n1.vx = (n1.vx || 0) + fx;
            n1.vy = (n1.vy || 0) + fy;
            n2.vx = (n2.vx || 0) - fx;
            n2.vy = (n2.vy || 0) - fy;
          }
        }
      }

      // 2. Attraction along edges
      for (const e of edges) {
        const s = nodeMap.get(e.source);
        const targetNode = nodeMap.get(e.target);
        if (s && targetNode) {
          const dx = (targetNode.x || 0) - (s.x || 0);
          const dy = (targetNode.y || 0) - (s.y || 0);
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const force = (dist - 145) * 0.035;
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          s.vx = (s.vx || 0) + fx;
          s.vy = (s.vy || 0) + fy;
          targetNode.vx = (targetNode.vx || 0) - fx;
          targetNode.vy = (targetNode.vy || 0) - fy;
        }
      }

      // 3. Center gravity & friction
      for (const n of nodes) {
        if (n !== draggedNodeRef.current) {
          n.vx = ((n.vx || 0) - (n.x || 0) * 0.006) * 0.85;
          n.vy = ((n.vy || 0) - (n.y || 0) * 0.006) * 0.85;
          n.x = (n.x || 0) + n.vx;
          n.y = (n.y || 0) + n.vy;
        }
      }

      // Connected set for hover highlight
      const connectedIds = new Set<string>();
      if (hoveredNodeId) {
        connectedIds.add(hoveredNodeId);
        for (const e of edges) {
          if (e.source === hoveredNodeId) connectedIds.add(e.target);
          if (e.target === hoveredNodeId) connectedIds.add(e.source);
        }
      }

      // Draw Edges
      for (const e of edges) {
        const s = nodeMap.get(e.source);
        const targetNode = nodeMap.get(e.target);
        if (!s || !targetNode) continue;
        const isHighlighted =
          hoveredNodeId && (e.source === hoveredNodeId || e.target === hoveredNodeId);
        ctx.beginPath();
        ctx.moveTo(s.x || 0, s.y || 0);
        ctx.lineTo(targetNode.x || 0, targetNode.y || 0);
        ctx.lineWidth = isHighlighted ? 1.8 : 1;
        ctx.strokeStyle = isHighlighted
          ? 'rgba(229, 184, 75, 0.72)'
          : hoveredNodeId
          ? 'rgba(148, 163, 184, 0.12)'
          : 'rgba(148, 163, 184, 0.28)';
        ctx.stroke();
      }

      // Draw Nodes
      for (const n of nodes) {
        const isHovered = hoveredNodeId === n.id;
        const isActive = curActiveId === n.id;
        const isDimmed = Boolean(hoveredNodeId && !connectedIds.has(n.id));
        const nodeColor = palette.types[n.type] || palette.types.faction;
        const nodeRadius = Math.max(6, Math.min(12, 5 + Math.sqrt(n.val || 2) * 1.4));
        const drawRadius = isHovered || isActive ? nodeRadius + 2 : nodeRadius;
        const nx = n.x || 0;
        const ny = n.y || 0;

        ctx.save();
        ctx.globalAlpha = isDimmed ? 0.3 : 1;

        // Subtle outer glow for active/hovered
        if (isActive || isHovered) {
          ctx.beginPath();
          ctx.arc(nx, ny, drawRadius + 5, 0, 2 * Math.PI);
          ctx.fillStyle = isActive ? 'rgba(229, 184, 75, 0.22)' : 'rgba(255, 255, 255, 0.12)';
          ctx.fill();
        }

        // Node circle
        ctx.beginPath();
        ctx.arc(nx, ny, drawRadius, 0, 2 * Math.PI);
        ctx.fillStyle = nodeColor;
        ctx.fill();

        ctx.lineWidth = isActive ? 2 : 1.5;
        ctx.strokeStyle = isActive
          ? palette.ringActive
          : isHovered
          ? palette.ringHover
          : palette.bgCanvas;
        ctx.stroke();

        // Label pill below node
        const fontSize = isHovered || isActive ? 11 : 10;
        ctx.font = `${isHovered || isActive ? '600' : '500'} ${fontSize}px Inter, system-ui, sans-serif`;
        const textWidth = ctx.measureText(n.title).width;
        const pillW = textWidth + 10;
        const pillH = fontSize + 6;
        const pillX = nx - pillW / 2;
        const pillY = ny + drawRadius + 6;

        ctx.fillStyle = 'rgba(11, 13, 17, 0.84)';
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillW, pillH, 4);
        ctx.fill();
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = isHovered || isActive ? 'rgba(229, 184, 75, 0.45)' : 'rgba(255, 255, 255, 0.08)';
        ctx.stroke();

        ctx.fillStyle = isHovered || isActive ? palette.labelHover : palette.labelDefault;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(n.title, nx, pillY + pillH / 2 + 0.5);

        ctx.restore();
      }

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left - canvas.clientWidth / 2 - pan.x) / zoom;
    const my = (e.clientY - rect.top - canvas.clientHeight / 2 - pan.y) / zoom;

    for (const n of nodesRef.current) {
      const dx = mx - (n.x || 0);
      const dy = my - (n.y || 0);
      const r = (n.val || 10) + 4;
      if (dx * dx + dy * dy <= r * r) {
        draggedNodeRef.current = n;
        return;
      }
    }

    isDraggingRef.current = true;
    dragStartRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left - canvas.clientWidth / 2 - pan.x) / zoom;
    const my = (e.clientY - rect.top - canvas.clientHeight / 2 - pan.y) / zoom;

    if (draggedNodeRef.current) {
      draggedNodeRef.current.x = mx;
      draggedNodeRef.current.y = my;
      return;
    }

    if (isDraggingRef.current) {
      setPan({
        x: e.clientX - dragStartRef.current.x,
        y: e.clientY - dragStartRef.current.y,
      });
      return;
    }

    let found: WBGraphNode | null = null;
    for (const n of nodesRef.current) {
      const dx = mx - (n.x || 0);
      const dy = my - (n.y || 0);
      const r = (n.val || 10) + 4;
      if (dx * dx + dy * dy <= r * r) {
        found = n;
        break;
      }
    }
    setHoveredNode(found);
  };

  const handleMouseUp = () => {
    if (draggedNodeRef.current) {
      draggedNodeRef.current = null;
    }
    isDraggingRef.current = false;
  };

  const handleClick = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left - canvas.clientWidth / 2 - pan.x) / zoom;
    const my = (e.clientY - rect.top - canvas.clientHeight / 2 - pan.y) / zoom;

    for (const n of nodesRef.current) {
      const dx = mx - (n.x || 0);
      const dy = my - (n.y || 0);
      const r = (n.val || 10) + 4;
      if (dx * dx + dy * dy <= r * r) {
        selectNote(n.id);
        setViewMode('workspace');
        return;
      }
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.15 : 0.85;
    setZoom((z) => Math.max(0.3, Math.min(3.5, z * factor)));
  };

  return (
    <div className="relative w-full h-full bg-canvas overflow-hidden flex flex-col">
      {/* Top Controls Toolbar */}
      <Card
        variant="surface"
        className="absolute top-3 left-3 z-[var(--z-sticky,20)] flex items-center gap-1.5 p-1.5 bg-surface border-hairline shadow-panel"
      >
        <Button
          variant="secondary"
          size="xs"
          onClick={() => setViewMode('workspace')}
          icon={<ArrowLeft className="w-3.5 h-3.5" />}
        >
          <span>{t('wb.backToNotes')}</span>
        </Button>

        <div className="w-px h-4 bg-hairline mx-0.5" />

        <Button
          variant="icon"
          size="xs"
          onClick={() => setZoom((z) => Math.min(3.5, z * 1.2))}
          title={t('wb.zoomIn')}
          aria-label={t('wb.zoomIn')}
        >
          <ZoomIn className="w-4 h-4" />
        </Button>
        <Button
          variant="icon"
          size="xs"
          onClick={() => setZoom((z) => Math.max(0.3, z * 0.8))}
          title={t('wb.zoomOut')}
          aria-label={t('wb.zoomOut')}
        >
          <ZoomOut className="w-4 h-4" />
        </Button>
        <Button
          variant="icon"
          size="xs"
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          title={t('wb.resetZoom')}
          aria-label={t('wb.resetZoom')}
        >
          <RotateCcw className="w-4 h-4" />
        </Button>
      </Card>

      {/* Legend */}
      <Card
        variant="surface"
        className="absolute bottom-3 left-3 z-[var(--z-sticky,20)] flex flex-wrap gap-3 px-3 py-2 bg-surface border-hairline text-[11px] text-secondary select-none shadow-panel"
      >
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-semantic-magic" /> {t('wb.legendNpc')}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-semantic-heal" /> {t('wb.legendLocation')}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-accent" /> {t('wb.legendFaction')}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-semantic-save" /> {t('wb.legendQuest')}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-muted" /> {t('wb.legendLore')}
        </span>
      </Card>

      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onClick={handleClick}
        onWheel={handleWheel}
        className="w-full h-full cursor-grab active:cursor-grabbing block"
      />
    </div>
  );
};
