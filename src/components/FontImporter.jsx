import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, FileText, Check, X, Download } from 'lucide-react'

export const FontImporter = ({ onFontImported, showNotification }) => {
  const [isImporting, setIsImporting] = useState(false)
  const [importedFonts, setImportedFonts] = useState([])
  const fileInputRef = useRef(null)

  const handleFontImport = async (event) => {
    const file = event.target.files[0]
    if (!file) return

    if (file.type !== 'application/zip' && !file.name.endsWith('.zip')) {
      showNotification('Please upload a ZIP file containing fonts', 'error')
      return
    }

    setIsImporting(true)
    
    try {
      // Import JSZip dynamically
      const JSZip = (await import('jszip')).default
      const zip = new JSZip()
      const contents = await zip.loadAsync(file)
      
      const fontFiles = []
      const supportedFormats = ['.ttf', '.otf', '.woff', '.woff2']
      
      // Extract font files
      for (const [filename, fileData] of Object.entries(contents.files)) {
        if (!fileData.dir && supportedFormats.some(ext => filename.toLowerCase().endsWith(ext))) {
          const blob = await fileData.async('blob')
          const fontName = filename.split('/').pop().replace(/\.[^/.]+$/, '')
          
          // Create font face
          const fontFace = new FontFace(fontName, `url(${URL.createObjectURL(blob)})`)
          await fontFace.load()
          document.fonts.add(fontFace)
          
          fontFiles.push({
            name: fontName,
            filename: filename,
            family: fontName,
            category: 'Imported'
          })
        }
      }
      
      if (fontFiles.length === 0) {
        showNotification('No valid font files found in ZIP', 'error')
        return
      }
      
      setImportedFonts(prev => [...prev, ...fontFiles])
      onFontImported(fontFiles)
      showNotification(`Successfully imported ${fontFiles.length} fonts!`, 'success')
      
    } catch (error) {
      console.error('Font import error:', error)
      showNotification('Failed to import fonts. Please check the ZIP file.', 'error')
    } finally {
      setIsImporting(false)
    }
  }

  return (
    <motion.div
      className="space-y-4"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Font Import</h3>
        <motion.button
          onClick={() => fileInputRef.current?.click()}
          className="px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg flex items-center space-x-2 hover:scale-105 transition-transform"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          disabled={isImporting}
        >
          <Upload className="h-4 w-4" />
          <span>{isImporting ? 'Importing...' : 'Import ZIP'}</span>
        </motion.button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".zip"
        onChange={handleFontImport}
        className="hidden"
      />

      <AnimatePresence>
        {isImporting && (
          <motion.div
            className="flex items-center space-x-3 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
          >
            <motion.div
              className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full"
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            />
            <span className="text-blue-400">Processing font files...</span>
          </motion.div>
        )}
      </AnimatePresence>

      {importedFonts.length > 0 && (
        <motion.div
          className="space-y-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <h4 className="text-sm font-medium text-gray-400">Imported Fonts ({importedFonts.length})</h4>
          <div className="max-h-32 overflow-y-auto space-y-1">
            {importedFonts.map((font, index) => (
              <motion.div
                key={index}
                className="flex items-center space-x-2 p-2 bg-green-500/10 border border-green-500/20 rounded text-sm"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Check className="h-4 w-4 text-green-400" />
                <span style={{ fontFamily: font.family }} className="flex-1">
                  {font.name}
                </span>
                <span className="text-xs text-gray-500">{font.category}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      <div className="text-xs text-gray-500 space-y-1">
        <p>• Supported formats: TTF, OTF, WOFF, WOFF2</p>
        <p>• Upload ZIP files containing font files</p>
        <p>• Fonts will be available immediately after import</p>
      </div>
    </motion.div>
  )
}

export default FontImporter

