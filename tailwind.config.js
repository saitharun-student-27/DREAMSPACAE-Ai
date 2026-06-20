/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        space: ["'Space Grotesk'", "sans-serif"],
        outfit: ["Outfit", "sans-serif"],
        cormorant: ["'Cormorant Garamond'", "serif"],
        cursive: ["'Rustic Roadway'", "'Alex Brush'", "'Playfair Display'", "cursive"],
      },
      colors: {
        cosmic: {
          bg: "#02020a",
          card: "rgba(13, 11, 38, 0.4)",
          navy: "#0a0720",
          indigo: "#120b34",
          purple: "#4c1a82",
          magenta: "#d147a3",
          cyan: "#00f2fe",
          pink: "#ff0844",
        }
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
        'float-slow': 'float 8s ease-in-out infinite',
        'glow': 'glow 3s ease-in-out infinite alternate',
        'spin-slow': 'spin 12s linear infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        glow: {
          '0%': { boxShadow: '0 0 5px rgba(0, 242, 254, 0.2), 0 0 10px rgba(106, 13, 173, 0.2)' },
          '100%': { boxShadow: '0 0 20px rgba(0, 242, 254, 0.6), 0 0 35px rgba(106, 13, 173, 0.6)' },
        }
      },
      backdropBlur: {
        xs: '2px',
      }
    },
  },
  plugins: [],
}
