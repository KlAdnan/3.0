import { useState, useRef, useEffect, useCallback } from 'react'
import { Button } from './ui/button'
import { Switch } from './ui/switch'
import { Label } from './ui/label'
import { Loader2, Download, AlertCircle, CheckCircle, RefreshCw, Eye, EyeOff } from 'lucide-react'
import TextBehindEffect from './TextBehindEffect.js'

export function AdvancedTextBehindImage({ 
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
  const effectEngineRef = useRef(null)
  
  // Initialize the effect engine
  useEffect(() => {
    if (!effectEngineRef.current) {
      effectEngineRef.current = new TextBehindEffect({
        tolerance: 35,
        edgeSmoothing: true,
        shadowEnabled: true,
        maxImageSize: 1920,
        removeBackground: true
      })
    }
  }, [])
  
  // Create the text behind image effect using the advanced engine
  const createTextBehindImageEffect = useCallback(async () => {
    if (!image || !text || !isEnabled || !effectEngineRef.current) return
    
    setIsProcessing(true)
    setProcessingStatus('Initializing advanced processing...')
    setError(null)
    
    try {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      
      img.onload = async () => {
        try {
          setProcessingStatus('Analyzing image structure...')
          
          // Prepare options for the effect engine
          const effectOptions = {
            removeBackground: true,
            tolerance: 35,
            edgeSmoothing: true,
            fontSize: fontSize,
            fontFamily: fontFamily,
            textColor: textColor,
            strokeColor: '#FFFFFF',
            strokeWidth: 2,
            shadowEnabled: true,
            shadowColor: 'rgba(0,0,0,0.6)',
            shadowBlur: 6,
            shadowOffsetX: 3,
            shadowOffsetY: 3
          }
          
          setProcessingStatus('Removing background with AI detection...')
          
          // Use the advanced effect engine
          const resultCanvas = await effectEngineRef.current.createEffect(
            img, 
            text, 
            effectOptions
          )
          
          setProcessingStatus('Compositing layers...')
          
          // Display the result
          if (canvasRef.current && resultCanvas) {
            const displayCtx = canvasRef.current.getContext('2d')
            canvasRef.current.width = resultCanvas.width
            canvasRef.current.height = resultCanvas.height
            displayCtx.drawImage(resultCanvas, 0, 0)
            
            setProcessedImage(resultCanvas.toDataURL('image/png', 0.9))
          }
          
          setProcessingStatus('Effect applied successfully!')
          
          setTimeout(() => {
            setProcessingStatus('')
            setIsProcessing(false)
          }, 1000)
          
        } catch (effectError) {
          console.error('Effect creation error:', effectError)
          setError('Failed to create text behind effect: ' + effectError.message)
          setIsProcessing(false)
          setProcessingStatus('')
        }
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
  }, [image, text, fontSize, fontFamily, textColor, isEnabled])
  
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
            id="text-behind-subject-advanced"
            checked={isEnabled}
            onCheckedChange={handleToggle}
            disabled={!image || isProcessing}
          />
          <Label htmlFor="text-behind-subject-advanced" className="text-sm font-medium">
            Text Behind Subject (AI-Powered)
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
                  <p className="font-medium">AI Processing</p>
                  <p className="text-sm opacity-75">{processingStatus}</p>
                </div>
              </div>
            )}
          </div>
          
          {showDebug && (
            <div className="border-2 border-yellow-200 rounded-lg p-2">
              <Label className="text-xs font-medium text-yellow-700 mb-2 block">
                Debug: Processing Info
              </Label>
              <div className="text-xs text-gray-600 space-y-1">
                <div>Engine: Advanced TextBehindEffect</div>
                <div>Background Removal: AI + Edge Detection</div>
                <div>Compositing: destination-over blending</div>
                <div>Font Size: Auto-calculated responsive</div>
              </div>
            </div>
          )}
          
          {!isProcessing && (
            <div className="text-xs text-gray-500 text-center">
              Click anywhere on the image to reposition the text • AI-powered background removal
            </div>
          )}
        </div>
      )}
    </div>
  )
}

