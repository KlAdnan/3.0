import { useState, useRef, useEffect, useCallback } from 'react'
import { Button } from './ui/button'
import { Switch } from './ui/switch'
import { Label } from './ui/label'
import { Loader2, Download, AlertCircle, CheckCircle, RefreshCw } from 'lucide-react'

export function CoreTextBehindImage({ 
  image, 
  text, 
  fontSize, 
  fontFamily, 
  textColor, 
  position, 
  onPositionChange,
  fadeDirection,
  fadeIntensity = 0.7
}) {
  const [isEnabled, setIsEnabled] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [processedImage, setProcessedImage] = useState(null)
  const [subjectMask, setSubjectMask] = useState(null)
  const [error, setError] = useState(null)
  const [processingStatus, setProcessingStatus] = useState('')
  
  const canvasRef = useRef(null)
  const backgroundCanvasRef = useRef(null)
  const textCanvasRef = useRef(null)
  const maskCanvasRef = useRef(null)
  const finalCanvasRef = useRef(null)
  
  // Core function to create subject mask using multiple methods
  const createSubjectMask = useCallback(async (imageElement) => {
    setIsProcessing(true)
    setError(null)
    setProcessingStatus('Initializing background removal...')
    
    try {
      // Method 1: Try AI-powered background removal first
      try {
        setProcessingStatus('Using AI background removal...')
        const { removeBackground } = await import('@imgly/background-removal')
        
        const blob = await removeBackground(imageElement, {
          model: 'isnet',
          output: {
            format: 'image/png',
            quality: 1.0
          }
        })
        
        setProcessingStatus('Processing AI result...')
        const maskImage = new Image()
        maskImage.crossOrigin = 'anonymous'
        
        return new Promise((resolve) => {
          maskImage.onload = () => {
            const canvas = document.createElement('canvas')
            const ctx = canvas.getContext('2d')
            canvas.width = imageElement.width
            canvas.height = imageElement.height
            
            // Draw the AI-processed image
            ctx.drawImage(maskImage, 0, 0, canvas.width, canvas.height)
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
            
            // Create a clean binary mask from the AI result
            const maskCanvas = document.createElement('canvas')
            const maskCtx = maskCanvas.getContext('2d')
            maskCanvas.width = canvas.width
            maskCanvas.height = canvas.height
            
            // Draw original image on mask canvas
            maskCtx.drawImage(imageElement, 0, 0)
            
            // Apply the alpha mask from AI result
            const maskData = maskCtx.getImageData(0, 0, maskCanvas.width, maskCanvas.height)
            
            for (let i = 0; i < imageData.data.length; i += 4) {
              const alpha = imageData.data[i + 3]
              if (alpha > 128) {
                // Keep original pixel (subject)
                // maskData already has original image data
              } else {
                // Make transparent (background)
                maskData.data[i + 3] = 0
              }
            }
            
            maskCtx.putImageData(maskData, 0, 0)
            setProcessingStatus('AI processing complete!')
            resolve(maskCanvas)
          }
          
          maskImage.onerror = () => {
            console.warn('AI mask image failed to load')
            resolve(createFallbackMask(imageElement))
          }
          
          maskImage.src = URL.createObjectURL(blob)
        })
        
      } catch (aiError) {
        console.warn('AI background removal failed:', aiError)
        setProcessingStatus('AI failed, using fallback method...')
        return createFallbackMask(imageElement)
      }
      
    } catch (error) {
      console.error('All mask creation methods failed:', error)
      setError('Failed to create subject mask. Please try a different image.')
      return createSimpleMask(imageElement)
    } finally {
      setIsProcessing(false)
      setProcessingStatus('')
    }
  }, [])
  
  // Fallback mask using edge detection
  const createFallbackMask = (imageElement) => {
    setProcessingStatus('Creating edge-based mask...')
    
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    canvas.width = imageElement.width
    canvas.height = imageElement.height
    
    ctx.drawImage(imageElement, 0, 0)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data
    
    // Convert to grayscale and apply edge detection
    const edges = detectEdges(data, canvas.width, canvas.height)
    
    // Create mask from edges with center bias
    const mask = createMaskFromEdges(edges, canvas.width, canvas.height)
    
    // Apply mask to create subject cutout
    const resultCanvas = document.createElement('canvas')
    const resultCtx = resultCanvas.getContext('2d')
    resultCanvas.width = canvas.width
    resultCanvas.height = canvas.height
    
    resultCtx.drawImage(imageElement, 0, 0)
    const resultData = resultCtx.getImageData(0, 0, resultCanvas.width, resultCanvas.height)
    
    for (let i = 0; i < resultData.data.length; i += 4) {
      const maskValue = mask[i / 4]
      if (maskValue < 128) {
        resultData.data[i + 3] = 0 // Make background transparent
      }
    }
    
    resultCtx.putImageData(resultData, 0, 0)
    return resultCanvas
  }
  
  // Simple center-focused mask as last resort
  const createSimpleMask = (imageElement) => {
    setProcessingStatus('Creating simple center mask...')
    
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    canvas.width = imageElement.width
    canvas.height = imageElement.height
    
    // Draw original image
    ctx.drawImage(imageElement, 0, 0)
    
    // Create a center-focused elliptical mask
    const centerX = canvas.width / 2
    const centerY = canvas.height / 2
    const radiusX = canvas.width * 0.3
    const radiusY = canvas.height * 0.4
    
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data
    
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const dx = (x - centerX) / radiusX
        const dy = (y - centerY) / radiusY
        const distance = Math.sqrt(dx * dx + dy * dy)
        
        const idx = (y * canvas.width + x) * 4
        
        if (distance > 1) {
          data[idx + 3] = 0 // Make background transparent
        } else if (distance > 0.7) {
          // Soft edge
          data[idx + 3] = Math.round(255 * (1 - distance) / 0.3)
        }
      }
    }
    
    ctx.putImageData(imageData, 0, 0)
    return canvas
  }
  
  // Edge detection algorithm
  const detectEdges = (data, width, height) => {
    const edges = new Uint8ClampedArray(width * height)
    
    // Sobel operators
    const sobelX = [-1, 0, 1, -2, 0, 2, -1, 0, 1]
    const sobelY = [-1, -2, -1, 0, 0, 0, 1, 2, 1]
    
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        let gx = 0, gy = 0
        
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const idx = ((y + ky) * width + (x + kx)) * 4
            const gray = data[idx] * 0.299 + data[idx + 1] * 0.587 + data[idx + 2] * 0.114
            const kernelIdx = (ky + 1) * 3 + (kx + 1)
            
            gx += gray * sobelX[kernelIdx]
            gy += gray * sobelY[kernelIdx]
          }
        }
        
        const magnitude = Math.sqrt(gx * gx + gy * gy)
        edges[y * width + x] = Math.min(255, magnitude)
      }
    }
    
    return edges
  }
  
  // Create mask from edge data with center bias
  const createMaskFromEdges = (edges, width, height) => {
    const mask = new Uint8ClampedArray(width * height)
    const centerX = width / 2
    const centerY = height / 2
    const maxDistance = Math.sqrt(centerX * centerX + centerY * centerY)
    
    // Threshold and apply center bias
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width + x
        const edge = edges[idx]
        
        // Distance from center (normalized)
        const dx = x - centerX
        const dy = y - centerY
        const distance = Math.sqrt(dx * dx + dy * dy) / maxDistance
        
        // Center bias: closer to center = more likely to be subject
        const centerBias = 1 - distance * 0.7
        
        // Combine edge detection with center bias
        const threshold = 50 + (distance * 100) // Higher threshold for edges
        const isSubject = edge < threshold && centerBias > 0.3
        
        mask[idx] = isSubject ? 255 : 0
      }
    }
    
    // Apply morphological operations to clean up the mask
    return cleanupMask(mask, width, height)
  }
  
  // Clean up mask with morphological operations
  const cleanupMask = (mask, width, height) => {
    const cleaned = new Uint8ClampedArray(mask.length)
    
    // Morphological closing (dilation followed by erosion)
    const kernel = [
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1]
    ]
    
    // Dilation
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        let maxVal = 0
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const idx = (y + ky) * width + (x + kx)
            maxVal = Math.max(maxVal, mask[idx])
          }
        }
        cleaned[y * width + x] = maxVal
      }
    }
    
    // Erosion
    const final = new Uint8ClampedArray(mask.length)
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        let minVal = 255
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const idx = (y + ky) * width + (x + kx)
            minVal = Math.min(minVal, cleaned[idx])
          }
        }
        final[y * width + x] = minVal
      }
    }
    
    return final
  }
  
  // Render the final composite with text behind subject
  const renderTextBehindImage = useCallback(() => {
    if (!image || !text || !isEnabled || !subjectMask) return
    
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      canvas.width = img.width
      canvas.height = img.height
      
      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      
      // Step 1: Draw original image as background
      ctx.drawImage(img, 0, 0)
      
      // Step 2: Draw text layer
      const textCanvas = document.createElement('canvas')
      const textCtx = textCanvas.getContext('2d')
      textCanvas.width = canvas.width
      textCanvas.height = canvas.height
      
      // Configure text styling
      const scaledFontSize = (fontSize / 100) * Math.min(canvas.width, canvas.height) * 0.15
      textCtx.font = `bold ${scaledFontSize}px ${fontFamily}`
      textCtx.fillStyle = textColor
      textCtx.textAlign = 'center'
      textCtx.textBaseline = 'middle'
      
      // Apply fade effect if specified
      if (fadeDirection && fadeIntensity > 0) {
        const gradient = createTextGradient(textCtx, canvas.width, canvas.height, fadeDirection, fadeIntensity)
        if (gradient) textCtx.fillStyle = gradient
      }
      
      // Draw text at specified position
      const textX = (position.x / 100) * canvas.width
      const textY = (position.y / 100) * canvas.height
      textCtx.fillText(text, textX, textY)
      
      // Step 3: Composite text behind subject
      ctx.globalCompositeOperation = 'source-over'
      ctx.drawImage(textCanvas, 0, 0)
      
      // Step 4: Draw subject mask on top to create "behind" effect
      ctx.globalCompositeOperation = 'source-over'
      ctx.drawImage(subjectMask, 0, 0)
      
      // Reset composite operation
      ctx.globalCompositeOperation = 'source-over'
    }
    
    img.src = image
  }, [image, text, isEnabled, subjectMask, fontSize, fontFamily, textColor, position, fadeDirection, fadeIntensity])
  
  // Create text gradient for fade effects
  const createTextGradient = (ctx, width, height, direction, intensity) => {
    let gradient
    const alpha = 1 - intensity
    
    // Parse color to add alpha
    let baseColor = textColor
    if (textColor.startsWith('#')) {
      const r = parseInt(textColor.slice(1, 3), 16)
      const g = parseInt(textColor.slice(3, 5), 16)
      const b = parseInt(textColor.slice(5, 7), 16)
      baseColor = `rgb(${r}, ${g}, ${b})`
    }
    
    const fadeColor = baseColor.replace('rgb', 'rgba').replace(')', `, ${alpha})`)
    
    switch (direction) {
      case 'right':
        gradient = ctx.createLinearGradient(0, 0, width, 0)
        gradient.addColorStop(0, baseColor)
        gradient.addColorStop(1, fadeColor)
        break
      case 'left':
        gradient = ctx.createLinearGradient(width, 0, 0, 0)
        gradient.addColorStop(0, baseColor)
        gradient.addColorStop(1, fadeColor)
        break
      case 'down':
        gradient = ctx.createLinearGradient(0, 0, 0, height)
        gradient.addColorStop(0, baseColor)
        gradient.addColorStop(1, fadeColor)
        break
      case 'up':
        gradient = ctx.createLinearGradient(0, height, 0, 0)
        gradient.addColorStop(0, baseColor)
        gradient.addColorStop(1, fadeColor)
        break
      default:
        return null
    }
    
    return gradient
  }
  
  // Handle enabling/disabling the effect
  const handleToggle = async (enabled) => {
    setIsEnabled(enabled)
    
    if (enabled && image && !subjectMask) {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = async () => {
        const mask = await createSubjectMask(img)
        setSubjectMask(mask)
      }
      img.src = image
    }
  }
  
  // Re-render when dependencies change
  useEffect(() => {
    if (isEnabled && subjectMask) {
      renderTextBehindImage()
    }
  }, [isEnabled, subjectMask, renderTextBehindImage])
  
  // Handle canvas click for repositioning
  const handleCanvasClick = (e) => {
    if (!onPositionChange) return
    
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    
    onPositionChange({ x, y })
  }
  
  // Download functionality
  const handleDownload = () => {
    const canvas = canvasRef.current
    const link = document.createElement('a')
    link.download = 'text-behind-image.png'
    link.href = canvas.toDataURL('image/png', 1.0)
    link.click()
  }
  
  // Retry processing
  const handleRetry = async () => {
    if (image) {
      setSubjectMask(null)
      setError(null)
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = async () => {
        const mask = await createSubjectMask(img)
        setSubjectMask(mask)
      }
      img.src = image
    }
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
          {isEnabled && subjectMask && !isProcessing && <CheckCircle className="h-4 w-4 text-green-500" />}
        </div>
        
        {isEnabled && (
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
              onClick={handleDownload}
              disabled={!subjectMask || isProcessing}
            >
              <Download className="h-4 w-4 mr-1" />
              Download
            </Button>
          </div>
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
      
      {/* Hidden canvases for processing */}
      <canvas ref={backgroundCanvasRef} style={{ display: 'none' }} />
      <canvas ref={textCanvasRef} style={{ display: 'none' }} />
      <canvas ref={maskCanvasRef} style={{ display: 'none' }} />
      <canvas ref={finalCanvasRef} style={{ display: 'none' }} />
    </div>
  )
}

