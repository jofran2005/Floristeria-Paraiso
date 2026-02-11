import { ShoppingBag } from 'lucide-react'
import { motion } from 'framer-motion'
import { useState } from 'react'
import { supabase, SUPABASE_PROJECT_URL } from '../lib/supabaseClient'

export function ProductCard({ product, onBuy, index = 0 }) {
    const [imageError, setImageError] = useState(false)

    // Construct URL: Base + imagen_url
    // Base: imported from config
    const imageUrl = imageError || !product.imagen_url
        ? "https://images.unsplash.com/photo-1596073419667-9d77d59f033f?q=80&w=2535&auto=format&fit=crop" // Generic fallback
        : `${SUPABASE_PROJECT_URL}/storage/v1/object/public/fotos-arreglos/${product.imagen_url}`

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ y: -8 }}
            className="group bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-500 border border-neutral-100"
        >
            <div className="relative aspect-[4/5] overflow-hidden bg-[#fdfaf6]">
                <img
                    src={imageUrl}
                    alt={product.nombre}
                    loading="lazy"
                    onError={() => setImageError(true)}
                    className="w-full h-full object-contain transition-transform duration-700 group-hover:scale-110"
                />

                {/* Overlay on hover */}
                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center p-4">
                    <button
                        onClick={() => onBuy(product)}
                        className="bg-white/95 text-primary px-8 py-3 rounded-full font-medium hover:bg-white hover:text-primary-dark transition-all transform translate-y-4 group-hover:translate-y-0 duration-500 shadow-xl flex items-center gap-2 backdrop-blur-sm"
                    >
                        <ShoppingBag className="w-5 h-5" />
                        Ver Detalles
                    </button>
                </div>
            </div>

            <div className="p-8 text-center bg-white relative z-10">
                <h3 className="text-xl font-serif text-primary-dark mb-3 tracking-wide">{product.nombre}</h3>
                <div className="flex justify-center items-center mb-4">
                    <span className="text-2xl font-light text-primary tracking-tight">${product.precio}</span>
                </div>
                <p className="text-neutral-500 text-sm leading-relaxed px-2 font-light">
                    {product.descripcion || "Un hermoso detalle para esa persona especial."}
                </p>
            </div>
        </motion.div>
    )
}
