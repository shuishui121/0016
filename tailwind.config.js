/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      fontFamily: {
        song: ['"SimSun"', '"STSong"', '"宋体"', 'serif'],
        fangsong: ['"FangSong"', '"STFangsong"', '"仿宋"', 'serif'],
      },
      colors: {
        'diff-unique': 'rgba(147, 197, 253, 0.4)',
        'diff-variation': 'rgba(251, 191, 36, 0.5)',
        'diff-missing': 'rgba(156, 163, 175, 0.3)',
      },
    },
  },
  plugins: [],
};
