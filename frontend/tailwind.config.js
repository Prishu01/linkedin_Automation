/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        linkedin: {
          blue: {
            DEFAULT: '#0229bf',
            hover: '#004182',
            light: '#EBF4FE',
          },
          bg: '#F3F2EF',
          card: '#FFFFFF',
          text: {
            primary: '#191919',
            secondary: '#5E5E5E',
          },
          border: {
            light: '#EBEBEB',
            mid: '#DFDFDF',
          },
          success: {
            DEFAULT: '#057642',
            bg: '#E7F3EC',
          },
          error: {
            DEFAULT: '#CC1016',
            bg: '#FDF2F2',
          },
          warning: {
            DEFAULT: '#C37D0E',
            bg: '#FDF8E7',
          },
        },
      },
    },
  },
  plugins: [],
}


