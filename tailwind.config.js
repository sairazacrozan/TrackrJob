/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        saas: {
          primary: '#3867E8',
          'primary-hover': '#2954D1',
          'primary-light': '#EEF3FF',
          bg: '#FFFFFF',
          subtle: '#F7F8FA',
          charcoal: '#202938',
          muted: '#8490A3',
          border: '#E9EDF3',
          card: '#FFFFFF',
        },
        brand: {
          50: '#EEF3FF',
          100: '#DDE7FE',
          200: '#C1D4FD',
          300: '#9ABCFB',
          400: '#6999F7',
          500: '#3867E8',
          600: '#2954D1',
          700: '#1F42AB',
          800: '#183384',
          900: '#132662',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        subtle: '0 1px 2px 0 rgba(16, 24, 40, 0.04)',
        card: '0 1px 3px 0 rgba(16, 24, 40, 0.05), 0 1px 2px -1px rgba(16, 24, 40, 0.05)',
        'card-hover': '0 8px 24px -4px rgba(16, 24, 40, 0.08), 0 2px 6px -2px rgba(16, 24, 40, 0.04)',
        modal: '0 20px 40px -8px rgba(16, 24, 40, 0.12), 0 8px 16px -4px rgba(16, 24, 40, 0.06)',
        dropdown: '0 12px 32px -4px rgba(16, 24, 40, 0.1), 0 4px 12px -2px rgba(16, 24, 40, 0.05)',
      },
    },
  },
  plugins: [],
}
