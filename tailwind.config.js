/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#0e0f13',
        surface: '#16181f',
        'surface-elevated': '#1e2029',
        border: '#2a2d3a',
        primary: '#5b6af0',
        'primary-hover': '#4a58e0',
        success: '#3ecf8e',
        warning: '#f5a623',
        danger: '#e05252',
        'text-primary': '#f0f1f5',
        'text-secondary': '#8b8fa8',
        'text-muted': '#4e5168',
      },
      fontFamily: {
        syne: ['Syne', 'sans-serif'],
        sans: ['"DM Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
}
