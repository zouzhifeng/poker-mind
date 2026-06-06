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
          DEFAULT: '#3B82F6',
          dark: '#2563EB',
        },
        surface: {
          DEFAULT: '#1E1E2E',
          card: '#2A2A3E',
          hover: '#363650',
        },
      },
    },
  },
  plugins: [],
}
