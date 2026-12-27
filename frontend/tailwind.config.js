/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: { 50: '#eff4ed', 100: '#dce8d8', 500: '#66866e', 600: '#4d7058', 700: '#385a45', 800: '#294737' },
        paper: '#f7f5ed', ink: '#27372f', river: '#86aeb0', sand: '#e8dfcb', blush: '#ead4c9'
      },
      fontFamily: { sans: ['DM Sans', 'sans-serif'], display: ['Playfair Display', 'serif'] },
      boxShadow: { soft: '0 12px 36px rgba(44, 60, 47, .08)' }
    }
  },
  plugins: []
};