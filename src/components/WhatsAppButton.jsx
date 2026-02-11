import { LifeBuoy } from 'lucide-react'
import { motion } from 'framer-motion'

export function WhatsAppButton({ isChatOpen }) {
    const phoneNumber = "584242106078"
    const message = "Hola Floristería Paraíso, necesito ayuda personalizada con un pedido."
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`

    return (
        <motion.a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            initial={{ scale: 0, opacity: 0 }}
            animate={{
                scale: isChatOpen ? 0.8 : 1,
                opacity: isChatOpen ? 0 : 1,
                pointerEvents: isChatOpen ? 'none' : 'auto'
            }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            className="fixed bottom-6 left-6 z-40 bg-green-500 hover:bg-green-600 text-white p-4 rounded-full shadow-2xl transition-all duration-300 flex items-center justify-center group"
            title="Ayuda Personalizada en WhatsApp"
        >
            <LifeBuoy className="w-8 h-8" />
            <span className="absolute left-full ml-3 top-1/2 -translate-y-1/2 bg-white text-gray-800 px-3 py-1 rounded-lg shadow-lg text-sm font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none hidden md:block">
                ¿Necesitas ayuda?
            </span>
        </motion.a>
    )
}
