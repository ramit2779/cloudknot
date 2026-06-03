import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./config/**/*.{js,ts}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "sans-serif",
        ],
      },
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        chart: {
          "1": "hsl(var(--chart-1))",
          "2": "hsl(var(--chart-2))",
          "3": "hsl(var(--chart-3))",
          "4": "hsl(var(--chart-4))",
          "5": "hsl(var(--chart-5))",
        },
        dark: {
          "900": "#0B0B18",
          "800": "#0F0F1E",
          "700": "#13131E",
          "600": "#1A1A2E",
          "500": "#222236",
          "400": "#2D2D45",
        },
        violet: {
          "600": "#7C3AED",
          "500": "#8B5CF6",
          "400": "#A78BFA",
          "300": "#C4B5FD",
        },
        cyan: {
          "500": "#06B6D4",
          "400": "#22D3EE",
        },
        emerald: {
          "500": "#10B981",
          "400": "#34D399",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
      boxShadow: {
        soft: "0 1px 3px rgba(0,0,0,0.3), 0 2px 8px rgba(0,0,0,0.3)",
        "soft-lg":
          "0 4px 12px rgba(0,0,0,0.4), 0 8px 24px rgba(0,0,0,0.4)",
        "soft-xl":
          "0 12px 40px rgba(0,0,0,0.5), 0 24px 64px rgba(0,0,0,0.5)",
        "glow-purple": "0 0 20px rgba(124,58,237,0.4)",
        "glow-teal": "0 0 20px rgba(6,182,212,0.4)",
        card: "0 4px 24px rgba(0,0,0,0.4)",
        "card-lg": "0 8px 48px rgba(0,0,0,0.5)",
      },
      spacing: {
        "18": "4.5rem",
        "22": "5.5rem",
        "30": "7.5rem",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;
