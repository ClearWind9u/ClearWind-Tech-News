/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.ts',
  ],
  theme: {
    // Replaces the default scales on purpose: a class outside these lists produces no CSS.
    fontSize: {
      xs: ['13px', '18px'],
      sm: ['15px', '22px'],
      base: ['17px', '26px'],
      lg: ['20px', '26px'],
      xl: ['24px', '31px'],
      '2xl': ['28px', '35px'],
      '3xl': ['36px', '43px'],
    },
    fontWeight: {
      normal: '400',
      semibold: '600',
      extrabold: '800',
    },
    borderRadius: {
      none: '0',
      DEFAULT: '4px', // photos, buttons, inputs
      lg: '8px', // dialogs, menus
      pill: '9999px', // selected filter chips, count badges
    },
    extend: {
      colors: {
        // Semantic tokens backed by CSS variables in app/globals.css (switch with html.light / html.dark)
        canvas: 'var(--bg-page)',
        surface: 'var(--bg-card)',
        'surface-hover': 'var(--bg-card-hover)',
        subtle: 'var(--bg-subtle)',
        line: 'var(--border-color)',
        'line-strong': 'var(--border-strong)',
        body: 'var(--text-primary)',
        muted: 'var(--text-secondary)',
        faint: 'var(--text-muted)',
        accent: 'var(--accent)',
      },
      maxWidth: {
        page: '1168px', // 1120px of content plus the side padding
      },
      fontFamily: {
        sans: ['var(--font-sans)', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fade-in 0.2s ease-out',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' } },
      },
    },
  },
  plugins: [],
};
