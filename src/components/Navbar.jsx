import { useState, useEffect } from 'react'
import { Menu, ShoppingBag, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

export function Navbar({ onOpenCart }) {
    const [scrolled, setScrolled] = useState(false)
    const [isMenuOpen, setIsMenuOpen] = useState(false)

    useEffect(() => {
        const handleScroll = () => {
            const isScrolled = window.scrollY > 50
            if (isScrolled !== scrolled) {
                setScrolled(isScrolled)
            }
        }

        window.addEventListener('scroll', handleScroll)
        return () => window.removeEventListener('scroll', handleScroll)
    }, [scrolled])

    return (
        <nav
            className={`fixed top-0 w-full z-50 transition-all duration-500 ease-in-out ${scrolled
                    ? 'bg-primary/95 backdrop-blur-md shadow-lg py-4'
                    : 'bg-transparent py-8'
                }`}
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between">
                    {/* Logo */}
                    <div className="flex-shrink-0">
                        <span className={`font-serif text-2xl font-bold tracking-wider transition-colors duration-300 ${scrolled ? 'text-white' : 'text-white'}`}>
                            FLORISTERÍA PARAÍSO J.F.
                        </span>
                    </div>

                    {/* Desktop Menu */}
                    <div className="hidden md:block">
                        <div className="ml-10 flex items-baseline space-x-12">
                            <a href="#" className={`text-sm font-light tracking-widest hover:text-secondary transition-colors ${scrolled ? 'text-white/90' : 'text-white/90'}`}>INICIO</a>
                            <a href="#featured" className={`text-sm font-light tracking-widest hover:text-secondary transition-colors ${scrolled ? 'text-white/90' : 'text-white/90'}`}>COLECCIÓN</a>
                            <a href="#contact" className={`text-sm font-light tracking-widest hover:text-secondary transition-colors ${scrolled ? 'text-white/90' : 'text-white/90'}`}>CONTACTO</a>
                        </div>
                    </div>

                    {/* Right Icons */}
                    <div className="hidden md:flex items-center gap-4">
                        <button
                            onClick={onOpenCart}
                            className={`p-2 rounded-full transition-all hover:bg-white/10 hover:scale-110 active:scale-95 ${scrolled ? 'text-secondary' : 'text-white'}`}
                        >
                            <ShoppingBag className="w-6 h-6" />
                        </button>
                    </div>

                    {/* Mobile menu button */}
                    <div className="md:hidden">
                        <button
                            onClick={() => setIsMenuOpen(!isMenuOpen)}
                            className={`p-2 rounded-md transition-colors ${scrolled ? 'text-white' : 'text-white'}`}
                        >
                            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile Menu */}
            <AnimatePresence>
                {isMenuOpen && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="md:hidden bg-primary/95 backdrop-blur-xl border-t border-white/10 overflow-hidden"
                    >
                        <div className="px-4 pt-4 pb-6 space-y-2">
                            <a href="#" className="text-white/90 hover:text-secondary block px-3 py-3 rounded-md text-base font-light tracking-wider" onClick={() => setIsMenuOpen(false)}>INICIO</a>
                            <a href="#featured" className="text-white/90 hover:text-secondary block px-3 py-3 rounded-md text-base font-light tracking-wider" onClick={() => setIsMenuOpen(false)}>COLECCIÓN</a>
                            <a href="#contact" className="text-white/90 hover:text-secondary block px-3 py-3 rounded-md text-base font-light tracking-wider" onClick={() => setIsMenuOpen(false)}>CONTACTO</a>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </nav>
    )
}
