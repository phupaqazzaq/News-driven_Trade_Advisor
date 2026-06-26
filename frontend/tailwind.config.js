/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans:    ['Raleway', 'system-ui', 'sans-serif'],
        serif:   ['Lora', 'Georgia', 'serif'],
        mono:    ['Fira Code', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        bio: {
          bg:      '#07110D',
          surface: '#0E1C16',
          raised:  '#14271E',
          border:  '#1E3A2C',
          text:    '#E8F5EE',
          muted:   '#7DA592',
          dim:     '#4D6B5C',
          green:   '#34F5A0',
          cyan:    '#3DE0E0',
          pink:    '#FF8FA0',
        },
      },
    },
  },
  plugins: [],
}
