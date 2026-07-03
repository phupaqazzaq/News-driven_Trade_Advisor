/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans:  ['Raleway', 'system-ui', 'sans-serif'],
        serif: ['Lora', 'Georgia', 'serif'],
        mono:  ['Fira Code', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        bio: {
          bg:      '#050E0A',
          surface: '#0B1912',
          raised:  '#12251A',
          border:  '#1D3A2B',
          text:    '#EAF7F0',
          muted:   '#85AD9A',
          dim:     '#4F7060',
          green:   '#3DFFA8',
          cyan:    '#45E8E8',
          pink:    '#FF8FA6',
        },
      },
    },
  },
  plugins: [],
}
