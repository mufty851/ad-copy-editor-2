/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#EEF6F8',
          100: '#D0EFF5',
          200: '#A8DDE8',
          300: '#6ECADD',
          400: '#2CBDD6',
          500: '#00A3BF',
          600: '#008FAA',
          700: '#007A9A',
          800: '#005C78',
          900: '#1E3A47',
        },
      },
    },
  },
  plugins: [],
}
