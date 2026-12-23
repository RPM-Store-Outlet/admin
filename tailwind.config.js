/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx}", "./components/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: { red: "#e30613", dark: "#b0040e" },
      },
    },
  },
  plugins: [],
};
