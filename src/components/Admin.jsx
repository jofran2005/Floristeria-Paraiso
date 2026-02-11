import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'
import { Lock, Save, DollarSign, CheckCircle, AlertCircle, Inbox, ExternalLink, Clock, CheckCircle2, FileSpreadsheet, Download, Cloud, RefreshCw, Search } from 'lucide-react'
import ExcelJS from 'exceljs'
import { saveAs } from 'file-saver'
import { motion, AnimatePresence } from 'framer-motion'

export function Admin() {
    const [isAuthenticated, setIsAuthenticated] = useState(false)
    const [password, setPassword] = useState('')
    const [rate, setRate] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [isExporting, setIsExporting] = useState(false)
    const [status, setStatus] = useState({ type: '', message: '' })
    const [orders, setOrders] = useState([])
    const [isLoadingOrders, setIsLoadingOrders] = useState(true)
    const [activeTab, setActiveTab] = useState('active') // 'active' | 'history'
    const [searchTerm, setSearchTerm] = useState('')

    useEffect(() => {
        if (isAuthenticated) {
            fetchRate()
            fetchOrders()

            // Realtime Subscription
            const subscription = supabase
                .channel('pedidos_updates')
                .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'pedidos' }, (payload) => {
                    setOrders(prev => [payload.new, ...prev])
                })
                .subscribe()

            return () => {
                subscription.unsubscribe()
            }
        }
    }, [isAuthenticated])

    const fetchRate = async () => {
        try {
            const { data, error } = await supabase
                .from('settings')
                .select('tasa_bcv')
                .eq('id', 1)
                .single()

            if (error) throw error
            if (data) setRate(data.tasa_bcv.toString())
        } catch (error) {
            console.error('Error fetching rate:', error)
            setStatus({ type: 'error', message: 'Error al cargar la tasa actual' })
        }
    }

    const handleLogin = (e) => {
        e.preventDefault()
        if (password === 'admin123') {
            setIsAuthenticated(true)
        } else {
            setStatus({ type: 'error', message: 'Contraseña incorrecta' })
        }
    }

    const handleUpdate = async (e) => {
        e.preventDefault()
        setIsLoading(true)
        setStatus({ type: '', message: '' })

        if (!rate || isNaN(parseFloat(rate)) || parseFloat(rate) <= 0) {
            setStatus({ type: 'error', message: 'Por favor ingrese una tasa válida' })
            setIsLoading(false)
            return
        }

        try {
            const { error } = await supabase
                .from('settings')
                .update({ tasa_bcv: parseFloat(rate) })
                .eq('id', 1)

            if (error) throw error

            setStatus({ type: 'success', message: 'Tasa actualizada correctamente' })
        } catch (error) {
            console.error('Error updating rate:', error)
            setStatus({ type: 'error', message: 'Error al actualizar la tasa' })
        } finally {
            setIsLoading(false)
        }
    }

    const fetchOrders = async () => {
        setIsLoadingOrders(true)
        try {
            const { data, error } = await supabase
                .from('pedidos')
                .select('*')
                .order('created_at', { ascending: false })

            if (error) throw error

            // Diagnostic Log
            console.log('Fetched Orders Status:', data.map(o => ({ id: o.id_pedido, status: o.estado })))

            setOrders(data || [])
        } catch (error) {
            console.error('Error fetching orders:', error)
        } finally {
            setIsLoadingOrders(false)
        }
    }

    const toggleStatus = async (orderId, currentStatus) => {
        const newStatus = currentStatus === 'Pendiente' ? 'Entregado' : 'Pendiente'

        // 1. Optimistic UI Update
        setOrders(prev => prev.map(o => o.id_pedido === orderId ? { ...o, estado: newStatus } : o))

        try {
            // 2. Database Update
            const { error } = await supabase
                .from('pedidos')
                .update({ estado: newStatus })
                .eq('id_pedido', orderId)

            if (error) throw error

            // Success feedback
            setStatus({ type: 'success', message: `Pedido guardado como ${newStatus}` })
            setTimeout(() => setStatus({ type: '', message: '' }), 3000)

        } catch (error) {
            console.error('Error updating status:', error)
            // 3. Revert on Error
            setOrders(prev => prev.map(o => o.id_pedido === orderId ? { ...o, estado: currentStatus } : o))
            alert('Error: No se pudo guardar el cambio en la base de datos (Revise consola/RLS)')
            setStatus({ type: 'error', message: 'Error de sincronización' })
        }
    }

    const handleBulkArchive = async () => {
        const confirm = window.confirm("¿Estás seguro de archivar todos los pedidos entregados de la vista actual?")
        if (!confirm) return

        const deliveredOrders = orders.filter(o => o.estado === 'Entregado')
        if (deliveredOrders.length === 0) {
            setStatus({ type: 'error', message: 'No hay pedidos entregados para archivar' })
            return
        }

        try {
            const ids = deliveredOrders.map(o => o.id_pedido)
            const { error } = await supabase
                .from('pedidos')
                .update({ estado: 'Archivado' })
                .in('id_pedido', ids)

            if (error) throw error

            setOrders(prev => prev.map(o => ids.includes(o.id_pedido) ? { ...o, estado: 'Archivado' } : o))
            setStatus({ type: 'success', message: `${ids.length} pedidos archivados correctamente` })

        } catch (error) {
            console.error('Error bulk archiving:', error)
            setStatus({ type: 'error', message: 'Error al archivar los pedidos' })
        }
    }

    const handleDailyClose = async () => {
        setIsExporting(true)
        setStatus({ type: '', message: '' })

        try {
            const today = new Date()
            today.setHours(0, 0, 0, 0)
            const startOfDay = today.toISOString()
            const dateStr = new Date().toISOString().split('T')[0]

            // Fetch today's orders
            let query = supabase
                .from('pedidos')
                .select('*')
                .gte('created_at', startOfDay)
                .order('created_at', { ascending: true })

            const { data: dailyOrders, error } = await query

            if (error) {
                console.error('Error fetching daily orders:', error)
                throw new Error('Error al obtener los pedidos del día')
            }

            if (!dailyOrders || dailyOrders.length === 0) {
                setStatus({ type: 'error', message: 'No hay pedidos registrados hoy para exportar' })
                setIsExporting(false)
                return
            }

            // Create Workbook and Worksheet
            const workbook = new ExcelJS.Workbook()
            workbook.creator = 'Floristería Paraíso J.F.'
            workbook.created = new Date()

            const worksheet = workbook.addWorksheet('Cierre Diario', {
                views: [{ showGridLines: false }]
            })

            // Add Title Row
            worksheet.mergeCells('A1:I1')
            const titleCell = worksheet.getCell('A1')
            titleCell.value = 'REPORTE DIARIO - FLORISTERÍA PARAÍSO J.F.'
            titleCell.font = { name: 'Playfair Display', family: 4, size: 16, bold: true, color: { argb: 'FFFFFFFF' } }
            titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A2F23' } } // Deep Forest Green
            titleCell.alignment = { vertical: 'middle', horizontal: 'center' }
            worksheet.getRow(1).height = 40

            // Add Header Row
            const headerRow = worksheet.addRow([
                'ID Pedido', 'Estado Sistema', 'Sincronizado', 'Fecha', 'Items', 'Delivery', 'Total USD', 'Total VES', 'Comprobante'
            ])
            headerRow.font = { name: 'Lato', family: 4, size: 12, bold: true, color: { argb: 'FFFFFFFF' } }
            headerRow.eachCell((cell) => {
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A2F23' } }
                cell.alignment = { vertical: 'middle', horizontal: 'center' }
                cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } }
            })
            worksheet.getRow(2).height = 30

            // Add Data Rows
            dailyOrders.forEach((order, index) => {
                const deliveryInfo = Array.isArray(order.items) ? order.items.find(i => i.type === 'delivery_info') : null
                const itemsStr = Array.isArray(order.items)
                    ? order.items.filter(i => !i.type || i.type === 'product').map(i => `${i.quantity || 1}x ${i.nombre}`).join(', ')
                    : 'Sin items'

                const deliveryStr = deliveryInfo
                    ? `${deliveryInfo.method} - ${deliveryInfo.date}\n${deliveryInfo.address || ''}\n${deliveryInfo.dedication ? `Dedicatoria: "${deliveryInfo.dedication}"` : ''}`
                    : 'N/A'

                const row = worksheet.addRow([
                    order.id_pedido,
                    order.estado === 'Archivado' || order.estado === 'Entregado' ? '[PROCESADO]' : order.estado,
                    order.estado === 'Entregado' || order.estado === 'Archivado' ? 'SÍ' : 'NO',
                    new Date(order.created_at).toLocaleString('es-VE'),
                    itemsStr,
                    deliveryStr,
                    Number(order.total_usd),
                    Number(order.total_ves),
                    order.comprobante_url || 'N/A'
                ])

                // Formatting
                row.getCell(6).alignment = { wrapText: true, vertical: 'top' } // Delivery column
                row.getCell(5).alignment = { wrapText: true, vertical: 'top' } // Items column
                row.getCell(7).numFmt = '"$"#,##0.00' // USD
                row.getCell(8).numFmt = '"Bs."#,##0.00' // VES

                // Alternating Row Colors
                if (index % 2 !== 0) {
                    row.eachCell((cell) => {
                        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF9FAFB' } } // Light Gray
                    })
                }

                // Borders
                row.eachCell((cell) => {
                    cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' }, color: { argb: 'FFD4D4D4' } }
                })
            })

            // Auto-width columns (rough estimate)
            worksheet.columns.forEach((column, i) => {
                let maxLength = 0
                column.eachCell({ includeEmpty: true }, (cell) => {
                    const columnLength = cell.value ? cell.value.toString().length : 10
                    if (columnLength > maxLength) {
                        maxLength = columnLength
                    }
                })
                column.width = i === 5 ? 50 : (maxLength < 12 ? 12 : maxLength + 2) // Fixed width for delivery column to handle wrap text
            })

            // Add Total Row
            const totalUSD = dailyOrders.reduce((sum, order) => sum + (Number(order.total_usd) || 0), 0)
            const totalVES = dailyOrders.reduce((sum, order) => sum + (Number(order.total_ves) || 0), 0)

            worksheet.addRow([])
            const totalRow = worksheet.addRow(['', '', '', '', '', 'TOTAL DEL DÍA:', totalUSD, totalVES, ''])
            totalRow.font = { bold: true, size: 12 }
            totalRow.getCell(6).alignment = { horizontal: 'right' }
            totalRow.getCell(7).numFmt = '"$"#,##0.00'
            totalRow.getCell(8).numFmt = '"Bs."#,##0.00'
            totalRow.getCell(7).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD4AF37' } } // Gold
            totalRow.getCell(8).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD4AF37' } } // Gold

            // Generate Buffer
            const buffer = await workbook.xlsx.writeBuffer()
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
            saveAs(blob, `Cierre_Caja_${dateStr}.xlsx`)

            // Ask to archive (Wait for download effectively)
            setTimeout(async () => {
                const shouldArchive = window.confirm(`Se han exportado ${dailyOrders.length} pedidos. ¿Deseas marcarlos como "Archivados" en el sistema?`)
                if (shouldArchive) {
                    try {
                        const idsToArchive = dailyOrders.map(o => o.id_pedido)
                        const { error: updateError } = await supabase
                            .from('pedidos')
                            .update({ estado: 'Archivado' })
                            .in('id_pedido', idsToArchive)

                        if (updateError) throw updateError

                        setStatus({ type: 'success', message: 'Reporte exportado y pedidos archivados correctamente' })
                        setOrders(prev => prev.map(o => idsToArchive.includes(o.id_pedido) ? { ...o, estado: 'Archivado' } : o))
                    } catch (err) {
                        console.error("Error archiving:", err)
                        setStatus({ type: 'error', message: 'Error al archivar los pedidos' })
                    }
                } else {
                    setStatus({ type: 'success', message: 'Reporte exportado correctamente' })
                }
                setIsExporting(false)
            }, 500)

        } catch (error) {
            console.error('Error generating report:', error)
            setStatus({ type: 'error', message: error.message || 'Error al generar el reporte' })
            setIsExporting(false)
        }
    }

    if (!isAuthenticated) {
        return (
            <div className="min-h-screen bg-cream flex items-center justify-center p-4">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white/80 backdrop-blur-md p-8 rounded-3xl shadow-xl w-full max-w-md border border-white/50"
                >
                    <div className="text-center mb-8">
                        <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6 backdrop-blur-sm">
                            <Lock className="w-8 h-8 text-primary" />
                        </div>
                        <h1 className="text-4xl font-serif text-primary-dark mb-2">Panel de Control</h1>
                        <p className="text-neutral-500 font-sans font-light tracking-wide">Floristería Paraíso J.F.</p>
                    </div>

                    <form onSubmit={handleLogin} className="space-y-6">
                        <div>
                            <input
                                type="password"
                                placeholder="Contraseña de Acceso"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full px-6 py-4 rounded-xl border border-neutral-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all bg-white/50 backdrop-blur-sm font-sans"
                            />
                        </div>
                        {status.type === 'error' && (
                            <motion.p
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="text-red-500 text-sm flex items-center gap-2 justify-center bg-red-50 p-2 rounded-lg"
                            >
                                <AlertCircle className="w-4 h-4" /> {status.message}
                            </motion.p>
                        )}
                        <button
                            type="submit"
                            className="w-full bg-primary text-white py-4 rounded-xl font-medium hover:bg-primary-light transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 tracking-wide"
                        >
                            Acceder al Sistema
                        </button>
                    </form>
                </motion.div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-cream bg-[url('https://images.unsplash.com/photo-1507290439931-a861b5a38200?q=80&w=2000&auto=format&fit=crop')] bg-fixed bg-cover">
            <div className="absolute inset-0 bg-white/90 backdrop-blur-[2px] z-0" />

            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="max-w-5xl mx-auto relative z-10 px-4 py-8 md:py-12"
            >
                <header className="mb-12 flex flex-col md:flex-row justify-between items-center gap-6">
                    <div>
                        <h1 className="text-4xl md:text-5xl font-serif text-primary-dark mb-2 tracking-tight">Panel de Control</h1>
                        <p className="text-neutral-500 text-lg font-light tracking-wide">Administración & Logística</p>
                    </div>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    {/* Rate Card */}
                    <div className="bg-white/80 backdrop-blur-md rounded-3xl shadow-lg border border-white/50 p-6 md:p-8 hover:shadow-xl transition-all duration-300">
                        <div className="flex items-center gap-4 mb-6 pb-4 border-b border-gray-100">
                            <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
                                <DollarSign className="w-6 h-6" />
                            </div>
                            <div>
                                <h2 className="text-xl font-serif text-primary-dark">Tasa de Cambio</h2>
                                <p className="text-neutral-400 text-xs uppercase tracking-wider font-bold">Valor Actual</p>
                            </div>
                        </div>

                        <form onSubmit={handleUpdate} className="space-y-6">
                            <div>
                                <div className="relative group">
                                    <span className="absolute left-5 top-1/2 -translate-y-1/2 text-primary font-bold z-10 font-serif text-lg">Bs.</span>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={rate}
                                        onChange={(e) => setRate(e.target.value)}
                                        className="w-full pl-14 pr-6 py-4 text-2xl font-serif bg-white border border-gray-200 rounded-xl focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all shadow-inner"
                                        placeholder="0.00"
                                    />
                                </div>
                            </div>

                            <AnimatePresence>
                                {status.message && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        className={`p-4 rounded-xl flex items-center gap-3 ${status.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}
                                    >
                                        {status.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                                        <span className="font-medium">{status.message}</span>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            <div className="flex justify-end pt-2">
                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className="px-6 py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary-light transition-all disabled:opacity-70 shadow-lg shadow-primary/20 flex items-center gap-2"
                                >
                                    <Save className="w-4 h-4" />
                                    {isLoading ? 'Guardando...' : 'Actualizar'}
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Report Card */}
                    <div className="bg-white/80 backdrop-blur-md rounded-3xl shadow-lg border border-white/50 p-6 md:p-8 hover:shadow-xl transition-all duration-300">
                        <div className="flex items-center gap-4 mb-6 pb-4 border-b border-gray-100">
                            <div className="w-12 h-12 bg-secondary/10 rounded-2xl flex items-center justify-center text-secondary-dark">
                                <FileSpreadsheet className="w-6 h-6" />
                            </div>
                            <div>
                                <h2 className="text-xl font-serif text-primary-dark">Cierre de Caja</h2>
                                <p className="text-neutral-400 text-xs uppercase tracking-wider font-bold">{new Date().toLocaleDateString('es-VE')}</p>
                            </div>
                        </div>

                        <div className="flex flex-col justify-center h-full pb-6 space-y-4">
                            <button
                                onClick={handleDailyClose}
                                disabled={isExporting}
                                className={`w-full py-5 text-white rounded-2xl font-medium transition-all shadow-lg flex items-center justify-center gap-3 text-lg ${isExporting ? 'bg-gray-400 cursor-not-allowed' : 'bg-gradient-to-r from-primary to-primary-light hover:shadow-xl hover:-translate-y-1'
                                    }`}
                            >
                                {isExporting ? <Clock className="w-6 h-6 animate-spin" /> : <Download className="w-6 h-6" />}
                                {isExporting ? 'Generando Reporte...' : 'Exportar Excel Diario'}
                            </button>
                            <div className="text-center text-xs text-neutral-400 flex items-center justify-center gap-1">
                                <Cloud className="w-3 h-3" /> Sincronización automática con la nube
                            </div>
                        </div>
                    </div>
                </div>

                {/* Orders Section */}
                <div className="bg-white/80 backdrop-blur-md rounded-3xl shadow-lg border border-white/50 p-6 md:p-8 mt-8 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-secondary to-primary" />

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-8 pb-8 border-b border-gray-100">
                        <div className="flex items-center gap-5">
                            <div className="w-14 h-14 bg-primary/5 rounded-2xl flex items-center justify-center text-primary">
                                <Inbox className="w-7 h-7" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-serif text-primary-dark">Gestión de Pedidos</h2>
                                <p className="text-neutral-500 text-sm font-light">
                                    {activeTab === 'active' ? 'Órdenes Activas' : 'Archivo Histórico'}
                                </p>
                            </div>
                        </div>

                        {/* Tabs & Search */}
                        <div className="flex flex-col md:flex-row gap-3 items-end md:items-center">
                            {activeTab === 'history' && (
                                <motion.div
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    className="relative w-full md:w-auto"
                                >
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                    <input
                                        type="text"
                                        placeholder="Buscar..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 w-full md:w-56 shadow-sm"
                                    />
                                </motion.div>
                            )}

                            <div className="flex bg-gray-100/50 p-1 rounded-xl border border-gray-100">
                                <button
                                    onClick={() => setActiveTab('active')}
                                    className={`px-6 py-2 rounded-lg text-sm font-medium transition-all relative ${activeTab === 'active' ? 'text-primary-dark shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                                >
                                    {activeTab === 'active' && (
                                        <motion.div
                                            layoutId="activeTab"
                                            className="absolute inset-0 bg-white rounded-lg shadow-sm"
                                            transition={{ type: "spring", stiffness: 500, damping: 30 }}
                                        />
                                    )}
                                    <span className="relative z-10">Activos</span>
                                </button>
                                <button
                                    onClick={() => setActiveTab('history')}
                                    className={`px-6 py-2 rounded-lg text-sm font-medium transition-all relative ${activeTab === 'history' ? 'text-primary-dark shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                                >
                                    {activeTab === 'history' && (
                                        <motion.div
                                            layoutId="activeTab"
                                            className="absolute inset-0 bg-white rounded-lg shadow-sm"
                                            transition={{ type: "spring", stiffness: 500, damping: 30 }}
                                        />
                                    )}
                                    <span className="relative z-10">Historial</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Bulk Actions & Refresh */}
                    <div className="mb-6 flex justify-between items-center">
                        <button
                            onClick={fetchOrders}
                            className="p-2 text-gray-400 hover:text-primary transition-colors flex items-center gap-2 text-sm"
                            title="Sincronizar ahora"
                        >
                            <RefreshCw className={`w-4 h-4 ${isLoadingOrders ? 'animate-spin' : ''}`} />
                            <span className="hidden md:inline">Sincronizar</span>
                        </button>

                        {activeTab === 'active' && (
                            <button
                                onClick={handleBulkArchive}
                                className="text-xs font-bold text-primary hover:text-primary-light flex items-center gap-1.5 px-4 py-2 bg-primary/5 rounded-lg hover:bg-primary/10 transition-all uppercase tracking-wider"
                            >
                                <Cloud className="w-4 h-4" />
                                Archivar Entregados
                            </button>
                        )}
                    </div>

                    <div className="space-y-4">
                        {isLoadingOrders ? (
                            <div className="text-center py-12 text-neutral-400 font-light flex flex-col items-center">
                                <Clock className="w-8 h-8 mb-3 animate-pulse" />
                                <p>Cargando pedidos...</p>
                            </div>
                        ) : (
                            <div className="grid gap-5">
                                {orders
                                    .filter(order => {
                                        if (activeTab === 'active') {
                                            return order.estado !== 'Archivado'
                                        } else {
                                            return order.estado === 'Archivado' || order.estado === 'Entregado'
                                        }
                                    })
                                    .filter(order => {
                                        if (activeTab === 'history' && searchTerm) {
                                            const search = searchTerm.toLowerCase()
                                            return order.id_pedido.toLowerCase().includes(search) ||
                                                (order.items && order.items.some(i => i.nombre && i.nombre.toLowerCase().includes(search)))
                                        }
                                        return true
                                    })
                                    .map((order) => (
                                        <motion.div
                                            key={order.id_pedido}
                                            layout
                                            initial={{ opacity: 0, scale: 0.98 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            className={`bg-white p-6 rounded-2xl border border-neutral-100 shadow-sm hover:shadow-lg transition-all relative overflow-hidden group ${order.estado === 'Archivado' ? 'opacity-75' : ''}`}
                                        >
                                            <div className={`absolute top-0 right-0 w-1.5 h-full ${order.estado === 'Entregado' ? 'bg-emerald-500' : order.estado === 'Archivado' ? 'bg-gray-400' : 'bg-secondary'}`} />

                                            <div className="flex flex-col md:flex-row gap-6 justify-between">
                                                <div className="space-y-3 flex-1">
                                                    <div className="flex items-center gap-3 text-sm text-neutral-400 font-light">
                                                        <span className="font-mono bg-neutral-100 px-2 py-1 rounded text-xs text-neutral-600" title={order.id_pedido}>#{order.id_pedido.substring(0, 8)}</span>
                                                        <span>•</span>
                                                        <span>{new Date(order.created_at).toLocaleString('es-VE')}</span>
                                                        {order.estado === 'Archivado' && <span className="bg-gray-100 text-gray-500 px-2 py-0.5 rounded textxs">Archivado</span>}
                                                    </div>

                                                    <div className="space-y-1 py-1">
                                                        {order.items && order.items
                                                            .filter(item => !item.type || item.type === 'product')
                                                            .map((item, idx) => (
                                                                <div key={idx} className="text-primary-dark font-medium text-lg">
                                                                    {item.quantity || 1}x {item.nombre}
                                                                </div>
                                                            ))}
                                                        {order.items && order.items.find(i => i.type === 'delivery_info') && (
                                                            <div className="mt-2 pt-2 border-t border-dashed border-neutral-200 text-sm text-neutral-600">
                                                                <p><span className="font-semibold">Entrega:</span> {order.items.find(i => i.type === 'delivery_info').method}</p>
                                                                <p><span className="font-semibold">Fecha:</span> {order.items.find(i => i.type === 'delivery_info').date}</p>
                                                                {order.items.find(i => i.type === 'delivery_info').address && (
                                                                    <p className="line-clamp-2" title={order.items.find(i => i.type === 'delivery_info').address}>
                                                                        <span className="font-semibold">Dirección:</span> {order.items.find(i => i.type === 'delivery_info').address}
                                                                    </p>
                                                                )}
                                                                {order.items.find(i => i.type === 'delivery_info').dedication && (
                                                                    <p className="mt-1 italic text-primary-dark/80 bg-primary/5 p-2 rounded-lg text-xs">
                                                                        <span className="font-semibold block not-italic mb-1">Dedicatoria:</span>
                                                                        "{order.items.find(i => i.type === 'delivery_info').dedication}"
                                                                    </p>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="flex items-center gap-4 text-sm font-medium pt-2">
                                                        <span className="text-emerald-600 bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-100">${order.total_usd}</span>
                                                        <span className="text-neutral-600 bg-neutral-100 px-3 py-1 rounded-lg border border-neutral-200">{parseFloat(order.total_ves).toLocaleString('es-VE')} Bs.</span>
                                                    </div>
                                                </div>

                                                <div className="flex flex-row md:flex-col gap-3 justify-end items-end border-t md:border-t-0 pt-4 md:pt-0 mt-2 md:mt-0">
                                                    <a
                                                        href={order.comprobante_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex items-center gap-2 text-primary hover:text-primary-dark text-sm hover:underline py-2"
                                                    >
                                                        <ExternalLink className="w-4 h-4" /> Comprobante
                                                    </a>

                                                    <button
                                                        onClick={() => toggleStatus(order.id_pedido, order.estado)}
                                                        className={`px-5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 transition-all shadow-sm ${order.estado === 'Entregado'
                                                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                                            : order.estado === 'Archivado'
                                                                ? 'bg-gray-100 text-gray-500 cursor-default'
                                                                : 'bg-secondary/20 text-secondary-dark hover:bg-secondary/30'
                                                            }`}
                                                        disabled={order.estado === 'Archivado'}
                                                    >
                                                        {order.estado === 'Entregado' ? (
                                                            <>
                                                                <CheckCircle2 className="w-4 h-4" /> Entregado <Cloud className="w-3 h-3 ml-1 opacity-70" />
                                                            </>
                                                        ) : order.estado === 'Archivado' ? (
                                                            <>
                                                                <Cloud className="w-4 h-4" /> Archivado
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Clock className="w-4 h-4" /> Pendiente
                                                            </>
                                                        )}
                                                    </button>
                                                </div>
                                            </div>
                                        </motion.div>
                                    ))}
                                {orders.filter(order => activeTab === 'active' ? order.estado !== 'Archivado' : (order.estado === 'Archivado' || order.estado === 'Entregado')).length === 0 && (
                                    <div className="text-center py-16 bg-neutral-50 rounded-2xl border border-dashed border-neutral-200">
                                        <Inbox className="w-12 h-12 mx-auto text-neutral-300 mb-3" />
                                        <p className="text-neutral-400 font-medium">No hay pedidos en esta sección</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </motion.div>
        </div>
    )
}
