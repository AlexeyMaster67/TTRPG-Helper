import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';

const SRC_ROOT = path.resolve(__dirname, '..');

function collectTsxFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTsxFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.tsx')) {
      results.push(full);
    }
  }
  return results;
}

const ALL_COMPONENT_FILES = [
  path.join(SRC_ROOT, 'App.tsx'),
  ...collectTsxFiles(path.join(SRC_ROOT, 'components')),
];

const NON_UI_KIT_FILES = ALL_COMPONENT_FILES.filter(
  (f) => !f.replace(/\\/g, '/').includes('/src/components/ui/')
);

const FORBIDDEN_STYLE_PATTERNS: Array<{ name: string; regex: RegExp; nonUiOnly?: boolean }> = [
  { name: 'legacy ddb-* class', regex: /\bddb-/ },
  { name: 'neon glow shadow-[0_0_*]', regex: /shadow-\[0_0_/ },
  { name: 'raw Tailwind gradient', regex: /bg-gradient-/ },
  { name: 'arbitrary hex color class', regex: /\b(?:bg|border|text)-\[#/ },
  { name: 'pulse/bounce UI noise', regex: /\b(?:animate-pulse|animate-bounce)\b/ },
  { name: 'legacy rounded-glass radius', regex: /\brounded-glass/ },
  { name: 'legacy glass-panel / glass-pill', regex: /\b(?:glass-panel|glass-pill)\b/ },
  { name: 'deprecated TabsPill usage', regex: /\bTabsPill\b/ },
  { name: 'invalid Tailwind py-0.2', regex: /\bpy-0\.2\b/ },
  { name: 'unwrapped fixed inset-0 overlay', regex: /\bfixed inset-0\b/, nonUiOnly: true },
  { name: 'raw HTML <button> element', regex: /<button\b/, nonUiOnly: true },
];

describe('Design Consistency & Zero-Seam UI Parity Audit', () => {
  it('covers all UI files under src/App.tsx and src/components/', () => {
    expect(ALL_COMPONENT_FILES.length).toBeGreaterThan(95);
    expect(fs.existsSync(path.join(SRC_ROOT, 'components', 'ui', 'TabsPill.tsx'))).toBe(false);
  });

  for (const rule of FORBIDDEN_STYLE_PATTERNS) {
    it(`has zero occurrences of ${rule.name}`, () => {
      const targetFiles = rule.nonUiOnly ? NON_UI_KIT_FILES : ALL_COMPONENT_FILES;
      const offenders: string[] = [];

      for (const file of targetFiles) {
        const content = fs.readFileSync(file, 'utf-8');
        if (rule.regex.test(content)) {
          offenders.push(path.relative(SRC_ROOT, file).replace(/\\/g, '/'));
        }
      }

      expect(offenders, `${rule.name} found in: ${offenders.join(', ')}`).toEqual([]);
    });
  }

  it('removes legacy .ddb-* and .glass-* classes from index.css and tokens.css', () => {
    const indexCss = fs.readFileSync(path.join(SRC_ROOT, 'index.css'), 'utf-8');
    const tokensCss = fs.readFileSync(path.join(SRC_ROOT, 'tokens.css'), 'utf-8');

    expect(indexCss).not.toMatch(/\.ddb-/);
    expect(indexCss).not.toMatch(/\.glass-panel/);
    expect(indexCss).not.toMatch(/radial-gradient/);
    expect(tokensCss).not.toMatch(/body::before/);
    expect(tokensCss).not.toMatch(/--accent-glow-intense/);
  });
});
