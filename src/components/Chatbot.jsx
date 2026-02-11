import { useState, useEffect } from 'react'
import { useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Send, ShoppingBag, MessageCircle, ShoppingCart, Plus, Minus, Trash2, Store, Truck, MapPin, Map } from 'lucide-react'
import confetti from 'canvas-confetti'
import { supabase, SUPABASE_PROJECT_URL } from '../lib/supabaseClient'
import { LocationPicker } from './LocationPicker'

const STORAGE_URL = `${SUPABASE_PROJECT_URL}/storage/v1/object/public/fotos-arreglos/`

export function Chatbot({ isOpen, onClose, onOpen, categories, initialProduct }) {
    const [messages, setMessages] = useState([
        { id: 1, text: "¡Hola! 🌸 Soy tu Florista IA. ¡Qué lindo tenerte por aquí! ¿Para qué presupuesto estás buscando un detalle hoy?", sender: 'bot' }
    ])
    const [flowers, setFlowers] = useState([])
    const [isLoading, setIsLoading] = useState(false)
    const [selectedCategory, setSelectedCategory] = useState(null)
    const [cart, setCart] = useState([])
    const [isUploading, setIsUploading] = useState(false)
    const [receiptUrl, setReceiptUrl] = useState(null)
    const [orderId, setOrderId] = useState(null)
    const [isCartOpen, setIsCartOpen] = useState(false)
    const [isMapOpen, setIsMapOpen] = useState(false)

    const [vesRate, setVesRate] = useState(372) // Fallback default
    const processedProductRef = useRef(null) // Track if initial product was processed
    const [orderStep, setOrderStep] = useState('shopping') // 'shopping', 'date', 'method', 'address', 'dedication', 'summary'
    const [deliveryInfo, setDeliveryInfo] = useState({ date: '', method: '', address: '', dedication: '' })

    useEffect(() => {
        if (isOpen && initialProduct && initialProduct.id !== processedProductRef.current) {
            handleAddToCart(initialProduct)
            processedProductRef.current = initialProduct.id
        }
    }, [isOpen, initialProduct])

    useEffect(() => {
        const fetchRate = async () => {
            const { data } = await supabase
                .from('settings')
                .select('tasa_bcv')
                .eq('id', 1)
                .single()

            if (data) setVesRate(data.tasa_bcv)
        }
        fetchRate()
    }, [])

    // Map category IDs or indices to Spanish labels
    const getCategoryLabel = (index) => {
        // Use the name from the categories prop if available
        if (categories && categories[index]) {
            return categories[index].nombre
        }
        // Fallback
        const labels = ['Ramilletes 💐', 'Arreglos Estándar 🌸', 'Regalos Especiales ✨']
        return labels[index] || 'Colección de Lujo 💎'
    }

    const handleCategoryClick = async (category, index) => {
        const label = getCategoryLabel(index)
        // Add user selection to chat
        const userMsg = { id: Date.now(), text: `Busco ${label}`, sender: 'user' }
        setMessages(prev => [...prev, userMsg])

        setIsLoading(true)
        setSelectedCategory(category.id)
        // Reset previous flower selection visually if any, though we use cart now

        try {
            const { data, error } = await supabase
                .from('arreglos')
                .select('*')
                .eq('categoria_id', String(category.codigo_cat))

            if (error) throw error

            console.log(`[Chatbot] Fetched ${data?.length || 0} products for category ${category.codigo_cat}. Connection active.`)

            setFlowers(data)

            const botResponse = {
                id: Date.now() + 1,
                text: `¡Excelente elección! Aquí tienes nuestros hermosos arreglos en la categoría de ${label}:`,
                sender: 'bot'
            }
            setMessages(prev => [...prev, botResponse])

        } catch (error) {
            console.error('Error fetching flowers:', error)
            const errorMsg = { id: Date.now() + 1, text: "Lo siento, tuve un pequeño problema revisando el jardín. ¿Podrías intentar de nuevo?", sender: 'bot' }
            setMessages(prev => [...prev, errorMsg])
        } finally {
            setIsLoading(false)
        }
    }

    const handleAddToCart = (flower) => {
        setCart(prev => {
            const existing = prev.find(item => item.id === flower.id)
            if (existing) {
                return prev.map(item =>
                    item.id === flower.id ? { ...item, quantity: (item.quantity || 1) + 1 } : item
                )
            }
            return [...prev, { ...flower, quantity: 1 }]
        })

        // Clean up UI: Remove product grid
        setFlowers([])

        // 1. User Message
        const userMsg = { id: Date.now(), text: `Quiero agregar ${flower.nombre} al pedido`, sender: 'user' }
        setMessages(prev => [...prev, userMsg])

        // 2. Bot Response & Upsell
        setTimeout(() => {
            const botMsg = {
                id: Date.now() + 1,
                text: `¡He anotado tu ${flower.nombre}! Va a quedar hermoso. 🌸 ¿Te gustaría agregar algo más para complementar tu regalo o ya estamos listos con este pedido? ✨`,
                sender: 'bot',
                type: 'upsell_options'
            }
            setMessages(prev => [...prev, botMsg])
        }, 500)
    }

    const updateQuantity = (id, delta) => {
        setCart(prev => prev.map(item => {
            if (item.id === id) {
                const newQuantity = (item.quantity || 1) + delta
                return newQuantity > 0 ? { ...item, quantity: newQuantity } : item
            }
            return item
        }))
    }

    const removeFromCart = (id) => {
        setCart(prev => prev.filter(item => item.id !== id))
    }

    const handleContinueShopping = () => {
        const userMsg = { id: Date.now(), text: "Quiero ver más opciones", sender: 'user' }
        setMessages(prev => [...prev, userMsg])

        setTimeout(() => {
            setMessages(prev => [...prev, {
                id: Date.now() + 1,
                text: "¡Perfecto! Aquí tienes las categorías nuevamente para que elijas otro detalle especial.",
                sender: 'bot'
            }])
            setSelectedCategory(null) // Show categories again
            setFlowers([]) // Clear current flower list to show categories
        }, 500)
    }

    const handleFinishOrder = () => {
        setOrderStep('date')
        const userMsg = { id: Date.now(), text: "Listo, finalizar pedido", sender: 'user' }
        setMessages(prev => [...prev, userMsg])

        setTimeout(() => {
            setMessages(prev => [...prev, {
                id: Date.now() + 1,
                text: "¡Perfecto! Para coordinar la entrega, por favor selecciona la fecha:",
                sender: 'bot',
                type: 'date_picker'
            }])
        }, 500)
    }

    const handleDateSelect = (date) => {
        const newInfo = { ...deliveryInfo, date }
        setDeliveryInfo(newInfo)
        setOrderStep('method')

        // User feedback message
        setMessages(prev => [...prev, { id: Date.now(), text: `Fecha seleccionada: ${date}`, sender: 'user' }])

        setTimeout(() => {
            setMessages(prev => [...prev, {
                id: Date.now() + 1,
                text: "¿Cómo deseas recibir tu pedido?",
                sender: 'bot',
                type: 'delivery_method'
            }])
        }, 500)
    }

    const handleMethodSelect = (method) => {
        const newInfo = { ...deliveryInfo, method }
        setDeliveryInfo(newInfo)

        // User feedback message
        setMessages(prev => [...prev, { id: Date.now(), text: `Prefiero ${method}`, sender: 'user' }])

        if (method === 'Delivery a Domicilio') {
            setOrderStep('address')
            setTimeout(() => {
                setMessages(prev => [...prev, {
                    id: Date.now() + 1,
                    text: "Para llegar sin problemas, necesito tu ubicación exacta. 📍",
                    sender: 'bot',
                    type: 'location_request'
                }])
            }, 500)
        } else {
            const finalInfo = { ...newInfo, address: 'Tienda Física' }
            setDeliveryInfo(finalInfo)
            showOrderSummary(finalInfo)
        }
    }

    const handleLocationShare = () => {
        if (!navigator.geolocation) {
            alert("Tu navegador no soporta geolocalización.")
            return
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords
                const mapLink = `https://www.google.com/maps?q=${latitude},${longitude}`

                const newInfo = { ...deliveryInfo, address: mapLink }
                setDeliveryInfo(newInfo)

                setMessages(prev => [...prev, { id: Date.now(), text: "📍 Ubicación compartida", sender: 'user' }])
                showOrderSummary(newInfo)
            },
            (error) => {
                console.error("Error getting location:", error)

                // Show manual option button
                const manualOptionMsg = {
                    id: Date.now(),
                    text: "No pudimos obtener tu ubicación automáticamente debido a los permisos. No te preocupes, puedes usar nuestro mapa interactivo.",
                    sender: 'bot',
                    type: 'manual_location_fallback'
                }

                setMessages(prev => [...prev, manualOptionMsg])
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        )
    }

    const handleManualLocation = () => {
        setIsMapOpen(true)
    }

    const handleMapConfirm = ({ address, mapLink }) => {
        const newInfo = { ...deliveryInfo, address: `${address} (${mapLink})` }
        setDeliveryInfo(newInfo)

        // Confirmation Message
        setMessages(prev => [...prev, {
            id: Date.now(),
            text: `📍 Ubicación manual: ${address}`,
            sender: 'user'
        }])

        setTimeout(() => {
            setMessages(prev => [...prev, {
                id: Date.now() + 1,
                text: `¡Perfecto! Hemos registrado el punto exacto para la entrega: ${address}`,
                sender: 'bot'
            }])
            showOrderSummary(newInfo)
        }, 500)
    }

    const showOrderSummary = (info) => {
        setOrderStep('summary')
        const totalUSD = cart.reduce((sum, item) => sum + (item.precio * (item.quantity || 1)), 0)
        const totalVES = (totalUSD * vesRate).toLocaleString('es-VE')

        setTimeout(() => {
            const summaryMsg = {
                id: Date.now() + 1,
                text: `¡Excelente! Aquí tienes el resumen de tu pedido:
                
${cart.map(item => `• ${item.nombre} (x${item.quantity || 1}): $${item.precio * (item.quantity || 1)}`).join('\n')}

🚚 Entrega: ${info.method}
📅 Fecha: ${info.date}
${info.address ? `📍 Ubicación: ${info.address.startsWith('http') ? 'Ver en Mapa' : info.address}` : ''}
${info.dedication ? `✍️ Dedicatoria: "${info.dedication}"` : ''}

💰 Total: $${totalUSD} / ${totalVES} Bs.`,
                sender: 'bot'
            }
            setMessages(prev => [...prev, summaryMsg])

            // Show Payment Details
            setTimeout(() => {
                const paymentMsg = {
                    id: Date.now() + 2,
                    type: 'payment_card',
                    sender: 'bot'
                }
                setMessages(prev => [...prev, paymentMsg])
            }, 800)
        }, 500)
    }

    const handleChatInput = async (e) => {
        if (e.key !== 'Enter') return
        const value = e.target.value.trim()
        if (!value) return

        e.target.value = ''
        setMessages(prev => [...prev, { id: Date.now(), text: value, sender: 'user' }])

        // Logistics Flow (Manual text override if widgets are bypassed or for simple address entry)
        if (orderStep === 'address') {
            const newInfo = { ...deliveryInfo, address: value }
            setDeliveryInfo(newInfo)
            askDedication()
            return
        }

        if (orderStep === 'dedication') {
            const content = value.slice(0, 200)
            const newInfo = { ...deliveryInfo, dedication: content }
            setDeliveryInfo(newInfo)
            showOrderSummary(newInfo)
            return
        }

        // Default Search Logic
        if (orderStep === 'shopping') {
            setIsLoading(true)
            try {
                const { data, error } = await supabase
                    .from('arreglos')
                    .select('*')
                    .or(`codigo_ref.eq.${value},nombre.ilike.%${value}%`)
                    .limit(5)

                if (error) throw error

                if (data && data.length > 0) {
                    setFlowers(data)
                    setSelectedCategory('search_results')
                    setMessages(prev => [...prev, {
                        id: Date.now() + 1,
                        text: `¡Encontré estas opciones para ti! 🌸`,
                        sender: 'bot'
                    }])
                } else {
                    setMessages(prev => [...prev, {
                        id: Date.now() + 1,
                        text: `No encontré ningún arreglo con ese código o nombre. ¿Te gustaría ver nuestras categorías?`,
                        sender: 'bot'
                    }])
                    setSelectedCategory(null)
                }
            } catch (err) {
                console.error(err)
                setMessages(prev => [...prev, { id: Date.now(), text: "Tuve un problema buscando. Intenta de nuevo.", sender: 'bot' }])
            } finally {
                setIsLoading(false)
            }
        }
    }

    const handleFileUpload = async (event) => {
        const file = event.target.files[0]
        // Reset input to allow re-selecting the same file if needed
        event.target.value = ''

        if (!file) return

        setIsUploading(true)
        // Clear previous error messages if any
        setMessages(prev => prev.filter(msg => !msg.text?.includes('Hubo un error')))

        try {
            // Polyfill for random ID (works on non-HTTPS/HTTP local IP)
            const uniqueId = Math.random().toString(36).substring(2, 10)
            const now = new Date()
            const time = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`
            const fileName = `${uniqueId}-${time}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}` // Sanitize filename too
            const filePath = `${fileName}`

            const { data, error } = await supabase.storage
                .from('comprobantes-pago')
                .upload(filePath, file)

            if (error) throw error

            // Get Public URL
            const { data: { publicUrl } } = supabase.storage
                .from('comprobantes-pago')
                .getPublicUrl(filePath)

            // Save Order to Database
            const totalUSD = cart.reduce((sum, item) => sum + (item.precio * (item.quantity || 1)), 0)
            const { data: orderData, error: dbError } = await supabase
                .from('pedidos')
                .insert([{
                    created_at: new Date().toISOString(),
                    items: [...cart, { type: 'delivery_info', ...deliveryInfo }],
                    total_usd: totalUSD,
                    total_ves: totalUSD * vesRate,
                    comprobante_url: publicUrl,
                    estado: 'Pendiente'
                }])
                .select()

            if (dbError) {
                console.error('Error saving order:', dbError)
                // Log payload to help debugging
                console.log('Attempted payload:', {
                    items: cart,
                    total_usd: totalUSD,
                    total_ves: totalUSD * vesRate,
                    comprobante_url: publicUrl,
                    estado: 'Pendiente'
                })
                throw new Error(`Error BD: ${dbError.message || dbError.details || 'Revisa las columnas en Supabase'}`)
            }

            const generatedId = orderData[0].id_pedido
            setReceiptUrl(publicUrl)
            setOrderId(generatedId)

            // Trigger Confetti
            confetti({
                particleCount: 100,
                spread: 70,
                origin: { y: 0.6 }
            })

            // Bot conformation
            const successMsg = {
                id: Date.now(),
                text: "¡Gracias! Hemos recibido tu comprobante. Procesando tu pedido...",
                sender: 'bot'
            }
            setMessages(prev => [...prev, successMsg])

            // Show WhatsApp Button
            setTimeout(() => {
                const whatsappMsg = {
                    id: Date.now() + 1,
                    type: 'whatsapp_button',
                    sender: 'bot'
                }
                setMessages(prev => [...prev, whatsappMsg])
            }, 1000)

        } catch (error) {
            console.error('Error uploading/saving:', error)
            const errorMsg = {
                id: Date.now(),
                text: "Error al procesar la imagen. Por favor, intenta de nuevo.",
                sender: 'bot'
            }
            setMessages(prev => [...prev, errorMsg])
        } finally {
            setIsUploading(false)
        }
    }

    const getWhatsAppLink = () => {
        if (cart.length === 0 || !receiptUrl || !orderId) return '#'

        const totalUSD = cart.reduce((sum, item) => sum + (item.precio * (item.quantity || 1)), 0)
        const totalVES = (totalUSD * vesRate).toLocaleString('es-VE')

        const cartItems = cart.map(item => `• ${item.nombre} (x${item.quantity || 1}) - $${item.precio * (item.quantity || 1)}`).join('\n')

        const message = `🌸 NUEVO PEDIDO - Floristería Paraíso J.F.

Productos:
${cartItems}

🚚 ${deliveryInfo.method}
📅 ${deliveryInfo.date}
${deliveryInfo.address ? `📍 ${deliveryInfo.address}` : ''}
${deliveryInfo.dedication ? `✍️ "${deliveryInfo.dedication}"` : ''}

💰 Monto Total: $${totalUSD} / ${totalVES} Bs.
ID Pedido: ${orderId}
Comprobante: ${receiptUrl}

¡Muchas gracias por preferirnos! En breves momentos nos comunicaremos contigo para confirmar tu pedido.`

        return `https://wa.me/+584242106078?text=${encodeURIComponent(message)}`
    }

    return (
        <>
            {/* Floating Bubble Trigger */}
            {!isOpen && (
                <motion.button
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={onOpen}
                    className="fixed bottom-6 right-6 z-50 bg-primary text-white p-4 rounded-full shadow-2xl hover:bg-primary-light transition-colors group"
                >
                    <MessageCircle className="w-8 h-8" />
                    <span className="absolute -top-1 -right-1 flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-secondary"></span>
                    </span>
                    <span className="absolute right-full mr-3 top-1/2 -translate-y-1/2 bg-white text-gray-800 px-3 py-1 rounded-lg shadow-lg text-sm font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                        ¡Habla con nosotros! 🌸
                    </span>
                </motion.button>
            )}

            {/* Location Picker Modal */}
            <LocationPicker
                isOpen={isMapOpen}
                onClose={() => setIsMapOpen(false)}
                onConfirm={handleMapConfirm}
            />

            {/* Chatbot Panel */}
            <AnimatePresence>
                {isOpen && (
                    <>
                        {/* Backdrop */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 0.5 }}
                            exit={{ opacity: 0 }}
                            onClick={onClose}
                            className="fixed inset-0 bg-black z-40 backdrop-blur-sm"
                        />

                        {/* Slider Panel - iOS Full Height Fix */}
                        <motion.div
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            transition={{ type: "spring", damping: 25, stiffness: 200 }}
                            className="fixed inset-y-0 right-0 w-full md:w-[450px] bg-white shadow-2xl z-[60] flex flex-col h-[100dvh]"
                        >
                            {/* Header */}
                            <div className="p-4 border-b flex justify-between items-center bg-rose-50/50">
                                <div>
                                    <h2 className="text-xl font-serif text-gray-800">Florista Virtual</h2>
                                    <p className="text-xs text-gray-500">En línea • Tasa: {vesRate} Bs/USD</p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => setIsCartOpen(true)}
                                        className="relative p-2 hover:bg-rose-100 rounded-full transition-colors"
                                    >
                                        <ShoppingCart className="w-6 h-6 text-gray-600" />
                                        {cart.length > 0 && (
                                            <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center shadow-sm">
                                                {cart.reduce((acc, item) => acc + (item.quantity || 1), 0)}
                                            </span>
                                        )}
                                    </button>
                                    <button onClick={onClose} className="p-2 hover:bg-rose-100 rounded-full transition-colors">
                                        <X className="w-6 h-6 text-gray-600" />
                                    </button>
                                </div>
                            </div>

                            {/* Chat Area */}
                            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/30 options-scroll">
                                {messages.map((msg) => (
                                    <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                        {msg.type === 'payment_card' ? (
                                            <div className="bg-white p-4 rounded-xl border border-rose-100 shadow-md w-full max-w-[90%] space-y-3">
                                                <h3 className="font-serif text-lg text-gray-800 border-b pb-2">Datos de Pago</h3>
                                                <div className="text-sm text-gray-600 space-y-1">
                                                    <p><span className="font-semibold">Banco:</span> Banesco</p>
                                                    <p><span className="font-semibold">Pago Móvil:</span></p>
                                                    <p>V17.123.172 - 0412-6138860</p>
                                                </div>

                                                <div className="pt-2">
                                                    <label className="block w-full cursor-pointer bg-rose-50 hover:bg-rose-100 text-rose-700 text-center py-2 rounded-lg transition-colors border border-rose-200 text-sm font-medium">
                                                        {isUploading ? 'Subiendo...' : 'Adjuntar Comprobante'}
                                                        <input
                                                            type="file"
                                                            accept="image/*"
                                                            className="hidden"
                                                            onChange={handleFileUpload}
                                                            disabled={isUploading}
                                                        />
                                                    </label>
                                                </div>
                                            </div>
                                        ) : msg.type === 'whatsapp_button' ? (
                                            <a
                                                href={getWhatsAppLink()}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-full text-base font-medium shadow-md transition-all flex items-center gap-2"
                                            >
                                                Confirmar por WhatsApp
                                                <MessageCircle className="w-5 h-5" />
                                            </a>
                                        ) : (
                                            <div className={`max-w-[80%] p-3 rounded-2xl ${msg.sender === 'user'
                                                ? 'bg-primary text-white rounded-tr-none'
                                                : 'bg-white border border-gray-100 shadow-sm text-gray-700 rounded-tl-none'
                                                }`}>
                                                {msg.text}
                                            </div>
                                        )}

                                        {/* Widgets */}
                                        {msg.type === 'date_picker' && (
                                            <div className="mt-2 ml-2">
                                                <input
                                                    type="date"
                                                    min={new Date().toISOString().split('T')[0]}
                                                    onChange={(e) => handleDateSelect(e.target.value)}
                                                    className="p-3 border border-rose-200 rounded-xl text-gray-700 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-rose-400"
                                                />
                                            </div>
                                        )}
                                        {msg.type === 'delivery_method' && (
                                            <div className="flex gap-3 mt-2 ml-2">
                                                <button
                                                    onClick={() => handleMethodSelect('Retiro en Tienda')}
                                                    className="flex flex-col items-center gap-2 p-4 bg-white border border-rose-100 rounded-xl shadow-sm hover:bg-rose-50 transition-all w-32"
                                                >
                                                    <Store className="w-8 h-8 text-rose-500" />
                                                    <span className="text-xs font-medium text-gray-700">Retiro en Tienda</span>
                                                </button>
                                                <button
                                                    onClick={() => handleMethodSelect('Delivery a Domicilio')}
                                                    className="flex flex-col items-center gap-2 p-4 bg-white border border-rose-100 rounded-xl shadow-sm hover:bg-rose-50 transition-all w-32"
                                                >
                                                    <Truck className="w-8 h-8 text-rose-500" />
                                                    <span className="text-xs font-medium text-gray-700">Delivery</span>
                                                </button>
                                            </div>
                                        )}
                                        {msg.type === 'location_request' && (
                                            <div className="mt-2 ml-2 space-y-2">
                                                <button
                                                    onClick={handleLocationShare}
                                                    className="flex items-center gap-2 px-4 py-3 bg-blue-100 text-blue-700 rounded-xl hover:bg-blue-200 transition-colors w-full font-medium text-sm"
                                                >
                                                    <MapPin className="w-5 h-5" />
                                                    Compartir Ubicación Actual
                                                </button>
                                                <p className="text-xs text-gray-400 text-center">o escribe la dirección abajo 👇</p>
                                            </div>
                                        )}
                                        {/* Upsell Options */}
                                        {msg.type === 'upsell_options' && (
                                            <div className="flex gap-2 mt-2 ml-2">
                                                <button
                                                    onClick={handleContinueShopping}
                                                    className="bg-white border border-rose-300 text-rose-600 px-4 py-2 rounded-full text-sm font-medium hover:bg-rose-50 transition-colors"
                                                >
                                                    Algo más ✨
                                                </button>
                                                <button
                                                    onClick={handleFinishOrder}
                                                    className="bg-rose-500 text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-rose-600 transition-colors shadow-sm"
                                                >
                                                    Listo, finalizar ✅
                                                </button>
                                            </div>
                                        )}
                                        {msg.type === 'manual_location_fallback' && (
                                            <div className="mt-2 ml-2">
                                                <button
                                                    onClick={handleManualLocation}
                                                    className="flex items-center gap-2 px-4 py-3 bg-secondary text-white rounded-xl hover:bg-secondary-dark transition-colors w-full font-medium text-sm shadow-md"
                                                >
                                                    <Map className="w-5 h-5" />
                                                    Marcar ubicación manualmente
                                                </button>
                                                <p className="text-xs text-center mt-1 text-gray-400">O escribe la dirección abajo</p>
                                            </div>
                                        )}
                                    </div>
                                ))}

                                {/* Loading Indicator */}
                                {isLoading && (
                                    <div className="flex justify-center p-4">
                                        <div className="animate-pulse flex space-x-2">
                                            <div className="w-2 h-2 bg-rose-400 rounded-full"></div>
                                            <div className="w-2 h-2 bg-rose-400 rounded-full"></div>
                                            <div className="w-2 h-2 bg-rose-400 rounded-full"></div>
                                        </div>
                                    </div>
                                )}

                                {/* Category Options */}
                                {!selectedCategory && !initialProduct && (
                                    <div className="flex flex-wrap gap-2 mt-4">
                                        {categories.map((cat, index) => (
                                            <button
                                                key={cat.id}
                                                onClick={() => handleCategoryClick(cat, index)}
                                                className="bg-white border border-rose-200 text-rose-700 px-4 py-2 rounded-full text-sm hover:bg-rose-50 hover:scale-105 transition-all shadow-sm"
                                            >
                                                {getCategoryLabel(index)}
                                            </button>
                                        ))}
                                    </div>
                                )}

                                {/* Flower Grid (if category selected) */}
                                {selectedCategory && flowers.length > 0 && (
                                    <div className="grid grid-cols-2 gap-3 mt-4">
                                        {flowers.map((flower) => (
                                            <motion.div
                                                key={flower.id}
                                                initial={{ opacity: 0, scale: 0.9 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                className="bg-white p-3 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow"
                                            >
                                                <div className="h-24 bg-gray-100 rounded-lg mb-2 overflow-hidden">
                                                    {flower.imagen_url ? (
                                                        <img src={`${STORAGE_URL}${flower.imagen_url}`} alt={flower.nombre} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-rose-300">
                                                            <ShoppingBag className="w-8 h-8" />
                                                        </div>
                                                    )}
                                                </div>
                                                <h3 className="font-medium text-gray-800 text-sm">{flower.nombre}</h3>
                                                <p className="text-rose-600 font-bold text-sm">Precio: ${flower.precio}</p>
                                                <button
                                                    onClick={() => handleAddToCart(flower)}
                                                    className="w-full mt-2 bg-emerald-100 text-emerald-700 text-xs py-1 rounded hover:bg-emerald-200 transition-colors"
                                                >
                                                    Agregar al pedido
                                                </button>
                                            </motion.div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Input (Visual only for now) */}
                            <div className="p-4 border-t bg-white">
                                <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-full border border-gray-200">
                                    <input
                                        type="text"
                                        placeholder={orderStep === 'dedication' ? "Escribe tu mensaje especial aquí..." : "Escribe el código (ej. R-01) o nombre..."}
                                        maxLength={orderStep === 'dedication' ? 200 : undefined}
                                        className="flex-1 bg-transparent px-4 py-1 outline-none text-gray-700"
                                        onKeyDown={handleChatInput}
                                    />
                                    <button className="p-2 bg-rose-500 text-white rounded-full hover:bg-rose-600 transition-colors">
                                        <Send className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>

                            {/* Cart Overlay */}
                            <AnimatePresence>
                                {isCartOpen && (
                                    <motion.div
                                        initial={{ opacity: 0, y: '100%' }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: '100%' }}
                                        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                                        className="absolute inset-0 z-50 bg-white/95 backdrop-blur-md flex flex-col"
                                    >
                                        <div className="p-4 border-b flex justify-between items-center bg-white shadow-sm">
                                            <h2 className="text-lg font-serif text-gray-800">Tu Pedido 🛍️</h2>
                                            <button
                                                onClick={() => setIsCartOpen(false)}
                                                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                                            >
                                                <X className="w-6 h-6 text-gray-500" />
                                            </button>
                                        </div>

                                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                                            {cart.length === 0 ? (
                                                <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-2">
                                                    <ShoppingBag className="w-12 h-12 opacity-50" />
                                                    <p>Tu carrito está vacío</p>
                                                    <button
                                                        onClick={() => setIsCartOpen(false)}
                                                        className="mt-4 px-6 py-2 bg-rose-50 text-rose-600 rounded-full text-sm font-medium hover:bg-rose-100 transition-colors"
                                                    >
                                                        Volver a la tienda
                                                    </button>
                                                </div>
                                            ) : (
                                                cart.map(item => (
                                                    <motion.div
                                                        layout
                                                        key={item.id}
                                                        className="bg-white border border-gray-100 rounded-xl p-3 shadow-sm flex gap-3"
                                                    >
                                                        <div className="w-20 h-20 bg-gray-100 rounded-lg overflow-hidden shrink-0">
                                                            {item.imagen_url ? (
                                                                <img src={`${STORAGE_URL}${item.imagen_url}`} alt={item.nombre} className="w-full h-full object-cover" />
                                                            ) : (
                                                                <div className="w-full h-full flex items-center justify-center">
                                                                    <ShoppingBag className="w-6 h-6 text-gray-300" />
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="flex-1 flex flex-col justify-between">
                                                            <div>
                                                                <h3 className="font-medium text-gray-800 text-sm">{item.nombre}</h3>
                                                                <p className="text-rose-600 font-bold text-sm">${item.precio * (item.quantity || 1)}</p>
                                                            </div>
                                                            <div className="flex items-center justify-between mt-2">
                                                                <div className="flex items-center gap-3 bg-gray-50 rounded-lg px-2 py-1">
                                                                    <button
                                                                        onClick={() => updateQuantity(item.id, -1)}
                                                                        className="p-1 hover:bg-gray-200 rounded transition-colors"
                                                                    >
                                                                        <Minus className="w-3 h-3 text-gray-600" />
                                                                    </button>
                                                                    <span className="text-xs font-semibold w-3 text-center">{item.quantity || 1}</span>
                                                                    <button
                                                                        onClick={() => updateQuantity(item.id, 1)}
                                                                        className="p-1 hover:bg-gray-200 rounded transition-colors"
                                                                    >
                                                                        <Plus className="w-3 h-3 text-gray-600" />
                                                                    </button>
                                                                </div>
                                                                <button
                                                                    onClick={() => removeFromCart(item.id)}
                                                                    className="p-2 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-full transition-colors"
                                                                >
                                                                    <Trash2 className="w-4 h-4" />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </motion.div>
                                                ))
                                            )}
                                        </div>

                                        {cart.length > 0 && (
                                            <div className="p-4 border-t bg-white safe-area-bottom">
                                                <div className="space-y-1 mb-4">
                                                    <div className="flex justify-between text-sm text-gray-600">
                                                        <span>Subtotal (USD)</span>
                                                        <span>${cart.reduce((sum, item) => sum + (item.precio * (item.quantity || 1)), 0)}</span>
                                                    </div>
                                                    <div className="flex justify-between text-lg font-bold text-gray-800">
                                                        <span>Total (Bs)</span>
                                                        <span>{(cart.reduce((sum, item) => sum + (item.precio * (item.quantity || 1)), 0) * vesRate).toLocaleString('es-VE')} Bs</span>
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => setIsCartOpen(false)}
                                                    className="w-full bg-rose-500 text-white py-3 rounded-xl font-medium shadow-lg shadow-rose-200 hover:bg-rose-600 transition-all hover:scale-[1.02] active:scale-[0.98]"
                                                >
                                                    Confirmar Pedido
                                                </button>
                                            </div>
                                        )}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </>
    )
}
