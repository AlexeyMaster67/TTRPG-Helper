/**
 * Ruler measurement geometry and token scaling helpers for TacticalBattleMap.
 */

export function getTokenScale(c: any): number {
  if (c.size) {
    const s = String(c.size).toLowerCase();
    if (s.includes('gargantuan') || s.includes('громадный')) return 4.0;
    if (s.includes('huge') || s.includes('огромный')) return 3.0;
    if (s.includes('large') || s.includes('большой')) return 2.0;
    if (s.includes('medium') || s.includes('средний')) return 1.0;
    if (s.includes('small') || s.includes('маленький')) return 0.85;
    if (s.includes('tiny') || s.includes('крошечный')) return 0.6;
  }
  if (typeof c.tokenScale === 'number' && c.tokenScale > 0) return c.tokenScale;
  const size = (c.statblock?.size || c.statblock?.size_ru || '').toLowerCase();
  if (size.includes('gargantuan') || size.includes('громадный')) return 4.0;
  if (size.includes('huge') || size.includes('огромный')) return 3.0;
  if (size.includes('large') || size.includes('большой')) return 2.0;
  return 1.0;
}

/**
 * Snaps a point to either the nearest grid line intersection (corner) or cell center,
 * whichever is closer.
 */
export function snapRulerPoint(
  x: number,
  y: number,
  cellSize: number
): { x: number; y: number; isCorner: boolean } {
  const size = cellSize > 0 ? cellSize : 50;

  const cornerX = Math.round(x / size) * size;
  const cornerY = Math.round(y / size) * size;
  const distCornerSq = (x - cornerX) ** 2 + (y - cornerY) ** 2;

  const centerX = Math.floor(x / size) * size + size / 2;
  const centerY = Math.floor(y / size) * size + size / 2;
  const distCenterSq = (x - centerX) ** 2 + (y - centerY) ** 2;

  if (distCornerSq <= distCenterSq) {
    return { x: cornerX, y: cornerY, isCorner: true };
  }
  return { x: centerX, y: centerY, isCorner: false };
}

/**
 * Calculates distance metrics for the tactical ruler using D&D 5-10-5 diagonal rules.
 */
export function calculateRulerMetrics(
  start: { x: number; y: number; isCorner?: boolean },
  current: { x: number; y: number; isCorner?: boolean },
  cellSize: number
): { feet: number; cells: number; midX: number; midY: number; isCornerToCorner: boolean } {
  const size = cellSize > 0 ? cellSize : 50;

  const startIsCorner =
    start.isCorner ??
    (Math.abs(start.x % size) < 1 && Math.abs(start.y % size) < 1);
  const currentIsCorner =
    current.isCorner ??
    (Math.abs(current.x % size) < 1 && Math.abs(current.y % size) < 1);

  let totalCells = 0;
  let feet = 0;
  const isCornerToCorner = Boolean(startIsCorner && currentIsCorner);

  if (isCornerToCorner) {
    const dxCells = Math.abs(Math.round((current.x - start.x) / size));
    const dyCells = Math.abs(Math.round((current.y - start.y) / size));
    const diagonals = Math.min(dxCells, dyCells);
    const straights = Math.max(dxCells, dyCells) - diagonals;
    totalCells = straights + diagonals + Math.floor(diagonals / 2);
    feet = totalCells * 5;
  } else if (!startIsCorner && !currentIsCorner) {
    const startCol = Math.floor(start.x / size);
    const startRow = Math.floor(start.y / size);
    const endCol = Math.floor(current.x / size);
    const endRow = Math.floor(current.y / size);

    const dxSteps = Math.abs(endCol - startCol);
    const dySteps = Math.abs(endRow - startRow);
    const diagonals = Math.min(dxSteps, dySteps);
    const straights = Math.max(dxSteps, dySteps) - diagonals;

    const stepCost = straights + diagonals + Math.floor(diagonals / 2);
    totalCells = stepCost + 1;
    feet = totalCells * 5;
  } else {
    const dxCells = Math.max(1, Math.round(Math.abs(current.x - start.x) / size));
    const dyCells = Math.max(0, Math.round(Math.abs(current.y - start.y) / size));
    const diagonals = Math.min(dxCells, dyCells);
    const straights = Math.max(dxCells, dyCells) - diagonals;
    totalCells = straights + diagonals + Math.floor(diagonals / 2);
    feet = totalCells * 5;
  }

  return {
    feet,
    cells: totalCells,
    midX: (start.x + current.x) / 2,
    midY: (start.y + current.y) / 2,
    isCornerToCorner,
  };
}

/**
 * Returns the grid cells covered/highlighted by the ruler line.
 */
export function getCoveredCells(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  cellSize: number,
  isCornerToCorner: boolean
): Array<{ col: number; row: number }> {
  const size = cellSize > 0 ? cellSize : 50;

  if (isCornerToCorner) {
    const col0 = Math.round(startX / size);
    const row0 = Math.round(startY / size);
    const col1 = Math.round(endX / size);
    const row1 = Math.round(endY / size);

    if (col0 === col1 && row0 === row1) return [];

    const cells: Array<{ col: number; row: number }> = [];
    const minCol = Math.min(col0, col1);
    const maxCol = Math.max(col0, col1);
    const minRow = Math.min(row0, row1);
    const maxRow = Math.max(row0, row1);

    if (row0 === row1) {
      for (let c = minCol; c < maxCol; c++) {
        cells.push({ col: c, row: minRow });
      }
      return cells;
    }

    if (col0 === col1) {
      for (let r = minRow; r < maxRow; r++) {
        cells.push({ col: minCol, row: r });
      }
      return cells;
    }

    const dx = Math.abs(col1 - col0);
    const dy = Math.abs(row1 - row0);
    const steps = Math.max(dx, dy);
    for (let i = 0; i < steps; i++) {
      const c =
        col0 < col1
          ? col0 + Math.floor((i * dx) / steps)
          : col0 - 1 - Math.floor((i * dx) / steps);
      const r =
        row0 < row1
          ? row0 + Math.floor((i * dy) / steps)
          : row0 - 1 - Math.floor((i * dy) / steps);
      cells.push({ col: c, row: r });
    }
    return cells;
  }

  const col0 = Math.floor(startX / size);
  const row0 = Math.floor(startY / size);
  const col1 = Math.floor(endX / size);
  const row1 = Math.floor(endY / size);

  if (col0 === col1 && row0 === row1) {
    return [{ col: col0, row: row0 }];
  }

  const cells: Array<{ col: number; row: number }> = [];
  const dx = Math.abs(col1 - col0);
  const dy = Math.abs(row1 - row0);
  const steps = Math.max(dx, dy);

  for (let i = 0; i <= steps; i++) {
    const c = Math.round(col0 + ((col1 - col0) * i) / steps);
    const r = Math.round(row0 + ((row1 - row0) * i) / steps);
    cells.push({ col: c, row: r });
  }

  const seen = new Set<string>();
  const uniqueCells: Array<{ col: number; row: number }> = [];
  for (const cell of cells) {
    const key = `${cell.col},${cell.row}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueCells.push(cell);
    }
  }
  return uniqueCells;
}
