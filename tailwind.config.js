/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './404.html', './assets/app.js'],
  theme: {
    extend: {
      colors: {
        paper: '#f7f5ef',
        ink: '#12211b',
        line: '#e3ded1',
        accent: '#0f5132',
      },
      fontFamily: {
        sans: ['"IBM Plex Sans Arabic"', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'Tahoma', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
