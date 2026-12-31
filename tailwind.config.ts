import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "var(--font-inter)",
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "Roboto",
          "sans-serif",
        ],
      },
      colors: {
        navy: {
          900: "#082F63",
          800: "#0D3B78",
          700: "#14233B",
        },
        brand: {
          50: "#DCEBFC",
          100: "#D8E3F0",
          500: "#2563EB",
          600: "#0756D9",
          700: "#0649BA",
        },
        canvas: "#EAF3FF",
      },
      boxShadow: {
        card: "0 1px 2px 0 rgba(20, 35, 59, 0.04), 0 4px 12px -2px rgba(8, 47, 99, 0.05)",
        "card-hover": "0 4px 16px -2px rgba(7, 86, 217, 0.10), 0 2px 6px -1px rgba(20, 35, 59, 0.05)",
      },
    },
  },
  plugins: [],
};

export default config;
