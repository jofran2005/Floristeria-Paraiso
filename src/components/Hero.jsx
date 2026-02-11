import { motion } from 'framer-motion'
import { MessageCircle } from 'lucide-react'

export function Hero({ onChatOpen }) {
    return (
        <section className="relative h-[90vh] flex items-center justify-center overflow-hidden bg-primary/90">
            {/* Background Image with Color Wall Effect */}
            <div className="absolute inset-0 z-0">
                {/* Image with reduced opacity to blend with the 'wall' behind or create shadow effect */}
                <img
                    src="/HeroArreglo.png"
                    alt="Floristería background"
                    className="w-full h-full object-cover opacity-60 mix-blend-overlay"
                />
                {/* The "Color Wall" Overlay in front */}
                <div className="absolute inset-0 bg-[#0B1215]/60 z-10" />
            </div>

            <div className="relative z-20 text-center px-4 max-w-4xl mx-auto text-white mt-16">
                <motion.span
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="inline-block py-1 px-3 border border-white/30 rounded-full text-sm font-light tracking-[0.2em] mb-6 backdrop-blur-sm bg-white/10 uppercase"
                >
                    Floristería Paraíso J.F.
                </motion.span>

                <motion.h1
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2, duration: 0.8 }}
                    className="text-5xl md:text-7xl lg:text-8xl font-serif mb-6 leading-tight drop-shadow-lg"
                >
                    Expresa lo que sientes <br /> con <span className="text-secondary italic">elegancia</span>
                </motion.h1>

                <motion.p
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4, duration: 0.8 }}
                    className="text-lg md:text-xl text-white/90 mb-10 font-sans font-light max-w-2xl mx-auto tracking-wide"
                >
                    Arreglos florales exclusivos diseñados para convertir momentos especiales en recuerdos inolvidables.
                </motion.p>

                <motion.button
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.6 }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={onChatOpen}
                    className="bg-primary/90 hover:bg-primary text-white border border-white/10 px-8 py-4 rounded-full text-lg font-medium transition-all shadow-lg shadow-black/20 flex items-center gap-3 mx-auto backdrop-blur-sm"
                >
                    <MessageCircle className="w-5 h-5" />
                    Solicitar Pedido
                </motion.button>
            </div>
        </section>
    )
}
