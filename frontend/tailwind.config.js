/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    darkMode: 'class',
    theme: {
        extend: {
            spacing: {
                '4.5': '1.125rem',
            },
            fontFamily: {
                sans: ['"Plus Jakarta Sans"', 'Inter', '"Noto Sans Ethiopic"', 'Nyala', 'system-ui', 'sans-serif'],
                display: ['"Outfit"', 'sans-serif'],
                heading: ['"Outfit"', '"Plus Jakarta Sans"', '"Noto Sans Ethiopic"', 'Nyala', 'sans-serif'],
            },
            colors: {
                brand: {
                    50: '#F5F3FF',
                    100: '#EDE9FE',
                    200: '#DDD6FE',
                    300: '#C084FC',
                    400: '#A78BFA',
                    500: '#8B5CF6',
                    600: '#7C3AED',
                    700: '#6D28D9',
                    800: '#5B21B6',
                    900: '#4C1D95',
                    950: '#2E1065',
                },
                surface: {
                    light: '#FFFFFF',
                    subtle: '#F8FAFC',
                    dark: '#1E293B',
                    darker: '#0F172A',
                },
                slate: {
                    750: '#253248',
                    850: '#141c2e',
                }
            },
            boxShadow: {
                'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.06)',
                'glass-lg': '0 12px 40px 0 rgba(0, 0, 0, 0.10)',
                'soft-sm': '0 2px 8px -1px rgba(0, 0, 0, 0.05), 0 1px 4px -1px rgba(0, 0, 0, 0.03)',
                'soft-md': '0 6px 20px -2px rgba(0, 0, 0, 0.06), 0 3px 8px -2px rgba(0, 0, 0, 0.04)',
                'soft-xl': '0 20px 45px -8px rgba(0, 0, 0, 0.08), 0 8px 16px -4px rgba(0, 0, 0, 0.04)',
                'glow-violet': '0 0 25px -3px rgba(124, 58, 237, 0.35)',
                'glow-indigo': '0 0 25px -3px rgba(124, 58, 237, 0.35)',
                'glow-emerald': '0 0 25px -3px rgba(16, 185, 129, 0.35)',
                'glow-purple': '0 0 25px -3px rgba(192, 132, 252, 0.35)',
            },
            animation: {
                'fade-in': 'fadeIn 0.35s ease-out forwards',
                'slide-up': 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards',
                'pulse-glow': 'pulseGlow 2.5s infinite',
            },
            keyframes: {
                fadeIn: {
                    '0%': { opacity: '0' },
                    '100%': { opacity: '1' },
                },
                slideUp: {
                    '0%': { opacity: '0', transform: 'translateY(10px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                pulseGlow: {
                    '0%, 100%': { opacity: '1' },
                    '50%': { opacity: '0.65' },
                },
            },
        },
    },
    safelist: [
        {
            pattern: /bg-(blue|emerald|amber|indigo|orange|pink|cyan|green|red|purple|teal|rose|violet|lime|sky|fuchsia|slate)-(50|500|900\/20)/,
        },
        {
            pattern: /text-(blue|emerald|amber|indigo|orange|pink|cyan|green|red|purple|teal|rose|violet|lime|sky|fuchsia|slate)-(400|500|600)/,
        },
        {
            pattern: /shadow-(blue|emerald|amber|indigo|orange|pink|cyan|green|red|purple|teal|rose|violet|lime|sky|fuchsia|slate)-500\/30/,
        },
    ],
    plugins: [
        require('@tailwindcss/forms'),
        require('@tailwindcss/typography'),
    ],
}


