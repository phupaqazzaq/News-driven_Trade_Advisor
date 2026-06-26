/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans:  ['Inter', 'system-ui', 'sans-serif'],
        mono:  ['VT323', 'Fira Code', 'ui-monospace', 'monospace'],
        pixel: ['"Press Start 2P"', 'monospace'],
      },
      colors: {
        vapor: {
          pink:    '#FF71CE',
          cyan:    '#01CDFE',
          mint:    '#05FFA1',
          purple:  '#B967FF',
          magenta: '#FF355E',
          bg:      '#0d0015',
          surface: '#130028',
        },
      },
    },
  },
  plugins: [],
}

