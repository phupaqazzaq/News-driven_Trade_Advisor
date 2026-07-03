/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans:  ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
        mono:  ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
        head:  ['Silkscreen', 'monospace'],
        pixel: ['"Press Start 2P"', 'monospace'],
      },
      colors: {
        px: {
          bg:      '#1A1C2C',
          surface: '#333C57',
          raised:  '#29366F',
          border:  '#566C86',
          text:    '#F4F4F4',
          muted:   '#94B0C2',
          dim:     '#566C86',
          green:   '#A7F070',
          yellow:  '#FFCD75',
          red:     '#B13E53',
          orange:  '#EF7D57',
          blue:    '#41A6F6',
          cyan:    '#73EFF7',
        },
      },
    },
  },
  plugins: [],
}
