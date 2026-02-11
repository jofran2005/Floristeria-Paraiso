import { useEffect, useState } from 'react'
import { Route, Switch } from 'wouter'
import { supabase } from './lib/supabaseClient'
import { Navbar } from './components/Navbar'
import { Hero } from './components/Hero'
import { Featured } from './components/Featured'
import { Chatbot } from './components/Chatbot'
import { Admin } from './components/Admin'
import { WhatsAppButton } from './components/WhatsAppButton'
import { Footer } from './components/Footer'

function App() {
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [categories, setCategories] = useState([])
  const [initialProduct, setInitialProduct] = useState(null)
  const [isLoadingApp, setIsLoadingApp] = useState(true)

  useEffect(() => {
    fetchCategories()
  }, [])

  async function fetchCategories() {
    setIsLoadingApp(true)
    try {
      const { data, error } = await supabase
        .from('categorias')
        .select('*')

      if (error) {
        console.error('Error fetching categories:', error)
      } else {
        // Transform and sort categories
        const transformedData = (data || []).map(cat => {
          let newName = cat.nombre
          // Normalize for matching
          const lowerName = cat.nombre ? cat.nombre.toLowerCase() : ''

          if (lowerName.includes('ramilletes')) {
            newName = 'Ramilletes (25$-115$)'
          } else if (lowerName.includes('estándar') || lowerName.includes('estandar') || (lowerName.includes('arreglos') && !lowerName.includes('especiales'))) {
            newName = 'Arreglos Estándar (30-75$)'
          } else if (lowerName.includes('especiales') || lowerName.includes('regalos')) {
            newName = 'Regalos Especiales (80$-140$)'
          } else if (lowerName.includes('lujo') || lowerName.includes('luxury') || lowerName.includes('collection')) {
            newName = 'Luxury Collection (+145$)'
          }

          return { ...cat, nombre: newName }
        })

        // Sort order: Arreglos Estándar, Regalos Especiales, Luxury Collection, then others (e.g. Ramilletes)
        const sortOrder = [
          'Arreglos Estándar (30-75$)',
          'Regalos Especiales (80$-140$)',
          'Luxury Collection (+145$)',
          'Ramilletes (25$-115$)'
        ]

        transformedData.sort((a, b) => {
          const indexA = sortOrder.indexOf(a.nombre)
          const indexB = sortOrder.indexOf(b.nombre)

          // If both are found in sortOrder, sort by index
          if (indexA !== -1 && indexB !== -1) return indexA - indexB
          // If only A is found, it comes first
          if (indexA !== -1) return -1
          // If only B is found, it comes first
          if (indexB !== -1) return 1
          // If neither found, sort alphabetically or keep original order
          return 0
        })

        setCategories(transformedData)
      }
    } catch (err) {
      console.error('Unexpected error:', err)
      setCategories([])
    } finally {
      setIsLoadingApp(false)
    }
  }

  const handleBuy = (product) => {
    setInitialProduct(product)
    setIsChatOpen(true)
  }

  if (isLoadingApp) {
    return (
      <div className="flex h-screen items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-emerald-900 border-t-transparent"></div>
          <p className="font-serif text-lg text-emerald-900 animate-pulse">Conectando con el jardín...</p>
        </div>
      </div>
    )
  }

  return (
    <Switch>
      <Route path="/admin" component={Admin} />
      <Route path="/">
        <div className="min-h-screen bg-white">
          <Navbar onOpenCart={() => setIsChatOpen(true)} />
          <Hero onChatOpen={() => setIsChatOpen(true)} />

          <Featured onBuy={handleBuy} categories={categories} />

          <Chatbot
            isOpen={isChatOpen}
            onClose={() => setIsChatOpen(false)}
            onOpen={() => setIsChatOpen(true)}
            categories={categories}
            initialProduct={initialProduct}
          />

          <WhatsAppButton isChatOpen={isChatOpen} />

          <Footer />
        </div>
      </Route>
    </Switch>
  )
}

export default App
