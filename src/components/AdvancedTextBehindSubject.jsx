import { useState, useRef, useEffect, useCallback } from 'react'
import { Button } from './ui/button'
import { Switch } from './ui/switch'
import { Label } from './ui/label'
import { Loader2, Download, AlertCircle, CheckCircle } from 'lucide-react'

export function AdvancedTextBehindSubject({ 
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
  const [processingMethod, setProcessingMethod] = useState('ai')
  
  const canvasRef = useRef(null)
  const previewCanvasRef = useRef(null)
  const maskCanvasRef = useRef(null)
  
  // Advanced subject segmentation using multiple methods
  const createSubjectMask = useCallback(async (imageElement) => {
    setIsProcessing(true)
    setError(null)
    
    try {
      // Method 1: Try AI-powered background removal
      if (processingMethod === 'ai') {
        try {
          const { removeBackground } = await import('@imgly/background-removal')
          const blob = await removeBackground(imageElement, {
            model: 'isnet',
            output: {
              format: 'image/png',
              quality: 1.0
            }
          })
          
          const maskImage = new Image()
          maskImage.crossOrigin = 'anonymous'
          
          return new Promise((resolve) => {
            maskImage.onload = () => {
              const canvas = document.createElement('canvas')
              const ctx = canvas.getContext('2d')
              canvas.width = imageElement.width
              canvas.height = imageElement.height
              
              ctx.drawImage(maskImage, 0, 0, canvas.width, canvas.height)
              const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
              
              // Convert to binary mask based on alpha channel
              for (let i = 0; i < imageData.data.length; i += 4) {
                const alpha = imageData.data[i + 3]
                if (alpha > 128) {
                  // Subject pixel - keep as white
                  imageData.data[i] = 255     // R
                  imageData.data[i + 1] = 255 // G
                  imageData.data[i + 2] = 255 // B
                  imageData.data[i + 3] = 255 // A
                } else {
                  // Background pixel - make transparent
                  imageData.data[i] = 0       // R
                  imageData.data[i + 1] = 0   // G
                  imageData.data[i + 2] = 0   // B
                  imageData.data[i + 3] = 0   // A
                }
              }
              
              ctx.putImageData(imageData, 0, 0)
              resolve(canvas)
            }
            maskImage.src = URL.createObjectURL(blob)
          })
        } catch (aiError) {
          console.warn('AI background removal failed:', aiError)
          setProcessingMethod('edge')
          return createAdvancedEdgeMask(imageElement)
        }
      }
      
      // Method 2: Advanced edge detection
      if (processingMethod === 'edge') {
        return createAdvancedEdgeMask(imageElement)
      }
      
      // Method 3: Center-focused mask
      return createCenterFocusedMask(imageElement)
      
    } catch (error) {
      console.error('Mask creation failed:', error)
      setError('Failed to create subject mask. Using fallback method.')
      return createCenterFocusedMask(imageElement)
    } finally {
      setIsProcessing(false)
    }
  }, [processingMethod])
  
  // Advanced edge detection with multiple passes
  const createAdvancedEdgeMask = (imageElement) => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    canvas.width = imageElement.width
    canvas.height = imageElement.height
    
    ctx.drawImage(imageElement, 0, 0)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data
    
    // Convert to grayscale
    for (let i = 0; i < data.length; i += 4) {
      const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114
      data[i] = gray
      data[i + 1] = gray
      data[i + 2] = gray
    }
    
    // Apply Gaussian blur
    const blurredData = applyGaussianBlur(data, canvas.width, canvas.height)
    
    // Sobel edge detection
    const edges = applySobelEdgeDetection(blurredData, canvas.width, canvas.height)
    
    // Create mask from edges with morphological operations
    const mask = createMaskFromEdges(edges, canvas.width, canvas.height)
    
    // Apply mask to canvas
    for (let i = 0; i < data.length; i += 4) {
      const maskValue = mask[i / 4]
      if (maskValue > 128) {
        data[i] = 255     // R
        data[i + 1] = 255 // G
        data[i + 2] = 255 // B
        data[i + 3] = 255 // A
      } else {
        data[i] = 0       // R
        data[i + 1] = 0   // G
        data[i + 2] = 0   // B
        data[i + 3] = 0   // A
      }
    }
    
    ctx.putImageData(imageData, 0, 0)
    return canvas
  }
  
  // Center-focused mask for fallback
  const createCenterFocusedMask = (imageElement) => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    canvas.width = imageElement.width
    canvas.height = imageElement.height
    
    const centerX = canvas.width / 2
    const centerY = canvas.height / 2
    const maxRadius = Math.min(canvas.width, canvas.height) * 0.4
    
    // Create radial gradient mask
    const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, maxRadius)
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)')
    gradient.addColorStop(0.7, 'rgba(255, 255, 255, 0.8)')
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')
    
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    
    return canvas
  }
  
  // Helper functions for image processing
  const applyGaussianBlur = (data, width, height) => {
    const kernel = [
      [1, 2, 1],
      [2, 4, 2],
      [1, 2, 1]
    ]
    const kernelSum = 16
    const result = new Uint8ClampedArray(data.length)
    
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        let sum = 0
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const idx = ((y + ky) * width + (x + kx)) * 4
            sum += data[idx] * kernel[ky + 1][kx + 1]
          }
        }
        const idx = (y * width + x) * 4
        result[idx] = sum / kernelSum
        result[idx + 1] = sum / kernelSum
        result[idx + 2] = sum / kernelSum
        result[idx + 3] = data[idx + 3]
      }
    }
    
    return result
  }
  
  const applySobelEdgeDetection = (data, width, height) => {
    const sobelX = [
      [-1, 0, 1],
      [-2, 0, 2],
      [-1, 0, 1]
    ]
    const sobelY = [
      [-1, -2, -1],
      [0, 0, 0],
      [1, 2, 1]
    ]
    
    const edges = new Uint8ClampedArray(width * height)
    
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        let gx = 0, gy = 0
        
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const idx = ((y + ky) * width + (x + kx)) * 4
            const pixel = data[idx]
            gx += pixel * sobelX[ky + 1][kx + 1]
            gy += pixel * sobelY[ky + 1][kx + 1]
          }
        }
        
        const magnitude = Math.sqrt(gx * gx + gy * gy)
        edges[y * width + x] = Math.min(255, magnitude)
      }
    }
    
    return edges
  }
  
  const createMaskFromEdges = (edges, width, height) => {
    const mask = new Uint8ClampedArray(width * height)
    const threshold = 50
    
    // Threshold edges
    for (let i = 0; i < edges.length; i++) {
      mask[i] = edges[i] > threshold ? 255 : 0
    }
    
    // Morphological closing to fill gaps
    const structuringElement = [
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1]
    ]
    
    // Dilation followed by erosion
    const dilated = morphologicalDilation(mask, width, height, structuringElement)
    const closed = morphologicalErosion(dilated, width, height, structuringElement)
    
    // Flood fill from edges to identify background
    const background = floodFillFromEdges(closed, width, height)
    
    // Invert to get subject mask
    for (let i = 0; i < background.length; i++) {
      mask[i] = background[i] === 0 ? 255 : 0
    }
    
    return mask
  }
  
  const morphologicalDilation = (mask, width, height, kernel) => {
    const result = new Uint8ClampedArray(mask.length)
    const kernelSize = kernel.length
    const offset = Math.floor(kernelSize / 2)
    
    for (let y = offset; y < height - offset; y++) {
      for (let x = offset; x < width - offset; x++) {
        let maxVal = 0
        for (let ky = 0; ky < kernelSize; ky++) {
          for (let kx = 0; kx < kernelSize; kx++) {
            if (kernel[ky][kx]) {
              const idx = (y + ky - offset) * width + (x + kx - offset)
              maxVal = Math.max(maxVal, mask[idx])
            }
          }
        }
        result[y * width + x] = maxVal
      }
    }
    
    return result
  }
  
  const morphologicalErosion = (mask, width, height, kernel) => {
    const result = new Uint8ClampedArray(mask.length)
    const kernelSize = kernel.length
    const offset = Math.floor(kernelSize / 2)
    
    for (let y = offset; y < height - offset; y++) {
      for (let x = offset; x < width - offset; x++) {
        let minVal = 255
        for (let ky = 0; ky < kernelSize; ky++) {
          for (let kx = 0; kx < kernelSize; kx++) {
            if (kernel[ky][kx]) {
              const idx = (y + ky - offset) * width + (x + kx - offset)
              minVal = Math.min(minVal, mask[idx])
            }
          }
        }
        result[y * width + x] = minVal
      }
    }
    
    return result
  }
  
  const floodFillFromEdges = (mask, width, height) => {
    const result = new Uint8ClampedArray(mask.length)
    const visited = new Array(width * height).fill(false)
    const queue = []
    
    // Add edge pixels to queue
    for (let x = 0; x < width; x++) {
      queue.push([x, 0])
      queue.push([x, height - 1])
    }
    for (let y = 0; y < height; y++) {
      queue.push([0, y])
      queue.push([width - 1, y])
    }
    
    while (queue.length > 0) {
      const [x, y] = queue.shift()
      const idx = y * width + x
      
      if (x < 0 || x >= width || y < 0 || y >= height || visited[idx] || mask[idx] > 0) {
        continue
      }
      
      visited[idx] = true
      result[idx] = 255
      
      // Add neighbors
      queue.push([x + 1, y])
      queue.push([x - 1, y])
      queue.push([x, y + 1])
      queue.push([x, y - 1])
    }
    
    return result
  }
  
  // Render the final composite image
  const renderComposite = useCallback(() => {
    if (!image || !text || !isEnabled) return
    
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      canvas.width = img.width
      canvas.height = img.height
      
      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      
      // Draw background image
      ctx.drawImage(img, 0, 0)
      
      // Draw text behind subject
      if (subjectMask) {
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
        
        // Apply fade effect
        if (fadeDirection && fadeIntensity > 0) {
          const gradient = createTextGradient(textCtx, canvas.width, canvas.height, fadeDirection, fadeIntensity)
          textCtx.fillStyle = gradient
        }
        
        // Draw text
        const textX = (position.x / 100) * canvas.width
        const textY = (position.y / 100) * canvas.height
        textCtx.fillText(text, textX, textY)
        
        // Apply text behind subject effect
        ctx.globalCompositeOperation = 'source-over'
        ctx.drawImage(textCanvas, 0, 0)
        
        // Draw subject mask on top
        ctx.globalCompositeOperation = 'source-over'
        ctx.drawImage(subjectMask, 0, 0)
        
        // Reset composite operation
        ctx.globalCompositeOperation = 'source-over'
      }
    }
    img.src = image
  }, [image, text, isEnabled, subjectMask, fontSize, fontFamily, textColor, position, fadeDirection, fadeIntensity])
  
  const createTextGradient = (ctx, width, height, direction, intensity) => {
    let gradient
    const alpha = 1 - intensity
    
    switch (direction) {
      case 'right':
        gradient = ctx.createLinearGradient(0, 0, width, 0)
        gradient.addColorStop(0, textColor)
        gradient.addColorStop(1, textColor.replace('rgb', 'rgba').replace(')', `, ${alpha})`))
        break
      case 'left':
        gradient = ctx.createLinearGradient(width, 0, 0, 0)
        gradient.addColorStop(0, textColor)
        gradient.addColorStop(1, textColor.replace('rgb', 'rgba').replace(')', `, ${alpha})`))
        break
      case 'down':
        gradient = ctx.createLinearGradient(0, 0, 0, height)
        gradient.addColorStop(0, textColor)
        gradient.addColorStop(1, textColor.replace('rgb', 'rgba').replace(')', `, ${alpha})`))
        break
      case 'up':
        gradient = ctx.createLinearGradient(0, height, 0, 0)
        gradient.addColorStop(0, textColor)
        gradient.addColorStop(1, textColor.replace('rgb', 'rgba').replace(')', `, ${alpha})`))
        break
      default:
        return textColor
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
      renderComposite()
    }
  }, [isEnabled, subjectMask, renderComposite])
  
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
    link.href = canvas.toDataURL()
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
          {isEnabled && subjectMask && <CheckCircle className="h-4 w-4 text-green-500" />}
        </div>
        
        {isEnabled && (
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setProcessingMethod(processingMethod === 'ai' ? 'edge' : 'ai')}
              disabled={isProcessing}
            >
              Method: {processingMethod.toUpperCase()}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownload}
              disabled={!subjectMask}
            >
              <Download className="h-4 w-4 mr-1" />
              Download
            </Button>
          </div>
        )}
      </div>
      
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
            className="max-w-full h-auto border rounded cursor-crosshair"
            style={{ maxHeight: '500px' }}
          />
          {isProcessing && (
            <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center rounded">
              <div className="text-white text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
                <p>Processing image...</p>
                <p className="text-sm opacity-75">Method: {processingMethod.toUpperCase()}</p>
              </div>
            </div>
          )}
        </div>
      )}
      
      {/* Hidden canvases for processing */}
      <canvas ref={previewCanvasRef} style={{ display: 'none' }} />
      <canvas ref={maskCanvasRef} style={{ display: 'none' }} />
    </div>
  )
}

