/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans:   ['Montserrat', 'system-ui', 'sans-serif'],
        mono:   ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
        script: ['"Mr Dafoe"', 'cursive'],
      },
      colors: {
        vice: {
          pink:    '#FF71CE',
          cyan:    '#01CDFE',
          mint:    '#05FFA1',
          purple:  '#B967FF',
          red:     '#FF355E',
          orange:  '#FF9E4F',
          bg:      '#0D0015',
          surface: '#130028',
          text:    '#E8D5FF',
        },
      },
    },
  },
  plugins: [],
}
