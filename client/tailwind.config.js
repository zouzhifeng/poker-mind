/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#6BA5F7',
          dark: '#4B8EEE',
        },
        surface: {
          DEFAULT: '#111118',
          card: '#1C1C28',
          hover: '#282837',
        },
      },
    },
  },
  plugins: [],
}
