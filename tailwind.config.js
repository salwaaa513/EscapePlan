/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'bg-primary': '#FFFFFF',
        'bg-secondary': '#FAF7F2',
        primary: '#0F5C5C',
        badge: '#E3EFEA',
        peach: '#FDEEE4',
        cta: '#C95B6B',
        'cta-hover': '#B44B5B',
        'text-primary': '#0F172A',
        'text-secondary': '#475569',
        'border-subtle': '#E2E8F0',
      },
      fontFamily: {
        heading: ['"Plus Jakarta Sans"', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
