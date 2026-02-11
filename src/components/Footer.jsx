import { Instagram } from 'lucide-react'

export function Footer() {
    return (
        <footer id="contact" className="bg-primary text-white py-20">
            <div className="max-w-6xl mx-auto px-4 flex flex-col items-center text-center">

                {/* Logo */}
                <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center mb-6 p-2 backdrop-blur-sm">
                    <img
                        src="/logo.png"
                        alt="Floristería Paraíso"
                        className="w-full h-full object-contain opacity-90"
                        onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.parentNode.innerHTML = '<span class="text-2xl">🌸</span>';
                        }}
                    />
                </div>

                <h3 className="text-2xl font-serif text-secondary mb-2">Floristería Paraíso J.F.</h3>
                <p className="text-gray-400 text-sm mb-8">Creando momentos inolvidables.</p>

                <div className="flex flex-col md:flex-row items-center gap-6 md:gap-12 text-sm text-gray-300">
                    <a
                        href="https://instagram.com/floristeriaparaisojf"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 hover:text-white transition-colors"
                    >
                        <Instagram className="w-5 h-5" />
                        @floristeriaparaisojf
                    </a>

                    <div className="flex flex-col md:flex-row gap-2 md:gap-6 text-center">
                        <span>📲 +58 424-2106078</span>
                        <span>📲 +58 412-6138860</span>
                    </div>
                </div>

                <div className="mt-12 pt-8 border-t border-white/10 w-full text-center text-xs text-gray-500">
                    &copy; {new Date().getFullYear()} Floristería Paraíso J.F. Todos los derechos reservados.
                </div>
            </div>
        </footer>
    )
}
