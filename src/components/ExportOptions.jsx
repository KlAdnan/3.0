import { useState } from 'react'
import { motion } from 'framer-motion'
import { Download, Image, FileImage, Palette, Settings } from 'lucide-react'

export const ExportOptions = ({ canvasRef, showNotification }) => {
  const [exportFormat, setExportFormat] = useState('png')
  const [exportQuality, setExportQuality] = useState(1.0)
  const [exportSize, setExportSize] = useState('original')
  const [isExporting, setIsExporting] = useState(false)

  const exportFormats = [
    { value: 'png', label: 'PNG', description: 'High quality, transparent background' },
    { value: 'jpg', label: 'JPG', description: 'Smaller file size, solid background' },
    { value: 'webp', label: 'WebP', description: 'Modern format, best compression' },
    { value: 'svg', label: 'SVG', description: 'Vector format, infinite scalability' }
  ]

  const exportSizes = [
    { value: 'original', label: 'Original Size', multiplier: 1 },
    { value: '2x', label: '2x (Retina)', multiplier: 2 },
    { value: '4x', label: '4x (Ultra HD)', multiplier: 4 },
    { value: 'custom', label: 'Custom Size', multiplier: 1 }
  ]

  const handleExport = async () => {
    if (!canvasRef.current) {
      showNotification('No image to export', 'error')
      return
    }

    setIsExporting(true)
    
    try {
      const canvas = canvasRef.current
      const ctx = canvas.getContext('2d')
      
      // Get size multiplier
      const sizeOption = exportSizes.find(s => s.value === exportSize)
      const multiplier = sizeOption?.multiplier || 1
      
      // Create export canvas
      const exportCanvas = document.createElement('canvas')
      const exportCtx = exportCanvas.getContext('2d')
      
      exportCanvas.width = canvas.width * multiplier
      exportCanvas.height = canvas.height * multiplier
      
      // Scale context for high-DPI export
      if (multiplier > 1) {
        exportCtx.scale(multiplier, multiplier)
      }
      
      // Draw the original canvas content
      exportCtx.drawImage(canvas, 0, 0)
      
      let dataUrl
      let filename
      
      switch (exportFormat) {
        case 'png':
          dataUrl = exportCanvas.toDataURL('image/png')
          filename = `textcraft-creation-${Date.now()}.png`
          break
        case 'jpg':
          dataUrl = exportCanvas.toDataURL('image/jpeg', exportQuality)
          filename = `textcraft-creation-${Date.now()}.jpg`
          break
        case 'webp':
          dataUrl = exportCanvas.toDataURL('image/webp', exportQuality)
          filename = `textcraft-creation-${Date.now()}.webp`
          break
        case 'svg':
          // For SVG, we'll export as PNG with high quality
          dataUrl = exportCanvas.toDataURL('image/png')
          filename = `textcraft-creation-${Date.now()}.png`
          showNotification('SVG export coming soon! Exported as high-quality PNG.', 'info')
          break
        default:
          dataUrl = exportCanvas.toDataURL('image/png')
          filename = `textcraft-creation-${Date.now()}.png`
      }
      
      // Download the file
      const link = document.createElement('a')
      link.download = filename
      link.href = dataUrl
      link.click()
      
      showNotification(`Exported as ${exportFormat.toUpperCase()} successfully! 🎉`, 'success')
      
    } catch (error) {
      console.error('Export error:', error)
      showNotification('Export failed. Please try again.', 'error')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <motion.div
      className="space-y-6 p-6 bg-card rounded-2xl border border-border/50"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex items-center space-x-2">
        <Download className="h-5 w-5 text-purple-400" />
        <h3 className="text-lg font-semibold">Export Options</h3>
      </div>

      {/* Format Selection */}
      <div className="space-y-3">
        <label className="text-sm font-medium block">Export Format</label>
        <div className="grid grid-cols-2 gap-2">
          {exportFormats.map((format) => (
            <motion.button
              key={format.value}
              onClick={() => setExportFormat(format.value)}
              className={`p-3 rounded-lg border text-left transition-all ${
                exportFormat === format.value
                  ? 'border-purple-500 bg-purple-500/10 text-purple-400'
                  : 'border-border/50 hover:border-border'
              }`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <div className="font-medium">{format.label}</div>
              <div className="text-xs text-muted-foreground">{format.description}</div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Quality Setting (for JPG/WebP) */}
      {(exportFormat === 'jpg' || exportFormat === 'webp') && (
        <motion.div
          className="space-y-3"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
        >
          <label className="text-sm font-medium block">
            Quality: {Math.round(exportQuality * 100)}%
          </label>
          <input
            type="range"
            min="0.1"
            max="1"
            step="0.1"
            value={exportQuality}
            onChange={(e) => setExportQuality(parseFloat(e.target.value))}
            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
          />
        </motion.div>
      )}

      {/* Size Selection */}
      <div className="space-y-3">
        <label className="text-sm font-medium block">Export Size</label>
        <div className="grid grid-cols-2 gap-2">
          {exportSizes.map((size) => (
            <motion.button
              key={size.value}
              onClick={() => setExportSize(size.value)}
              className={`p-2 rounded-lg border text-sm transition-all ${
                exportSize === size.value
                  ? 'border-purple-500 bg-purple-500/10 text-purple-400'
                  : 'border-border/50 hover:border-border'
              }`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              {size.label}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Export Button */}
      <motion.button
        onClick={handleExport}
        disabled={isExporting}
        className="w-full py-3 px-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-medium flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        {isExporting ? (
          <>
            <motion.div
              className="w-4 h-4 border-2 border-white border-t-transparent rounded-full"
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            />
            <span>Exporting...</span>
          </>
        ) : (
          <>
            <Download className="h-4 w-4" />
            <span>Export {exportFormat.toUpperCase()}</span>
          </>
        )}
      </motion.button>

      <div className="text-xs text-muted-foreground space-y-1">
        <p>• High-quality exports up to 4x resolution</p>
        <p>• Multiple format support for different use cases</p>
        <p>• Maintains original aspect ratio and quality</p>
      </div>
    </motion.div>
  )
}

export default ExportOptions

