import { useState, useRef, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Upload, Download, Wand2, Layers, Eye, EyeOff, Loader2, AlertCircle, CheckCircle, RefreshCw } from 'lucide-react'

export const TextBehindSubjectFixed = ({ 
  uploadedImage, 
  text, 
  fontSize, 
  fontFamily, 
  textColor, 
  textPosition, 
  fontEffect,
  fadeDirection,
  opacity,
  glowSize,
  gradientColors,
  showNotification,
  onImageProcessed 
}) => {
  const [removedBgImageUrl, setRemovedBgImageUrl] = useState(null)
  const [isProcessingBg, setIsProcessingBg] = useState(false)
  const [showOriginalSubject, setShowOriginalSubject] = useState(true)
  const [isImageSetupDone, setIsImageSetupDone] = useState(false)
  const [processingError, setProcessingError] = useState(null)
  const [processingMethod, setProcessingMethod] = useState('auto')
  const [retryCount, setRetryCount] = useState(0)
  
  const canvasRef = useRef(null)
  const previewCanvasRef = useRef(null)
  const workerRef = useRef(null)

  // Initialize background removal worker
  useEffect(() => {
    // Create a web worker for background processing if needed
    return () => {
      if (workerRef.current) {
        workerRef.current.terminate()
      }
    }
  }, [])

  // Enhanced background removal with multiple fallback methods
  const removeBackgroundEnhanced = useCallback(async (imageUrl) => {
    setIsProcessingBg(true)
    setIsImageSetupDone(false)
    setProcessingError(null)
    
    try {
      // Method 1: Try @imgly/background-removal with proper configuration
      if (processingMethod === 'auto' || processingMethod === 'imgly') {
        try {
          showNotification('🤖 Using AI background removal...', 'info')
          
          // Dynamic import with proper error handling
          const { removeBackground: removeBg, preload, Config } = await import('@imgly/background-removal')
          
          // Configure the library properly
          const config = new Config({
            publicPath: '/node_modules/@imgly/background-removal/dist/',
            debug: false,
            model: 'medium', // Use medium model for better compatibility
            output: {
              format: 'image/png',
              quality: 1.0
            }
          })
          
          // Preload the model
          await preload(config)
          
          // Process the image
          const imageBlob = await removeBg(imageUrl, config)
          const url = URL.createObjectURL(imageBlob)
          
          setRemovedBgImageUrl(url)
          setIsImageSetupDone(true)
          showNotification('✨ AI background removal successful! Text will now appear behind the subject.', 'success')
          if (onImageProcessed) onImageProcessed(true)
          return
          
        } catch (imglyError) {
          console.warn('IMGLY background removal failed:', imglyError)
          if (processingMethod === 'imgly') {
            throw imglyError
          }
          // Continue to fallback methods if auto mode
        }
      }
      
      // Method 2: Canvas-based edge detection fallback
      if (processingMethod === 'auto' || processingMethod === 'canvas') {
        try {
          showNotification('🎨 Using canvas-based background removal...', 'info')
          const processedUrl = await canvasBasedBackgroundRemoval(imageUrl)
          setRemovedBgImageUrl(processedUrl)
          setIsImageSetupDone(true)
          showNotification('🎨 Canvas background removal successful!', 'success')
          if (onImageProcessed) onImageProcessed(true)
          return
        } catch (canvasError) {
          console.warn('Canvas background removal failed:', canvasError)
          if (processingMethod === 'canvas') {
            throw canvasError
          }
        }
      }
      
      // Method 3: Simple mask-based approach
      if (processingMethod === 'auto' || processingMethod === 'mask') {
        try {
          showNotification('🎭 Using mask-based background removal...', 'info')
          const processedUrl = await maskBasedBackgroundRemoval(imageUrl)
          setRemovedBgImageUrl(processedUrl)
          setIsImageSetupDone(true)
          showNotification('🎭 Mask-based background removal successful!', 'success')
          if (onImageProcessed) onImageProcessed(true)
          return
        } catch (maskError) {
          console.warn('Mask background removal failed:', maskError)
          if (processingMethod === 'mask') {
            throw maskError
          }
        }
      }
      
      // If all methods fail, use original image with warning
      throw new Error('All background removal methods failed')
      
    } catch (error) {
      console.error('Background removal failed:', error)
      setProcessingError(error.message)
      
      // Fallback: Use original image but still enable text behind effect
      setRemovedBgImageUrl(null)
      setIsImageSetupDone(true)
      showNotification('⚠️ Background removal failed, using original image. Text effect may be limited.', 'warning')
      if (onImageProcessed) onImageProcessed(false)
    } finally {
      setIsProcessingBg(false)
    }
  }, [processingMethod, showNotification, onImageProcessed])

  // Canvas-based background removal using edge detection
  const canvasBasedBackgroundRemoval = async (imageUrl) => {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas')
          const ctx = canvas.getContext('2d')
          
          canvas.width = img.width
          canvas.height = img.height
          
          // Draw original image
          ctx.drawImage(img, 0, 0)
          
          // Get image data
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
          const data = imageData.data
          
          // Simple edge detection and background removal
          for (let i = 0; i < data.length; i += 4) {
            const r = data[i]
            const g = data[i + 1]
            const b = data[i + 2]
            
            // Simple background detection (adjust thresholds as needed)
            const brightness = (r + g + b) / 3
            const isBackground = brightness > 200 || brightness < 50
            
            if (isBackground) {
              data[i + 3] = 0 // Make transparent
            }
          }
          
          // Put processed data back
          ctx.putImageData(imageData, 0, 0)
          
          // Convert to blob and create URL
          canvas.toBlob((blob) => {
            const url = URL.createObjectURL(blob)
            resolve(url)
          }, 'image/png')
          
        } catch (error) {
          reject(error)
        }
      }
      
      img.onerror = () => reject(new Error('Failed to load image for canvas processing'))
      img.src = imageUrl
    })
  }

  // Mask-based background removal
  const maskBasedBackgroundRemoval = async (imageUrl) => {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas')
          const ctx = canvas.getContext('2d')
          
          canvas.width = img.width
          canvas.height = img.height
          
          // Draw original image
          ctx.drawImage(img, 0, 0)
          
          // Create a simple center-focused mask
          const centerX = canvas.width / 2
          const centerY = canvas.height / 2
          const maxRadius = Math.min(canvas.width, canvas.height) * 0.4
          
          // Get image data
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
          const data = imageData.data
          
          // Apply radial mask
          for (let y = 0; y < canvas.height; y++) {
            for (let x = 0; x < canvas.width; x++) {
              const index = (y * canvas.width + x) * 4
              const distance = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2)
              
              if (distance > maxRadius) {
                data[index + 3] = 0 // Make transparent
              }
            }
          }
          
          // Put processed data back
          ctx.putImageData(imageData, 0, 0)
          
          // Convert to blob and create URL
          canvas.toBlob((blob) => {
            const url = URL.createObjectURL(blob)
            resolve(url)
          }, 'image/png')
          
        } catch (error) {
          reject(error)
        }
      }
      
      img.onerror = () => reject(new Error('Failed to load image for mask processing'))
      img.src = imageUrl
    })
  }

  // Process image when uploaded
  useEffect(() => {
    if (uploadedImage) {
      removeBackgroundEnhanced(uploadedImage)
    }
  }, [uploadedImage, removeBackgroundEnhanced])

  // Apply font effects (enhanced version)
  const applyFontEffect = (ctx, text, x, y) => {
    ctx.font = `${fontSize}px ${fontFamily}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    
    // Save context
    ctx.save()
    
    switch (fontEffect) {
      case 'fading':
        applyFadingEffect(ctx, text, x, y)
        break
      case 'transparent':
        ctx.globalAlpha = opacity / 100
        ctx.fillStyle = textColor
        ctx.fillText(text, x, y)
        break
      case 'glass':
        applyGlassEffect(ctx, text, x, y)
        break
      case 'neon':
        applyNeonEffect(ctx, text, x, y)
        break
      case 'gradient':
        applyGradientEffect(ctx, text, x, y)
        break
      case '3d':
        apply3DEffect(ctx, text, x, y)
        break
      case 'chrome':
        applyChromeEffect(ctx, text, x, y)
        break
      default:
        ctx.fillStyle = textColor
        ctx.fillText(text, x, y)
    }
    
    // Restore context
    ctx.restore()
  }

  const applyFadingEffect = (ctx, text, x, y) => {
    const gradient = ctx.createLinearGradient(
      fadeDirection === 'left' ? x + 100 : fadeDirection === 'right' ? x - 100 : x,
      fadeDirection === 'up' ? y + 50 : fadeDirection === 'down' ? y - 50 : y,
      fadeDirection === 'left' ? x - 100 : fadeDirection === 'right' ? x + 100 : x,
      fadeDirection === 'up' ? y - 50 : fadeDirection === 'down' ? y + 50 : y
    )
    
    gradient.addColorStop(0, textColor)
    gradient.addColorStop(1, textColor + '00')
    
    ctx.fillStyle = gradient
    ctx.fillText(text, x, y)
  }

  const applyGlassEffect = (ctx, text, x, y) => {
    // Glass effect with transparency and subtle glow
    ctx.globalAlpha = 0.3
    ctx.fillStyle = textColor
    ctx.fillText(text, x, y)
    
    ctx.globalAlpha = 0.8
    ctx.strokeStyle = textColor
    ctx.lineWidth = 2
    ctx.strokeText(text, x, y)
  }

  const applyNeonEffect = (ctx, text, x, y) => {
    // Multiple glow layers for better neon effect
    ctx.shadowColor = textColor
    ctx.shadowBlur = glowSize * 2
    ctx.fillStyle = textColor
    ctx.fillText(text, x, y)
    
    ctx.shadowBlur = glowSize
    ctx.fillText(text, x, y)
    
    ctx.shadowBlur = 0
    ctx.fillStyle = '#ffffff'
    ctx.fillText(text, x, y)
  }

  const applyGradientEffect = (ctx, text, x, y) => {
    const gradient = ctx.createLinearGradient(x - 100, y, x + 100, y)
    gradientColors.forEach((color, index) => {
      gradient.addColorStop(index / (gradientColors.length - 1), color)
    })
    
    ctx.fillStyle = gradient
    ctx.fillText(text, x, y)
  }

  const apply3DEffect = (ctx, text, x, y) => {
    // Shadow layers for 3D effect
    for (let i = 5; i > 0; i--) {
      ctx.fillStyle = `rgba(0, 0, 0, ${0.1 * i})`
      ctx.fillText(text, x + i, y + i)
    }
    
    // Main text
    ctx.fillStyle = textColor
    ctx.fillText(text, x, y)
  }

  const applyChromeEffect = (ctx, text, x, y) => {
    // Chrome effect with gradient and highlights
    const gradient = ctx.createLinearGradient(x, y - fontSize/2, x, y + fontSize/2)
    gradient.addColorStop(0, '#ffffff')
    gradient.addColorStop(0.3, '#cccccc')
    gradient.addColorStop(0.7, '#999999')
    gradient.addColorStop(1, '#666666')
    
    ctx.fillStyle = gradient
    ctx.fillText(text, x, y)
    
    // Add highlight
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 1
    ctx.strokeText(text, x, y)
  }

  // Enhanced composite rendering with better layering
  const renderComposite = useCallback(() => {
    if (!uploadedImage || !previewCanvasRef.current) return

    const canvas = previewCanvasRef.current
    const ctx = canvas.getContext('2d')
    
    const bgImg = new Image()
    bgImg.crossOrigin = 'anonymous'
    
    bgImg.onload = () => {
      canvas.width = bgImg.width
      canvas.height = bgImg.height
      
      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      
      // Step 1: Draw background image
      ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height)
      
      // Step 2: Draw text behind the subject
      const x = (textPosition.x / 100) * canvas.width
      const y = (textPosition.y / 100) * canvas.height
      
      ctx.save()
      applyFontEffect(ctx, text, x, y)
      ctx.restore()
      
      // Step 3: Draw subject (removed background image) on top
      if (removedBgImageUrl && showOriginalSubject && isImageSetupDone) {
        const subjectImg = new Image()
        subjectImg.crossOrigin = 'anonymous'
        
        subjectImg.onload = () => {
          // This creates the text-behind-subject effect
          ctx.drawImage(subjectImg, 0, 0, canvas.width, canvas.height)
        }
        
        subjectImg.onerror = () => {
          console.warn('Failed to load processed subject image')
        }
        
        subjectImg.src = removedBgImageUrl
      }
    }
    
    bgImg.onerror = () => {
      console.error('Failed to load background image')
    }
    
    bgImg.src = uploadedImage
  }, [
    uploadedImage, 
    removedBgImageUrl, 
    text, 
    fontSize, 
    fontFamily, 
    textColor, 
    textPosition, 
    fontEffect,
    fadeDirection,
    opacity,
    glowSize,
    gradientColors,
    showOriginalSubject,
    isImageSetupDone
  ])

  // Update preview when parameters change
  useEffect(() => {
    if (isImageSetupDone) {
      renderComposite()
    }
  }, [renderComposite, isImageSetupDone])

  // Download the final composite image
  const downloadComposite = () => {
    if (!previewCanvasRef.current) {
      showNotification('No image to download', 'error')
      return
    }

    const canvas = previewCanvasRef.current
    const dataUrl = canvas.toDataURL('image/png', 1.0)
    const link = document.createElement('a')
    link.download = `pic-io-text-behind-subject-${Date.now()}.png`
    link.href = dataUrl
    link.click()
    
    showNotification('🎉 Your text-behind-subject masterpiece is ready!', 'success')
  }

  // Retry background removal with different method
  const retryBackgroundRemoval = (method) => {
    setRetryCount(prev => prev + 1)
    setProcessingMethod(method)
    if (uploadedImage) {
      removeBackgroundEnhanced(uploadedImage)
    }
  }

  return (
    <div className="space-y-4">
      {/* Background Processing Status */}
      {isProcessingBg && (
        <motion.div
          className="flex items-center space-x-3 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />
          <div className="flex-1">
            <span className="text-blue-400 text-sm">Processing background removal...</span>
            <div className="text-xs text-blue-300 mt-1">
              Method: {processingMethod} • Attempt: {retryCount + 1}
            </div>
          </div>
        </motion.div>
      )}

      {/* Error Display with Retry Options */}
      {processingError && !isProcessingBg && (
        <motion.div
          className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-start space-x-2">
            <AlertCircle className="h-4 w-4 text-red-400 mt-0.5" />
            <div className="flex-1">
              <h4 className="font-medium text-red-400 mb-1 text-sm">Background Removal Failed</h4>
              <p className="text-xs text-red-300 mb-2">{processingError}</p>
              <div className="flex space-x-2">
                <button
                  onClick={() => retryBackgroundRemoval('imgly')}
                  className="px-2 py-1 bg-red-500/20 text-red-300 rounded text-xs hover:bg-red-500/30 transition-colors"
                >
                  <RefreshCw className="h-3 w-3 inline mr-1" />
                  Retry AI
                </button>
                <button
                  onClick={() => retryBackgroundRemoval('canvas')}
                  className="px-2 py-1 bg-red-500/20 text-red-300 rounded text-xs hover:bg-red-500/30 transition-colors"
                >
                  Try Canvas
                </button>
                <button
                  onClick={() => retryBackgroundRemoval('mask')}
                  className="px-2 py-1 bg-red-500/20 text-red-300 rounded text-xs hover:bg-red-500/30 transition-colors"
                >
                  Try Mask
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Success Status */}
      {isImageSetupDone && !processingError && (
        <motion.div
          className="flex items-center space-x-3 p-3 bg-green-500/10 border border-green-500/20 rounded-lg"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <CheckCircle className="w-4 h-4 text-green-400" />
          <div>
            <span className="text-green-400 text-sm">Background processing complete!</span>
            <div className="text-xs text-green-300 mt-1">
              Method: {processingMethod} • Ready for text-behind-subject effect
            </div>
          </div>
        </motion.div>
      )}

      {/* Subject Visibility Toggle */}
      {removedBgImageUrl && isImageSetupDone && (
        <motion.div
          className="flex items-center justify-between p-3 bg-card rounded-lg border border-border/50"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center space-x-2">
            <Layers className="h-4 w-4 text-purple-400" />
            <div>
              <h4 className="font-medium text-sm">Subject Layer</h4>
              <p className="text-xs text-muted-foreground">Toggle to see text behind effect</p>
            </div>
          </div>
          <motion.button
            onClick={() => setShowOriginalSubject(!showOriginalSubject)}
            className={`flex items-center space-x-2 px-3 py-1 rounded-lg transition-colors text-xs ${
              showOriginalSubject 
                ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                : 'bg-gray-500/20 text-gray-400 border border-gray-500/30'
            }`}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            {showOriginalSubject ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            <span>{showOriginalSubject ? 'Visible' : 'Hidden'}</span>
          </motion.button>
        </motion.div>
      )}

      {/* Preview Canvas */}
      <div className="relative">
        <canvas
          ref={previewCanvasRef}
          className="max-w-full h-auto rounded-lg border border-border/50"
          style={{ maxHeight: '60vh', width: '100%', objectFit: 'contain' }}
        />
        
        {/* Download Button Overlay */}
        {uploadedImage && isImageSetupDone && (
          <motion.button
            onClick={downloadComposite}
            className="absolute top-2 right-2 px-3 py-1 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg flex items-center space-x-1 shadow-lg text-sm"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <Download className="h-3 w-3" />
            <span>Download</span>
          </motion.button>
        )}
      </div>

      {/* Instructions */}
      {isImageSetupDone && (
        <motion.div
          className="p-3 bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/20 rounded-lg"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <div className="flex items-start space-x-2">
            <Wand2 className="h-4 w-4 text-purple-400 mt-0.5" />
            <div>
              <h4 className="font-medium text-purple-400 mb-1 text-sm">Text Behind Subject Magic ✨</h4>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>• Background automatically processed using advanced algorithms</li>
                <li>• Text is placed behind the main subject for depth effect</li>
                <li>• Toggle subject visibility to see the layering effect</li>
                <li>• Use fading effects for more realistic depth perception</li>
                <li>• Multiple processing methods ensure compatibility</li>
              </ul>
            </div>
          </div>
        </motion.div>
      )}

      {/* Hidden canvas for final export */}
      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </div>
  )
}

export default TextBehindSubjectFixed

