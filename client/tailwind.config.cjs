/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#0F2747',
        primary: '#1F4E8C',
        soft: '#E8F0FA',
        ivory: '#FAF9F6',
        gold: '#C2A45F',
      },
    },
  },
  plugins: [],
};
