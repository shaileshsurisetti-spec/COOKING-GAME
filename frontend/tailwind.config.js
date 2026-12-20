/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // ── Primary palette ─────────────────────────────────
        forest: {
          DEFAULT: '#15370D',
          press: '#0B2107', // darker shade for 3D button bottoms
          soft: '#1F4F13', // hover tint
        },
        sage: {
          DEFAULT: '#728E6D',
          deep: '#4E6B48', // hover
          press: '#3E5639', // button bottom shade
        },
        gold: {
          DEFAULT: '#E5CD82',
          press: '#C9B36A', // button bottom shade
        },
        cream: {
          DEFAULT: '#FFF2B4',
          light: '#FFFBE0', // card surface
        },
        ember: {
          DEFAULT: '#C8553D',
          press: '#A8402C',
        },
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pop-in': {
          '0%': { transform: 'scale(0.92)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'pulse-ring': {
          '0%': { boxShadow: '0 0 0 0 rgba(229,205,130,0.7)' },
          '70%': { boxShadow: '0 0 0 16px rgba(229,205,130,0)' },
          '100%': { boxShadow: '0 0 0 0 rgba(229,205,130,0)' },
        },
        bob: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-7px)' },
        },
        wiggle: {
          '0%, 100%': { transform: 'rotate(0deg)' },
          '25%': { transform: 'rotate(-9deg)' },
          '50%': { transform: 'rotate(7deg)' },
          '75%': { transform: 'rotate(-4deg)' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%, 60%': { transform: 'translateX(-6px)' },
          '40%, 80%': { transform: 'translateX(6px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
        'spin-slow': {
          from: { transform: 'rotate(0deg)' },
          to: { transform: 'rotate(360deg)' },
        },
        'xp-pop': {
          '0%': { transform: 'scale(0.4)', opacity: '0' },
          '60%': { transform: 'scale(1.15)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      animation: {
        'fade-up': 'fade-up 250ms ease-out both',
        'pop-in': 'pop-in 250ms ease-out both',
        'pulse-ring': 'pulse-ring 1.9s ease-out infinite',
        bob: 'bob 2.2s ease-in-out infinite',
        wiggle: 'wiggle 0.6s ease-in-out 1',
        shake: 'shake 0.4s ease-in-out 1',
        shimmer: 'shimmer 1.4s linear infinite',
        'spin-slow': 'spin-slow 22s linear infinite',
        'xp-pop': 'xp-pop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both',
      },
      transitionTimingFunction: {
        tactile: 'cubic-bezier(0.2, 0.8, 0.3, 1)',
      },
    },
  },
  plugins: [],
}
