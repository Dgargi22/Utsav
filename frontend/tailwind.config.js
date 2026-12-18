/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        midnight: { 50: '#eef1fb', 100: '#d9dff3', 200: '#b3bde6', 300: '#8593cf', 400: '#5668b3', 500: '#3a4b94', 600: '#2b3a78', 700: '#1f2b5c', 800: '#141d44', 900: '#0d1432', 950: '#080c22' },
        gold: { 50: '#fff9e6', 100: '#fff0bf', 200: '#ffe28a', 300: '#f8cf5a', 400: '#eab938', 500: '#d4a01f', 600: '#b07d14', 700: '#8a5f12' },
        ivory: { 50: '#fffefa', 100: '#fbf7ec', 200: '#f4edda', 300: '#e9dfc3' },
      },
      fontFamily: {
        display: ['"Fraunces Variable"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans Variable"', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        draw: { from: { strokeDashoffset: '1' }, to: { strokeDashoffset: '0' } },
        glow: { '0%,100%': { opacity: '.55' }, '50%': { opacity: '1' } },
      },
      animation: { draw: 'draw 2.4s ease-out forwards', glow: 'glow 3.2s ease-in-out infinite' },
    },
  },
  plugins: [],
};
