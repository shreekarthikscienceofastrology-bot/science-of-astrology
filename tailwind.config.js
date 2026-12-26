module.exports = {
  content: ['./*.html', './js/**/*.js'],
  theme: {
    extend: {
      colors: {
        gold: {
          50: '#FAF6EA',
          100: '#F3E6C2',
          200: '#E6CB85',
          300: '#D1A848',
          400: '#B8861B',
          500: '#9B6E13',
          600: '#825A0B',
          700: '#6A4706',
          800: '#523503',
          900: '#382301'
        }
      },
      fontFamily: {
        serif: ['Arial', 'Helvetica', 'sans-serif'],
        decorative: ['Arial', 'Helvetica', 'sans-serif'],
        script: ['Arial', 'Helvetica', 'sans-serif'],
        sans: ['Arial', 'Helvetica', 'sans-serif']
      }
    }
  },
  plugins: []
};
