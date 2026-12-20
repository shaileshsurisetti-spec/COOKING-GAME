/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: '#15370D',
        sage: '#728E6D',
        gold: '#E5CD82',
        cream: '#FFF2B4',
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        'pop-in': {
          '0%': { transform: 'scale(0.85)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(21,55,13,0.45)' },
          '70%': { transform: 'scale(1)', boxShadow: '0 0 0 18px rgba(21,55,13,0)' },
          '100%': { transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(21,55,13,0)' },
        },
        'float': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
      animation: {
        'pop-in': 'pop-in 0.28s ease-out',
        'pulse-ring': 'pulse-ring 1.8s ease-out infinite',
        'float': 'float 3s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
