import { useState, useRef, useEffect, useCallback } from 'react'
import { Button } from './ui/button'
import { Switch } from './ui/switch'
import { Label } from './ui/label'
import { Loader2, Download, AlertCircle, CheckCircle, RefreshCw, Eye, EyeOff } from 'lucide-react'

export function RobustTextBehindImage({ 
  image, 
  text, 
  fontSize, 
  fontFamily, 
  textColor, 
  position, 
  onPositionChange
}) {
  const [isEnabled, setIsEnabled] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [processedImage, setProcessedImage] = useState(null)
  const [error, setError] = useState(null)
  const [processingStatus, setProcessingStatus] = useState('')
  const [showDebug, setShowDebug] = useState(false)
  
  const canvasRef = useRef(null)
  const debugCanvasRef = useRef(null)
  
  // Advanced background removal using multiple techniques
  const removeBackgroundAdvanced = useCallback(async (imageElement) => {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      canvas.width = imageElement.width
      canvas.height = imageElement.height
      
      // Draw the image
      ctx.drawImage(imageElement, 0, 0)
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const data = imageData.data
      
      // Create a more sophisticated mask
      const mask = new Uint8Array(canvas.width * canvas.height)
      
      // Method 1: Edge detection for subject boundaries
      const sobelX = [-1, 0, 1, -2, 0, 2, -1, 0, 1]
      const sobelY = [-1, -2, -1, 0, 0, 0, 1, 2, 1]
      
      for (let y = 1; y < canvas.height - 1; y++) {
        for (let x = 1; x < canvas.width - 1; x++) {
          let gx = 0, gy = 0
          
          for (let i = 0; i < 9; i++) {
            const dx = (i % 3) - 1
            const dy = Math.floor(i / 3) - 1
            const idx = ((y + dy) * canvas.width + (x + dx)) * 4
            const gray = (data[idx] + data[idx + 1] + data[idx + 2]) / 3
            
            gx += gray * sobelX[i]
            gy += gray * sobelY[i]
          }
          
          const magnitude = Math.sqrt(gx * gx + gy * gy)
          const maskIdx = y * canvas.width + x
          mask[maskIdx] = magnitude > 30 ? 255 : 0
        }
      }
      
      // Method 2: Color clustering for background detection
      const centerX = Math.floor(canvas.width / 2)
      const centerY = Math.floor(canvas.height / 2)
      const centerRadius = Math.min(canvas.width, canvas.height) * 0.3
      
      // Sample colors from edges (likely background)
      const backgroundSamples = []
      const samplePoints = [
        [0, 0], [canvas.width - 1, 0], [0, canvas.height - 1], [canvas.width - 1, canvas.height - 1],
        [centerX, 0], [centerX, canvas.height - 1], [0, centerY], [canvas.width - 1, centerY]
      ]
      
      samplePoints.forEach(([x, y]) => {
        const idx = (y * canvas.width + x) * 4
        backgroundSamples.push([data[idx], data[idx + 1], data[idx + 2]])
      })
      
      // Method 3: Center-weighted subject detection
      for (let i = 0; i < data.length; i += 4) {
        const x = ((i / 4) % canvas.width)
        const y = Math.floor((i / 4) / canvas.width)
        const r = data[i]
        const g = data[i + 1]
        const b = data[i + 2]
        
        // Distance from center (subject likely in center)
        const distanceFromCenter = Math.sqrt(
          Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2)
        )
        const centerWeight = Math.max(0, 1 - (distanceFromCenter / centerRadius))
        
        // Color similarity to background samples
        let minColorDistance = Infinity
        backgroundSamples.forEach(([br, bg, bb]) => {
          const colorDistance = Math.sqrt(
            Math.pow(r - br, 2) + Math.pow(g - bg, 2) + Math.pow(b - bb, 2)
          )
          minColorDistance = Math.min(minColorDistance, colorDistance)
        })
        
        // Combine edge detection, color analysis, and center weighting
        const maskIdx = y * canvas.width + x
        const edgeStrength = mask[maskIdx] / 255
        const colorSimilarity = 1 - Math.min(1, minColorDistance / 150)
        const isBackground = colorSimilarity > 0.7 && centerWeight < 0.5 && edgeStrength < 0.3
        
        // Apply sophisticated alpha calculation
        if (isBackground) {
          data[i + 3] = Math.max(0, data[i + 3] * (centerWeight + edgeStrength))
        } else {
          // Enhance subject areas
          data[i + 3] = Math.min(255, data[i + 3] * (1 + centerWeight * 0.5))
        }
      }
      
      ctx.putImageData(imageData, 0, 0)
      resolve(canvas)
    })
  }, [])
  
  // Create the text behind image effect with proper layering
  const createTextBehindImageEffect = useCallback(async () => {
    if (!image || !text || !isEnabled) return
    
    setIsProcessing(true)
    setProcessingStatus('Initializing...')
    setError(null)
    
    try {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      
      img.onload = async () => {
        const canvas = canvasRef.current
        const ctx = canvas.getContext('2d')
        
        // Set canvas dimensions
        const maxWidth = 800
        const maxHeight = 600
        const scale = Math.min(maxWidth / img.width, maxHeight / img.height, 1)
        
        canvas.width = img.width * scale
        canvas.height = img.height * scale
        
        // Step 1: Create background layer
        setProcessingStatus('Creating background layer...')
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        
        // Draw a subtle background
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
        gradient.addColorStop(0, '#f8f9fa')
        gradient.addColorStop(1, '#e9ecef')
        ctx.fillStyle = gradient
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        
        // Step 2: Create and position text layer
        setProcessingStatus('Rendering text layer...')
        
        // Calculate text properties
        const scaledFontSize = (fontSize / 100) * Math.min(canvas.width, canvas.height) * 0.15
        ctx.font = `bold ${scaledFontSize}px ${fontFamily}`
        ctx.fillStyle = textColor
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        
        // Add text shadow for depth
        ctx.shadowColor = 'rgba(0, 0, 0, 0.3)'
        ctx.shadowBlur = scaledFontSize * 0.1
        ctx.shadowOffsetX = scaledFontSize * 0.05
        ctx.shadowOffsetY = scaledFontSize * 0.05
        
        // Position text
        const textX = (position.x / 100) * canvas.width
        const textY = (position.y / 100) * canvas.height
        
        // Draw text with multiple layers for depth
        ctx.globalAlpha = 0.8
        ctx.fillText(text, textX, textY)
        
        // Reset shadow
        ctx.shadowColor = 'transparent'
        ctx.shadowBlur = 0
        ctx.shadowOffsetX = 0
        ctx.shadowOffsetY = 0
        
        // Step 3: Process subject mask
        setProcessingStatus('Processing subject mask...')
        const subjectMask = await removeBackgroundAdvanced(img)
        
        // Step 4: Composite subject over text
        setProcessingStatus('Compositing layers...')
        
        // Scale and draw the subject mask
        ctx.globalAlpha = 1
        ctx.globalCompositeOperation = 'source-over'
        ctx.drawImage(subjectMask, 0, 0, canvas.width, canvas.height)
        
        // Step 5: Add finishing touches
        setProcessingStatus('Adding finishing touches...')
        
        // Add a subtle vignette effect
        const vignette = ctx.createRadialGradient(
          canvas.width / 2, canvas.height / 2, 0,
          canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) / 2
        )
        vignette.addColorStop(0, 'rgba(0, 0, 0, 0)')
        vignette.addColorStop(1, 'rgba(0, 0, 0, 0.1)')
        
        ctx.globalCompositeOperation = 'multiply'
        ctx.fillStyle = vignette
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        
        // Reset composite operation
        ctx.globalCompositeOperation = 'source-over'
        
        setProcessedImage(canvas.toDataURL('image/png', 0.9))
        setProcessingStatus('Complete!')
        
        // Show debug canvas if enabled
        if (showDebug && debugCanvasRef.current) {
          const debugCtx = debugCanvasRef.current.getContext('2d')
          debugCanvasRef.current.width = canvas.width
          debugCanvasRef.current.height = canvas.height
          debugCtx.drawImage(subjectMask, 0, 0, canvas.width, canvas.height)
        }
        
        setTimeout(() => {
          setProcessingStatus('')
          setIsProcessing(false)
        }, 1000)
      }
      
      img.onerror = () => {
        setError('Failed to load image')
        setIsProcessing(false)
        setProcessingStatus('')
      }
      
      img.src = image
      
    } catch (error) {
      console.error('Error creating text behind image:', error)
      setError('Failed to process image: ' + error.message)
      setIsProcessing(false)
      setProcessingStatus('')
    }
  }, [image, text, fontSize, fontFamily, textColor, position, isEnabled, removeBackgroundAdvanced, showDebug])
  
  // Handle toggle
  const handleToggle = (enabled) => {
    setIsEnabled(enabled)
    if (enabled) {
      createTextBehindImageEffect()
    } else {
      setProcessedImage(null)
      setError(null)
      setProcessingStatus('')
    }
  }
  
  // Re-process when parameters change
  useEffect(() => {
    if (isEnabled && !isProcessing) {
      const debounceTimer = setTimeout(() => {
        createTextBehindImageEffect()
      }, 500)
      
      return () => clearTimeout(debounceTimer)
    }
  }, [isEnabled, createTextBehindImageEffect, isProcessing])
  
  // Handle canvas click for repositioning
  const handleCanvasClick = (e) => {
    if (!onPositionChange || isProcessing) return
    
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    
    onPositionChange({ x, y })
  }
  
  // Download functionality
  const handleDownload = () => {
    if (!processedImage) return
    
    const link = document.createElement('a')
    link.download = `text-behind-image-${Date.now()}.png`
    link.href = processedImage
    link.click()
  }
  
  // Retry processing
  const handleRetry = () => {
    if (isEnabled) {
      createTextBehindImageEffect()
    }
  }
  
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Switch
            id="text-behind-subject-robust"
            checked={isEnabled}
            onCheckedChange={handleToggle}
            disabled={!image || isProcessing}
          />
          <Label htmlFor="text-behind-subject-robust" className="text-sm font-medium">
            Text Behind Subject (Advanced)
          </Label>
          {isProcessing && <Loader2 className="h-4 w-4 animate-spin text-blue-500" />}
          {error && <AlertCircle className="h-4 w-4 text-red-500" />}
          {isEnabled && processedImage && !isProcessing && <CheckCircle className="h-4 w-4 text-green-500" />}
        </div>
        
        <div className="flex items-center space-x-2">
          {error && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleRetry}
              disabled={isProcessing}
            >
              <RefreshCw className="h-4 w-4 mr-1" />
              Retry
            </Button>
          )}
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowDebug(!showDebug)}
            disabled={!isEnabled}
          >
            {showDebug ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
          
          {isEnabled && processedImage && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownload}
              disabled={isProcessing}
            >
              <Download className="h-4 w-4 mr-1" />
              Download
            </Button>
          )}
        </div>
      </div>
      
      {processingStatus && (
        <div className="text-sm text-blue-600 bg-blue-50 p-3 rounded-lg border border-blue-200">
          <div className="flex items-center space-x-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>{processingStatus}</span>
          </div>
        </div>
      )}
      
      {error && (
        <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg border border-red-200">
          <div className="flex items-center space-x-2">
            <AlertCircle className="h-4 w-4" />
            <span>{error}</span>
          </div>
        </div>
      )}
      
      {isEnabled && (
        <div className="space-y-4">
          <div className="relative">
            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              className="max-w-full h-auto border-2 border-gray-200 rounded-lg cursor-crosshair shadow-lg hover:border-blue-300 transition-colors"
              style={{ maxHeight: '500px' }}
            />
            {isProcessing && (
              <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center rounded-lg">
                <div className="text-white text-center p-4 bg-black bg-opacity-75 rounded-lg">
                  <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
                  <p className="font-medium">Processing Image</p>
                  <p className="text-sm opacity-75">{processingStatus}</p>
                </div>
              </div>
            )}
          </div>
          
          {showDebug && (
            <div className="border-2 border-yellow-200 rounded-lg p-2">
              <Label className="text-xs font-medium text-yellow-700 mb-2 block">
                Debug: Subject Mask
              </Label>
              <canvas
                ref={debugCanvasRef}
                className="max-w-full h-auto border border-yellow-300 rounded"
                style={{ maxHeight: '200px' }}
              />
            </div>
          )}
          
          {!isProcessing && (
            <div className="text-xs text-gray-500 text-center">
              Click anywhere on the image to reposition the text
            </div>
          )}
        </div>
      )}
    </div>
  )
}

