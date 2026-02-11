import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { Loader2 } from 'lucide-react'
import { ProductCard } from './ProductCard'
import { motion } from 'framer-motion'

export function Featured({ onBuy, categories = [] }) {
    const [products, setProducts] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [activeTab, setActiveTab] = useState(null)
    const [fetchError, setFetchError] = useState(null)

    // Set initial active tab when categories load
    useEffect(() => {
        if (categories && categories.length > 0 && !activeTab) {
            // Safety check for codigo_cat
            const firstCat = categories[0]
            if (firstCat && firstCat.codigo_cat) {
                setActiveTab(String(firstCat.codigo_cat))
            } else {
                console.warn("First category missing codigo_cat", firstCat)
            }
        }
    }, [categories])

    // Fetch products whenever activeTab changes
    useEffect(() => {
        // Only fetch if we have a valid tab or if it's the initial empty state (fallback)
        // But preventing infinite loops
        const load = async () => {
            if (activeTab) {
                await fetchProductsByCategory(activeTab)
            } else {
                await fetchFeatured()
            }
        }
        load()
    }, [activeTab])

    const fetchFeatured = async () => {
        setIsLoading(true)
        setFetchError(null)
        try {
            const { data, error } = await supabase
                .from('arreglos')
                .select('*')
                .select('*')
            // .limit(6) // REMOVED LIMIT to show all products

            if (error) throw error

            console.log("Fetched featured data:", data)
            setProducts(data || [])
        } catch (error) {
            console.error('Error fetching featured:', error)
            setFetchError(error.message)
            setProducts([])
        } finally {
            setIsLoading(false)
        }
    }

    const fetchProductsByCategory = async (categoryId) => {
        setIsLoading(true)
        setFetchError(null)
        try {
            console.log("Fetching by category:", categoryId)
            const { data, error } = await supabase
                .from('arreglos')
                .select('*')
                .eq('categoria_id', String(categoryId))
                .eq('categoria_id', String(categoryId))
            // .limit(6) // REMOVED LIMIT to show all products

            if (error) throw error

            console.log(`Fetched category ${categoryId} data:`, data)
            setProducts(data || [])
        } catch (error) {
            console.error('Error fetching products by category:', error)
            setFetchError(error.message)
            setProducts([])
        } finally {
            setIsLoading(false)
        }
    }

    // Safety Rendering
    // If categories is not an array for some reason
    if (!Array.isArray(categories)) {
        return <div className="text-red-500 text-center p-4">Error: Categories is not an array</div>
    }

    return (
        <section className="py-32 px-4 bg-neutral-50" id="featured">
            <div className="max-w-6xl mx-auto">
                <div className="text-center mb-16">
                    <span className="text-secondary-dark uppercase tracking-widest text-sm font-semibold">Nuestra Colección</span>
                    <h2 className="text-4xl md:text-5xl font-serif text-gray-800 mt-3 mb-6">Elige tu Detalle Perfecto</h2>

                    {/* Category Tabs */}
                    <div className="flex flex-wrap justify-center gap-6 mt-12 mb-8">
                        {categories.map((cat, idx) => (
                            <button
                                key={cat?.id || idx}
                                onClick={() => cat?.codigo_cat && setActiveTab(String(cat.codigo_cat))}
                                className={`pb-2 px-1 text-sm font-medium transition-all duration-300 relative tracking-widest uppercase ${String(activeTab) === String(cat?.codigo_cat)
                                    ? 'text-primary'
                                    : 'text-neutral-400 hover:text-primary/70'
                                    }`}
                            >
                                {cat?.nombre || "Unnamed"}
                                {String(activeTab) === String(cat?.codigo_cat) && (
                                    <motion.div
                                        layoutId="activeTab"
                                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"
                                    />
                                )}
                            </button>
                        ))}
                    </div>
                </div>

                {fetchError && (
                    <div className="text-red-500 text-center p-4 bg-red-50 rounded mb-4">
                        Fetch Error: {fetchError}
                    </div>
                )}

                {isLoading ? (
                    <div className="py-24 flex justify-center items-center">
                        <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    </div>
                ) : (
                    <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-12">
                        {products && Array.isArray(products) && products.length > 0 ? (
                            products.map((product, index) => {
                                if (!product) return null // Skip null products
                                return (
                                    <ProductCard
                                        key={product.id || index}
                                        product={product}
                                        onBuy={onBuy}
                                        index={index}
                                    />
                                )
                            })
                        ) : (
                            <div className="col-span-full text-center py-12 text-gray-400">
                                <p>No hay productos disponibles en esta categoría por el momento.</p>
                                <p className="text-xs">{products ? 'Empty List' : 'Data is null'}</p>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </section>
    )
}
