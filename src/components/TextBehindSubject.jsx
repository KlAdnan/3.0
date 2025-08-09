import { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Upload, Download, Wand2, Layers, Eye, EyeOff, Loader2 } from 'lucide-react'

export const TextBehindSubject = ({ 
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
  const canvasRef = useRef(null)
  const previewCanvasRef = useRef(null)

  // Background removal using @imgly/background-removal
  const removeBackground = async (imageUrl) => {
    setIsProcessingBg(true)
    setIsImageSetupDone(false)
    try {
      // Import the background removal library dynamically
      const { removeBackground: removeBg } = await import('@imgly/background-removal')
      
      const imageBlob = await removeBg(imageUrl)
      const url = URL.createObjectURL(imageBlob)
      setRemovedBgImageUrl(url)
      setIsImageSetupDone(true)
      showNotification('Background removed successfully! Text will now appear behind the subject. 🎉', 'success')
      if (onImageProcessed) onImageProcessed(true)
    } catch (error) {
      console.error('Background removal failed:', error)
      showNotification('Background removal failed. Using original image.', 'error')
      setRemovedBgImageUrl(null)
      setIsImageSetupDone(true)
      if (onImageProcessed) onImageProcessed(false)
    } finally {
      setIsProcessingBg(false)
    }
  }

  // Process image when uploaded
  useEffect(() => {
    if (uploadedImage) {
      removeBackground(uploadedImage)
    }
  }, [uploadedImage])

  // Apply font effects (reuse from FontEffects.jsx)
  const applyFontEffect = (ctx, text, x, y) => {
    ctx.font = `${fontSize}px ${fontFamily}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    
    switch (fontEffect) {
      case 'fading':
        applyFadingEffect(ctx, text, x, y)
        break
      case 'transparent':
        ctx.globalAlpha = opacity / 100
        ctx.fillStyle = textColor
        ctx.fillText(text, x, y)
        ctx.globalAlpha = 1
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
      default:
        ctx.fillStyle = textColor
        ctx.fillText(text, x, y)
    }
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
    ctx.globalAlpha = 1
  }

  const applyNeonEffect = (ctx, text, x, y) => {
    // Neon glow effect
    ctx.shadowColor = textColor
    ctx.shadowBlur = glowSize
    ctx.fillStyle = textColor
    ctx.fillText(text, x, y)
    
    // Reset shadow
    ctx.shadowColor = 'transparent'
    ctx.shadowBlur = 0
  }

  const applyGradientEffect = (ctx, text, x, y) => {
    const gradient = ctx.createLinearGradient(x - 100, y, x + 100, y)
    gradientColors.forEach((color, index) => {
      gradient.addColorStop(index / (gradientColors.length - 1), color)
    })
    
    ctx.fillStyle = gradient
    ctx.fillText(text, x, y)
  }

  // Render the composite image with text behind subject (FIXED IMPLEMENTATION)
  const renderComposite = () => {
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
      
      // Step 1: Draw background image FIRST
      ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height)
      
      // Step 2: Draw text BEHIND the subject (this is the key!)
      const x = (textPosition.x / 100) * canvas.width
      const y = (textPosition.y / 100) * canvas.height
      
      ctx.save()
      applyFontEffect(ctx, text, x, y)
      ctx.restore()
      
      // Step 3: Draw subject (removed background image) ON TOP to create the "behind" effect
      if (removedBgImageUrl && showOriginalSubject && isImageSetupDone) {
        const subjectImg = new Image()
        subjectImg.crossOrigin = 'anonymous'
        subjectImg.onload = () => {
          // This is what creates the text-behind-subject effect!
          // The subject is drawn OVER the text, making text appear behind
          ctx.drawImage(subjectImg, 0, 0, canvas.width, canvas.height)
        }
        subjectImg.src = removedBgImageUrl
      }
    }
    bgImg.src = uploadedImage
  }

  // Update preview when any parameter changes
  useEffect(() => {
    if (isImageSetupDone) {
      renderComposite()
    }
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
    
    showNotification('Your text-behind-subject masterpiece is ready! 🎉', 'success')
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
          <span className="text-blue-400 text-sm">Removing background for text-behind-subject effect...</span>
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
                <li>• Background automatically removed from your image</li>
                <li>• Text is placed behind the main subject</li>
                <li>• Toggle subject visibility to see the effect</li>
                <li>• Use fading effects for more realistic depth</li>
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

export default TextBehindSubject

