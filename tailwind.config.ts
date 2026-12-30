import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          900: "#0D2448",
          800: "#14315D",
          700: "#1B3E73",
        },
        brand: {
          50: "#EDF4FF",
          100: "#D6E4FF",
          500: "#2563EB",
          600: "#1D63ED",
          700: "#1751C8",
        },
        canvas: "#F2F6FC",
      },
      boxShadow: {
        card: "0 1px 3px 0 rgba(15, 23, 42, 0.05), 0 4px 12px -2px rgba(15, 23, 42, 0.03)",
        "card-hover": "0 4px 16px -2px rgba(29, 99, 237, 0.10), 0 2px 6px -1px rgba(15, 23, 42, 0.05)",
      },
    },
  },
  plugins: [],
};

export default config;
