import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          50: "#eef2f8",
          100: "#d9e2ef",
          200: "#b3c5de",
          300: "#8aa5c9",
          400: "#5a7fb0",
          500: "#2f5a93",
          600: "#1d4278",
          700: "#14305a",
          800: "#0f2547",
          900: "#0a1a33",
        },
        gold: {
          300: "#ecd382",
          400: "#e0bb4a",
          500: "#c9a227",
          600: "#a8851c",
        },
      },
    },
  },
  plugins: [],
};

export default config;
