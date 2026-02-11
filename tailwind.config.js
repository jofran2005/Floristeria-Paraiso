/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: {
                    DEFAULT: '#1a2f23', // Deep Forest Green
                    light: '#2c4a3b',
                    dark: '#0d1a12'
                },
                secondary: {
                    DEFAULT: '#D4AF37', // Gold
                    light: '#E5C158',
                    dark: '#B59525'
                },
                cream: {
                    DEFAULT: '#fdfaf6', // Soft Cream
                    dark: '#f0ece6'
                },
                accent: {
                    DEFAULT: '#E91E63', // Keep Rose Red for now or adjust if needed
                    light: '#F06292',
                    dark: '#C2185B'
                },
                neutral: {
                    50: '#F9FAFB',
                    100: '#F3F4F6',
                    200: '#E5E7EB',
                    800: '#1F2937',
                    900: '#111827'
                }
            },
            fontFamily: {
                serif: ['Playfair Display', 'serif'],
                sans: ['Lato', 'sans-serif'] // Updated to Lato
            }
        },
    },
    plugins: [],
}
