import { useState, useRef, useEffect, useCallback } from 'react'
import { Button } from './ui/button'
import { Switch } from './ui/switch'
import { Label } from './ui/label'
import { Loader2, Download, AlertCircle, CheckCircle, RefreshCw } from 'lucide-react'

export function FixedTextBehindImage({ 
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
  
  const canvasRef = useRef(null)
  const hiddenCanvasRef = useRef(null)
  
  // Simple but effective background removal using color similarity
  const removeBackground = useCallback((imageElement) => {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      canvas.width = imageElement.width
      canvas.height = imageElement.height
      
      // Draw the image
      ctx.drawImage(imageElement, 0, 0)
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const data = imageData.data
      
      // Sample background colors from corners
      const corners = [
        [0, 0], // top-left
        [canvas.width - 1, 0], // top-right
        [0, canvas.height - 1], // bottom-left
        [canvas.width - 1, canvas.height - 1] // bottom-right
      ]
      
      const backgroundColors = corners.map(([x, y]) => {
        const idx = (y * canvas.width + x) * 4
        return [data[idx], data[idx + 1], data[idx + 2]]
      })
      
      // Create mask based on color similarity to background
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i]
        const g = data[i + 1]
        const b = data[i + 2]
        
        // Check similarity to any background color
        let isBackground = false
        for (const [br, bg, bb] of backgroundColors) {
          const diff = Math.sqrt(
            Math.pow(r - br, 2) + 
            Math.pow(g - bg, 2) + 
            Math.pow(b - bb, 2)
          )
          
          if (diff < 80) { // Threshold for background detection
            isBackground = true
            break
          }
        }
        
        // Also check distance from center (subject likely in center)
        const x = ((i / 4) % canvas.width)
        const y = Math.floor((i / 4) / canvas.width)
        const centerX = canvas.width / 2
        const centerY = canvas.height / 2
        const distanceFromCenter = Math.sqrt(
          Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2)
        )
        const maxDistance = Math.sqrt(centerX * centerX + centerY * centerY)
        const centerBias = 1 - (distanceFromCenter / maxDistance)
        
        // Combine color similarity with center bias
        if (isBackground && centerBias < 0.6) {
          data[i + 3] = 0 // Make transparent
        }
      }
      
      ctx.putImageData(imageData, 0, 0)
      resolve(canvas)
    })
  }, [])
  
  // Create the text behind image effect
  const createTextBehindImage = useCallback(async () => {
    if (!image || !text || !isEnabled) return
    
    setIsProcessing(true)
    setProcessingStatus('Processing image...')
    setError(null)
    
    try {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      
      img.onload = async () => {
        const canvas = canvasRef.current
        const ctx = canvas.getContext('2d')
        
        canvas.width = img.width
        canvas.height = img.height
        
        // Step 1: Create background with text
        setProcessingStatus('Rendering text layer...')
        
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        
        // Draw original image as base
        ctx.drawImage(img, 0, 0)
        
        // Create text layer
        const textCanvas = document.createElement('canvas')
        const textCtx = textCanvas.getContext('2d')
        textCanvas.width = canvas.width
        textCanvas.height = canvas.height
        
        // Configure text
        const scaledFontSize = (fontSize / 100) * Math.min(canvas.width, canvas.height) * 0.2
        textCtx.font = `bold ${scaledFontSize}px ${fontFamily}`
        textCtx.fillStyle = textColor
        textCtx.textAlign = 'center'
        textCtx.textBaseline = 'middle'
        
        // Draw text
        const textX = (position.x / 100) * canvas.width
        const textY = (position.y / 100) * canvas.height
        textCtx.fillText(text, textX, textY)
        
        // Step 2: Remove background to create subject mask
        setProcessingStatus('Creating subject mask...')
        const subjectMask = await removeBackground(img)
        
        // Step 3: Composite layers for text behind effect
        setProcessingStatus('Compositing final image...')
        
        // Draw text layer behind everything
        ctx.globalCompositeOperation = 'source-over'
        ctx.drawImage(textCanvas, 0, 0)
        
        // Draw subject mask on top to hide text behind subject
        ctx.globalCompositeOperation = 'source-over'
        ctx.drawImage(subjectMask, 0, 0)
        
        setProcessedImage(canvas.toDataURL())
        setProcessingStatus('Complete!')
        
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
  }, [image, text, fontSize, fontFamily, textColor, position, isEnabled, removeBackground])
  
  // Handle toggle
  const handleToggle = (enabled) => {
    setIsEnabled(enabled)
    if (enabled) {
      createTextBehindImage()
    }
  }
  
  // Re-process when parameters change
  useEffect(() => {
    if (isEnabled) {
      createTextBehindImage()
    }
  }, [isEnabled, createTextBehindImage])
  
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
    link.download = 'text-behind-image.png'
    link.href = processedImage
    link.click()
  }
  
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Switch
            id="text-behind-subject"
            checked={isEnabled}
            onCheckedChange={handleToggle}
            disabled={!image || isProcessing}
          />
          <Label htmlFor="text-behind-subject" className="text-sm font-medium">
            Text Behind Subject
          </Label>
          {isProcessing && <Loader2 className="h-4 w-4 animate-spin" />}
          {error && <AlertCircle className="h-4 w-4 text-red-500" />}
          {isEnabled && processedImage && !isProcessing && <CheckCircle className="h-4 w-4 text-green-500" />}
        </div>
        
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
      
      {processingStatus && (
        <div className="text-sm text-blue-600 bg-blue-50 p-2 rounded">
          {processingStatus}
        </div>
      )}
      
      {error && (
        <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
          {error}
        </div>
      )}
      
      {isEnabled && (
        <div className="relative">
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            className="max-w-full h-auto border rounded cursor-crosshair shadow-lg"
            style={{ maxHeight: '500px' }}
          />
          {isProcessing && (
            <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center rounded">
              <div className="text-white text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
                <p className="font-medium">Processing Image</p>
                <p className="text-sm opacity-75">{processingStatus}</p>
              </div>
            </div>
          )}
        </div>
      )}
      
      {/* Hidden canvas for processing */}
      <canvas ref={hiddenCanvasRef} style={{ display: 'none' }} />
    </div>
  )
}

