import { useState, useRef, useMemo, useEffect } from 'react'
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet'
import { X, MapPin, Loader2, Navigation } from 'lucide-react'
import 'leaflet/dist/leaflet.css'
// Leaflet icon fix
import L from 'leaflet'
import icon from 'leaflet/dist/images/marker-icon.png'
import iconShadow from 'leaflet/dist/images/marker-shadow.png'

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
})
L.Marker.prototype.options.icon = DefaultIcon

function LocationMarker({ position, setPosition, setAddress }) {
    const map = useMapEvents({
        click(e) {
            setPosition(e.latlng)
            map.flyTo(e.latlng, map.getZoom())
        },
        dragend() {
            const center = map.getCenter()
            setPosition(center)
        }
    })

    // Update marker on map move (optional, but click is better for "pin")
    // Actually, common pattern is: center pin is fixed, map moves
    // Let's stick to: Click to place, or Drag Marker.

    return position === null ? null : (
        <Marker
            position={position}
            draggable={true}
            eventHandlers={{
                dragend: (e) => {
                    setPosition(e.target.getLatLng())
                }
            }}
        />
    )
}

export function LocationPicker({ isOpen, onClose, onConfirm }) {
    const [position, setPosition] = useState(null) // { lat, lng }
    const [address, setAddress] = useState('')
    const [isLoadingAddress, setIsLoadingAddress] = useState(false)
    const [initialLoading, setInitialLoading] = useState(true)

    // Center of Caracas/Venezuela or user location
    const [center, setCenter] = useState({ lat: 10.4806, lng: -66.9036 })

    useEffect(() => {
        if (isOpen) {
            // Try to get user location for initial center
            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    const { latitude, longitude } = pos.coords
                    setCenter({ lat: latitude, lng: longitude })
                    setPosition({ lat: latitude, lng: longitude })
                    setInitialLoading(false)
                },
                (err) => {
                    console.log("Using default center", err)
                    setInitialLoading(false)
                    // If no permission, use Caracas default
                    setPosition({ lat: 10.4806, lng: -66.9036 })
                },
                { enableHighAccuracy: true, timeout: 5000 }
            )
        }
    }, [isOpen])

    // Reverse Geocoding Effect
    useEffect(() => {
        const fetchAddress = async () => {
            if (!position) return
            setIsLoadingAddress(true)
            try {
                // Using OpenStreetMap Nominatim
                const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${position.lat}&lon=${position.lng}&zoom=18&addressdetails=1`, {
                    headers: { 'User-Agent': 'FlowerShopApp/1.0' }
                })
                const data = await response.json()
                if (data && data.display_name) {
                    // Extract a simplified address if possible, else full
                    const addr = data.address
                    // Construct a cleaner string: Road, Suburb, City
                    const parts = [
                        addr.road || addr.pedestrian || addr.suburb,
                        addr.neighbourhood || addr.city_district,
                        addr.city || addr.town || addr.municipality
                    ].filter(Boolean)

                    setAddress(parts.length > 0 ? parts.join(', ') : data.display_name)
                } else {
                    setAddress("Ubicación seleccionada")
                }
            } catch (error) {
                console.error("Geocoding error:", error)
                setAddress("Coordenadas: " + position.lat.toFixed(5) + ", " + position.lng.toFixed(5))
            } finally {
                setIsLoadingAddress(false)
            }
        }

        const timer = setTimeout(fetchAddress, 800) // Debounce
        return () => clearTimeout(timer)
    }, [position])

    const handleConfirm = () => {
        if (!position) return
        const mapLink = `https://www.google.com/maps?q=${position.lat},${position.lng}`
        onConfirm({
            address: address || "Ubicación en Mapa",
            mapLink,
            coordinates: position
        })
        onClose()
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-lg h-[80vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden relative animate-in fade-in zoom-in-95 duration-200">

                {/* Header */}
                <div className="bg-primary text-white p-4 flex justify-between items-center z-10 shadow-md">
                    <h3 className="font-serif text-lg flex items-center gap-2">
                        <MapPin className="w-5 h-5 text-secondary" />
                        Marcar Ubicación
                    </h3>
                    <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {/* Map Area */}
                <div className="flex-1 relative bg-gray-100">
                    {initialLoading ? (
                        <div className="absolute inset-0 flex items-center justify-center">
                            <Loader2 className="w-8 h-8 animate-spin text-primary" />
                        </div>
                    ) : (
                        <MapContainer
                            center={center}
                            zoom={15}
                            style={{ height: '100%', width: '100%' }}
                        >
                            <TileLayer
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />
                            <LocationMarker
                                position={position}
                                setPosition={setPosition}
                                setAddress={setAddress}
                            />
                        </MapContainer>
                    )}

                    {/* Floating Instruction */}
                    <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur px-4 py-2 rounded-full shadow-lg text-xs font-medium text-gray-700 pointer-events-none z-[400]">
                        Arrastra el marcador o toca el mapa
                    </div>
                </div>

                {/* Footer Controls */}
                <div className="p-4 bg-white border-t space-y-3 z-10">
                    <div className="flex items-start gap-3 bg-gray-50 p-3 rounded-lg border border-gray-100">
                        <MapPin className="w-5 h-5 text-rose-500 mt-0.5 shrink-0" />
                        <div className="flex-1">
                            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Dirección Detectada</p>
                            {isLoadingAddress ? (
                                <div className="flex items-center gap-2 text-gray-400 text-sm">
                                    <Loader2 className="w-3 h-3 animate-spin" /> Buscando...
                                </div>
                            ) : (
                                <p className="text-sm text-gray-800 font-medium leading-tight">
                                    {address || "Selecciona un punto en el mapa"}
                                </p>
                            )}
                        </div>
                    </div>

                    <button
                        onClick={handleConfirm}
                        disabled={!position || isLoadingAddress}
                        className="w-full bg-primary hover:bg-primary-light text-white py-3 rounded-xl font-medium shadow-lg shadow-green-900/10 flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Navigation className="w-4 h-4" />
                        Confirmar esta Ubicación
                    </button>
                    <button
                        onClick={onClose}
                        className="w-full text-gray-500 text-sm hover:text-gray-800 py-1"
                    >
                        Cancelar
                    </button>
                </div>
            </div>
        </div>
    )
}
