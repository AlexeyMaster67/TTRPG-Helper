/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // 4-Layer Matte Slate Surfaces
        canvas: 'var(--bg-canvas, #0b0d11)',
        surface: 'var(--bg-surface, #11141b)',
        'surface-solid': 'var(--bg-surface-solid, #11141b)',
        'surface-translucent': 'var(--bg-surface-translucent, rgba(17, 20, 27, 0.9))',
        elevated: 'var(--bg-elevated, #171b24)',
        hover: 'var(--bg-hover, #1e2430)',
        active: 'var(--bg-active, #252d3c)',

        // Borders & Typography Tokens
        hairline: 'var(--border-hairline, rgba(255, 255, 255, 0.08))',
        'border-strong': 'var(--border-strong, rgba(255, 255, 255, 0.16))',
        'border-accent': 'var(--border-accent, rgba(229, 184, 75, 0.35))',

        primary: 'var(--text-primary, #f3f4f6)',
        secondary: 'var(--text-secondary, #c9cfd9)',
        muted: 'var(--text-muted, #939cad)',
        dim: 'var(--text-dim, #656e80)',

        // System Accent
        accent: {
          DEFAULT: 'var(--accent, #e5b84b)',
          hover: 'var(--accent-hover, #ecc565)',
          active: 'var(--accent-active, #cf9f34)',
          subtle: 'var(--accent-subtle, rgba(229, 184, 75, 0.12))',
          text: 'var(--accent-text, #0b0d11)',
        },

        // Semantic Invariants
        semantic: {
          damage: 'var(--semantic-damage, #e5484d)',
          heal: 'var(--semantic-heal, #3dd68c)',
          save: 'var(--semantic-save, #4f9cf9)',
          info: 'var(--semantic-save, #4f9cf9)',
          warning: 'var(--semantic-warning, #f59e0b)',
          magic: 'var(--semantic-magic, #8b5cf6)',
        },
      },
      borderRadius: {
        xs: 'var(--radius-xs, 4px)',
        sm: 'var(--radius-sm, 6px)',
        md: 'var(--radius-md, 10px)',
        lg: 'var(--radius-lg, 14px)',
        xl: 'var(--radius-xl, 18px)',
        card: 'var(--radius-card, 10px)',
        pill: 'var(--radius-pill, 9999px)',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['var(--font-mono)', '"JetBrains Mono"', 'Consolas', 'monospace'],
        heading: ['var(--font-heading)', 'Manrope', 'sans-serif'],
      },
      boxShadow: {
        sm: 'var(--shadow-sm, 0 1px 2px rgba(0, 0, 0, 0.45))',
        panel: 'var(--shadow-panel, 0 8px 24px -4px rgba(0, 0, 0, 0.55))',
        modal: 'var(--shadow-modal, 0 20px 48px -8px rgba(0, 0, 0, 0.75))',
      },
    },
  },
  plugins: [],
}
