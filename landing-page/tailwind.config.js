/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        sage: {
          50: '#f4f8f5',
          100: '#e4efe7',
          200: '#cae0d0',
          300: '#a3c8af',
          400: '#76aa88',
          500: '#528d68',
          600: '#3f7253',
          700: '#345b44',
          800: '#2b4938',
          900: '#243c2f',
          950: '#13221a',
        },
      },
      fontFamily: {
        sans: [
          '"Be Vietnam Pro"',
          'Inter',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
