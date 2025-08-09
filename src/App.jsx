import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button.jsx'
import { Card, CardContent } from '@/components/ui/card.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Label } from '@/components/ui/label.jsx'
import { Slider } from '@/components/ui/slider.jsx'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx'
import { Switch } from '@/components/ui/switch.jsx'
import { Upload, Download, Palette, Type, Moon, Sun, Settings, Sparkles, Globe, Zap, Star, Heart, Wand2, Volume2, Sliders, Image as ImageIcon, Layers, Eye, EyeOff, Loader2 } from 'lucide-react'
import { FontLibrary, FontEffectPresets } from './components/FontLibrary.jsx'
import { FontEffects } from './components/FontEffects.jsx'
import { AnimatedBackground, FloatingElements } from './components/AnimatedBackground.jsx'
import { HoverCard, AnimatedButton, FloatingActionButton, ProgressiveLoader, NotificationToast, InteractiveSlider, AnimatedCounter } from './components/InteractiveElements.jsx'
import { CircularSlider, VolumeSlider } from './components/CircularSlider.jsx'
import { FontImporter } from './components/FontImporter.jsx'
import { ExportOptions } from './components/ExportOptions.jsx'
import { AdvancedTextBehindImage } from './components/AdvancedTextBehindImage.jsx'
import { SoundBarColorControl } from './components/SoundBarColorControl.jsx'
import './App.css'

function App() {
  const [isDarkMode, setIsDarkMode] = useState(true)
  const [uploadedImage, setUploadedImage] = useState(null)
  const [text, setText] = useState('AESTHETIC')
  const [fontSize, setFontSize] = useState(140)
  const [fontFamily, setFontFamily] = useState('Inter')
  const [fontEffect, setFontEffect] = useState('fading')
  const [fadeDirection, setFadeDirection] = useState('right')
  const [textPosition, setTextPosition] = useState({ x: 50, y: 50 })
  const [textColor, setTextColor] = useState('#ffffff')
  const [opacity, setOpacity] = useState(80)
  const [glowSize, setGlowSize] = useState(15)
  const [selectedFontCategory, setSelectedFontCategory] = useState('aesthetic')
  const [gradientColors, setGradientColors] = useState(['#667eea', '#764ba2', '#f093fb'])
  const [isProcessing, setIsProcessing] = useState(false)
  const [notification, setNotification] = useState({ show: false, message: '', type: 'success' })
  const [creationCount, setCreationCount] = useState(0)
  const [importedFonts, setImportedFonts] = useState([])
  const [showExportOptions, setShowExportOptions] = useState(false)
  
  // Text behind subject controls
  const [enableTextBehindSubject, setEnableTextBehindSubject] = useState(false)
  const [isBackgroundProcessed, setIsBackgroundProcessed] = useState(false)
  const [showAdvancedControls, setShowAdvancedControls] = useState(false)
  
  const canvasRef = useRef(null)
  const fileInputRef = useRef(null)

  // Initialize fonts on component mount
  useEffect(() => {
    FontLibrary.initializeAllFonts()
    // Set initial theme
    if (isDarkMode) {
      document.documentElement.classList.remove('light')
    } else {
      document.documentElement.classList.add('light')
    }
  }, [])

  // Show notification
  const showNotification = (message, type = 'success') => {
    setNotification({ show: true, message, type })
  }

  // Toggle dark mode with animation
  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode)
    if (!isDarkMode) {
      // Switching to dark mode - remove light class
      document.documentElement.classList.remove('light')
    } else {
      // Switching to light mode - add light class
      document.documentElement.classList.add('light')
    }
    showNotification(!isDarkMode ? 'Dark mode activated' : 'Light mode activated', 'info')
  }

  // Handle image upload with processing animation
  const handleImageUpload = (event) => {
    const file = event.target.files[0]
    if (file) {
      setIsProcessing(true)
      const reader = new FileReader()
      reader.onload = (e) => {
        setTimeout(() => {
          setUploadedImage(e.target.result)
          setIsProcessing(false)
          showNotification('Image uploaded successfully! 🎨', 'success')
          setCreationCount(prev => prev + 1)
        }, 1500) // Simulate processing time
      }
      reader.readAsDataURL(file)
    }
  }

  // Handle font import
  const handleFontImported = (fonts) => {
    setImportedFonts(prev => [...prev, ...fonts])
  }

  // Handle background processing completion
  const handleImageProcessed = (success) => {
    setIsBackgroundProcessed(success)
  }

  // Get fonts by category
  const getFontsByCategory = (category) => {
    const baseFonts = (() => {
      switch (category) {
        case 'english':
          return FontLibrary.english
        case 'indian':
          return FontLibrary.indian
        case 'aesthetic':
          return FontLibrary.aesthetic
        case 'trending':
          return FontLibrary.trending
        default:
          return FontLibrary.aesthetic
      }
    })()
    
    // Add imported fonts to the list
    return [...baseFonts, ...importedFonts]
  }

  // Render text on canvas with advanced effects (for basic mode)
  useEffect(() => {
    if (uploadedImage && canvasRef.current && !enableTextBehindSubject) {
      const canvas = canvasRef.current
      const ctx = canvas.getContext('2d')
      const img = new Image()
      
      img.onload = () => {
        // Maintain original image aspect ratio and size
        canvas.width = img.width
        canvas.height = img.height
        
        // Clear and draw image
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0, img.width, img.height)
        
        ctx.font = `${fontSize}px ${fontFamily}`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        
        const x = (textPosition.x / 100) * canvas.width
        const y = (textPosition.y / 100) * canvas.height
        
        switch (fontEffect) {
          case 'fading':
            FontEffects.applyFadingEffect(ctx, text, x, y, fontSize, textColor, fadeDirection)
            break
          case 'transparent':
            FontEffects.applyTransparentEffect(ctx, text, x, y, textColor, opacity / 100)
            break
          case 'glass':
            FontEffects.applyGlassEffect(ctx, text, x, y, fontSize, textColor)
            break
          case 'invisible':
            FontEffects.applyInvisibleEffect(ctx, text, x, y, textColor, 3)
            break
          case 'neon':
            FontEffects.applyNeonEffect(ctx, text, x, y, textColor, glowSize)
            break
          case '3d':
            FontEffects.apply3DEffect(ctx, text, x, y, textColor, 5)
            break
          case 'gradient':
            FontEffects.applyGradientEffect(ctx, text, x, y, gradientColors)
            break
          case 'chrome':
            FontEffects.applyChromeEffect(ctx, text, x, y, fontSize)
            break
          default:
            ctx.fillStyle = textColor
            ctx.fillText(text, x, y)
        }
      }
      
      img.src = uploadedImage
    }
  }, [uploadedImage, text, fontSize, fontFamily, fontEffect, fadeDirection, textPosition, textColor, opacity, glowSize, gradientColors, enableTextBehindSubject])

  // Download image with processing animation
  const downloadImage = () => {
    if (canvasRef.current && !enableTextBehindSubject) {
      setIsProcessing(true)
      setTimeout(() => {
        const link = document.createElement('a')
        link.download = `pic-io-creation-${Date.now()}.png`
        link.href = canvasRef.current.toDataURL('image/png', 1.0)
        link.click()
        setIsProcessing(false)
        showNotification('Your masterpiece is ready! 🎉', 'success')
        setCreationCount(prev => prev + 1)
      }, 1000)
    }
  }

  // Handle canvas click for text positioning
  const handleCanvasClick = (event) => {
    if (canvasRef.current && !enableTextBehindSubject) {
      const rect = canvasRef.current.getBoundingClientRect()
      const scaleX = canvasRef.current.width / rect.width
      const scaleY = canvasRef.current.height / rect.height
      
      const x = ((event.clientX - rect.left) * scaleX / canvasRef.current.width) * 100
      const y = ((event.clientY - rect.top) * scaleY / canvasRef.current.height) * 100
      
      setTextPosition({ x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) })
      showNotification('Text repositioned! ✨', 'info')
    }
  }

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2
      }
    }
  }

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        type: "spring",
        stiffness: 300,
        damping: 30
      }
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground relative overflow-hidden">
      {/* Animated Background */}
      <AnimatedBackground />
      <FloatingElements />
      
      {/* Loading Overlay */}
      <ProgressiveLoader isLoading={isProcessing} progress={75} />
      
      {/* Notification Toast */}
      <NotificationToast
        message={notification.message}
        type={notification.type}
        isVisible={notification.show}
        onClose={() => setNotification({ ...notification, show: false })}
      />

      {/* Header */}
      <motion.header 
        className="pic-io-header relative z-10"
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
      >
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <motion.div 
            className="flex items-center space-x-3"
            whileHover={{ scale: 1.05 }}
          >
            <motion.div 
              className="p-2 rounded-xl pic-io-glass"
              whileHover={{ rotate: 360 }}
              transition={{ duration: 0.5 }}
            >
              <ImageIcon className="h-6 w-6 text-white" />
            </motion.div>
            <div>
              <h1 className="text-xl font-bold pic-io-gradient-text">
                Pic.io
              </h1>
              <p className="text-xs pic-io-text-muted hidden md:block">Create stunning text effects</p>
            </div>
          </motion.div>
          
          <div className="flex items-center space-x-3">
            <motion.div
              className="hidden md:flex items-center space-x-2 text-sm pic-io-text-muted"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              <Star className="h-4 w-4 text-yellow-500" />
              <span>Creations: <AnimatedCounter value={creationCount} /></span>
            </motion.div>
            
            <AnimatedButton
              variant="secondary"
              onClick={toggleDarkMode}
              className="rounded-xl p-2"
              size="sm"
            >
              {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </AnimatedButton>
          </div>
        </div>
      </motion.header>

      {/* Main Content */}
      <motion.main 
        className="container mx-auto px-4 pb-8 relative z-10"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Hero Section */}
        <motion.section 
          className="py-6 text-center relative z-10"
          variants={itemVariants}
        >
          <motion.h2 
            className="text-2xl md:text-4xl font-bold mb-2"
            variants={itemVariants}
          >
            Create viral-worthy text effects
          </motion.h2>
          <motion.p 
            className="text-sm md:text-lg pic-io-text-muted mb-4 max-w-2xl mx-auto"
            variants={itemVariants}
          >
            Professional text-behind-image effects with advanced typography. 
            From subtle fades to bold statements - your creativity, amplified.
          </motion.p>
        </motion.section>

        {/* Split Layout - Controls and Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-[500px]">
          
          {/* Left Panel - Controls */}
          <motion.div 
            className="space-y-4 max-h-[80vh] overflow-y-auto pr-2"
            variants={itemVariants}
          >
            
            {/* Upload Section */}
            <HoverCard className="p-4 pic-io-card">
              <div className="flex items-center space-x-2 mb-3">
                <Upload className="h-4 w-4 pic-io-gradient-text" />
                <h3 className="font-semibold text-sm">Upload Canvas</h3>
              </div>
              
              <motion.div 
                className="pic-io-upload-zone h-24 flex items-center justify-center cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <motion.div
                  animate={{ y: [0, -5, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="text-center"
                >
                  <Upload className="h-6 w-6 mx-auto mb-1 pic-io-text-muted" />
                  <p className="text-xs pic-io-text-muted">
                    Drop image or click to browse
                  </p>
                </motion.div>
              </motion.div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </HoverCard>

            {/* Text Behind Subject Toggle */}
            <HoverCard className="p-4 pic-io-card">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Layers className="h-4 w-4 pic-io-gradient-text-secondary" />
                  <div>
                    <h3 className="font-semibold text-sm">Text Behind Subject</h3>
                    <p className="text-xs pic-io-text-muted">AI-powered background removal</p>
                  </div>
                </div>
                <Switch
                  checked={enableTextBehindSubject}
                  onCheckedChange={setEnableTextBehindSubject}
                  disabled={!uploadedImage}
                />
              </div>
            </HoverCard>

            {/* Text Controls */}
            <HoverCard className="p-4 pic-io-card">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <Sparkles className="h-4 w-4 pic-io-gradient-text-secondary" />
                  <h3 className="font-semibold text-sm">Text Settings</h3>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAdvancedControls(!showAdvancedControls)}
                  className="text-xs"
                >
                  {showAdvancedControls ? 'Simple' : 'Advanced'}
                </Button>
              </div>
              
              <div className="space-y-3">
                <div>
                  <Label className="text-xs font-medium mb-1 block">Your text</Label>
                  <Input
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Type something amazing..."
                    className="pic-io-input text-sm"
                  />
                </div>

                {/* Circular Slider for Font Size */}
                <div className="flex justify-center py-2">
                  <CircularSlider
                    value={fontSize}
                    onChange={setFontSize}
                    min={20}
                    max={300}
                    step={5}
                    size={100}
                    strokeWidth={10}
                    label="Font Size"
                    unit="px"
                    color="from-purple-500 to-pink-500"
                  />
                </div>

                {/* Font Categories - Compact */}
                <div>
                  <Label className="text-xs font-medium mb-2 block flex items-center">
                    <Globe className="h-3 w-3 mr-1" />
                    Font Collection
                  </Label>
                  <div className="grid grid-cols-2 gap-1">
                    {[
                      { id: 'aesthetic', label: '✨ Aesthetic' },
                      { id: 'trending', label: '🔥 Trending' },
                      { id: 'english', label: '🌍 Global' },
                      { id: 'indian', label: '🇮🇳 Indian' }
                    ].map((category) => (
                      <motion.button
                        key={category.id}
                        onClick={() => setSelectedFontCategory(category.id)}
                        className={`pic-io-tab text-xs py-1 px-2 ${selectedFontCategory === category.id ? 'pic-io-tab-active' : ''}`}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        {category.label}
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* Font Family */}
                <div>
                  <Label className="text-xs font-medium mb-1 block">Typography</Label>
                  <Select value={fontFamily} onValueChange={setFontFamily}>
                    <SelectTrigger className="pic-io-input text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="pic-io-glass-strong border-border/50 max-h-32">
                      {getFontsByCategory(selectedFontCategory).map((font) => (
                        <SelectItem key={font.name} value={font.name} className="hover:bg-white/10 text-xs">
                          <div className="flex flex-col">
                            <span style={{ fontFamily: font.family }} className="font-medium">
                              {font.name}
                            </span>
                            <span className="text-xs pic-io-text-muted">{font.category}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Font Effects */}
                <div>
                  <Label className="text-xs font-medium mb-1 block">Visual Effects</Label>
                  <Select value={fontEffect} onValueChange={setFontEffect}>
                    <SelectTrigger className="pic-io-input text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="pic-io-glass-strong border-border/50">
                      <SelectItem value="fading" className="text-xs">🌅 Fading Edge</SelectItem>
                      <SelectItem value="transparent" className="text-xs">👻 Ghost Mode</SelectItem>
                      <SelectItem value="glass" className="text-xs">🔮 Glass Morph</SelectItem>
                      <SelectItem value="invisible" className="text-xs">⚪ Outline Only</SelectItem>
                      <SelectItem value="neon" className="text-xs">⚡ Neon Glow</SelectItem>
                      <SelectItem value="3d" className="text-xs">📦 3D Depth</SelectItem>
                      <SelectItem value="gradient" className="text-xs">🌈 Color Flow</SelectItem>
                      <SelectItem value="chrome" className="text-xs">✨ Chrome Shine</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Advanced Controls */}
                <AnimatePresence>
                  {showAdvancedControls && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="space-y-3"
                    >
                      {/* Dynamic Controls */}
                      {fontEffect === 'fading' && (
                        <div>
                          <Label className="text-xs font-medium mb-1 block">Fade Direction</Label>
                          <Select value={fadeDirection} onValueChange={setFadeDirection}>
                            <SelectTrigger className="pic-io-input text-sm">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="pic-io-glass-strong border-border/50">
                              <SelectItem value="right" className="text-xs">→ Fade Right</SelectItem>
                              <SelectItem value="left" className="text-xs">← Fade Left</SelectItem>
                              <SelectItem value="down" className="text-xs">↓ Fade Down</SelectItem>
                              <SelectItem value="up" className="text-xs">↑ Fade Up</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      )}

                      {fontEffect === 'transparent' && (
                        <div className="flex justify-center py-2">
                          <VolumeSlider
                            value={opacity}
                            onChange={setOpacity}
                            label="Transparency"
                          />
                        </div>
                      )}

                      {fontEffect === 'neon' && (
                        <div className="flex justify-center py-2">
                          <CircularSlider
                            value={glowSize}
                            onChange={setGlowSize}
                            min={5}
                            max={30}
                            step={1}
                            size={80}
                            strokeWidth={8}
                            label="Glow"
                            unit="px"
                            color="from-cyan-500 to-blue-500"
                            icon={Zap}
                          />
                        </div>
                      )}

                      {/* Color Picker */}
                      <div>
                        <Label className="text-xs font-medium mb-1 block">Color Palette</Label>
                        <div className="flex justify-center py-2">
                          <SoundBarColorControl
                            value={textColor}
                            onChange={setTextColor}
                            label="Sound Bar Color Control"
                          />
                        </div>
                      </div>

                      {/* Position Controls */}
                      {!enableTextBehindSubject && (
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label className="text-xs font-medium mb-1 block">
                              X • <AnimatedCounter value={Math.round(textPosition.x)} />%
                            </Label>
                            <InteractiveSlider
                              value={[textPosition.x]}
                              onChange={(value) => setTextPosition(prev => ({ ...prev, x: value[0] }))}
                              max={100}
                              min={0}
                              step={1}
                            />
                          </div>
                          <div>
                            <Label className="text-xs font-medium mb-1 block">
                              Y • <AnimatedCounter value={Math.round(textPosition.y)} />%
                            </Label>
                            <InteractiveSlider
                              value={[textPosition.y]}
                              onChange={(value) => setTextPosition(prev => ({ ...prev, y: value[0] }))}
                              max={100}
                              min={0}
                              step={1}
                            />
                          </div>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </HoverCard>

            {/* Font Import - Collapsible */}
            <AnimatePresence>
              {showAdvancedControls && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <HoverCard className="p-4 pic-io-card">
                    <FontImporter 
                      onFontImported={handleFontImported}
                      showNotification={showNotification}
                    />
                  </HoverCard>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Right Panel - Live Preview */}
          <motion.div 
            className="lg:sticky lg:top-8 lg:h-fit"
            variants={itemVariants}
          >
            <HoverCard className="p-4 pic-io-card">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-sm">Live Preview</h3>
                  <p className="text-xs pic-io-text-muted">
                    {enableTextBehindSubject ? 'AI text-behind-subject effects' : 'Click anywhere to position text'}
                  </p>
                </div>
                <div className="flex space-x-2">
                  <AnimatedButton 
                    onClick={() => setShowExportOptions(!showExportOptions)}
                    variant="secondary"
                    size="sm"
                  >
                    <Settings className="h-3 w-3" />
                  </AnimatedButton>
                  <AnimatedButton 
                    onClick={downloadImage} 
                    disabled={!uploadedImage}
                    size="sm"
                  >
                    <Download className="h-3 w-3 mr-1" />
                    Export
                  </AnimatedButton>
                </div>
              </div>
              
              <motion.div 
                className="rounded-xl overflow-hidden bg-gradient-to-br from-gray-900 to-black border border-border/50 min-h-[300px] md:min-h-[400px]"
                whileHover={{ scale: 1.01 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              >
                {uploadedImage ? (
                  <div className="relative">
                    {enableTextBehindSubject ? (
                      <AdvancedTextBehindImage
                        image={uploadedImage}
                        text={text}
                        fontSize={fontSize}
                        fontFamily={fontFamily}
                        textColor={textColor}
                        position={textPosition}
                        onPositionChange={setTextPosition}
                        />
                    ) : (
                      <>
                        <canvas
                          ref={canvasRef}
                          className="max-w-full h-auto cursor-crosshair"
                          style={{ maxHeight: '60vh', width: '100%', objectFit: 'contain' }}
                          onClick={handleCanvasClick}
                          title="Click to position text"
                        />
                        
                        <motion.div 
                          className="absolute bottom-2 left-2 px-2 py-1 rounded-lg pic-io-glass text-white text-xs"
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.5 }}
                        >
                          Click anywhere to reposition
                        </motion.div>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="aspect-video flex items-center justify-center text-center p-8">
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 }}
                    >
                      <motion.div
                        animate={{ 
                          rotate: [0, 10, -10, 0],
                          scale: [1, 1.1, 1]
                        }}
                        transition={{ 
                          duration: 4, 
                          repeat: Infinity,
                          ease: "easeInOut"
                        }}
                      >
                        <Palette className="h-16 w-16 mx-auto mb-4 pic-io-text-muted opacity-50" />
                      </motion.div>
                      <h4 className="text-lg font-semibold mb-2">Ready to create magic?</h4>
                      <p className="pic-io-text-muted text-sm">
                        Upload an image to start crafting your masterpiece
                      </p>
                    </motion.div>
                  </div>
                )}
              </motion.div>

              {/* Export Options */}
              <AnimatePresence>
                {showExportOptions && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-4"
                  >
                    <ExportOptions 
                      canvasRef={canvasRef}
                      showNotification={showNotification}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </HoverCard>
          </motion.div>
        </div>

        {/* Footer */}
        <motion.footer 
          className="mt-12 py-8 border-t border-border/30"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
        >
          <div className="text-center space-y-3">
            <motion.div 
              className="flex items-center justify-center space-x-2 mb-3"
              whileHover={{ scale: 1.05 }}
            >
              <ImageIcon className="h-5 w-5 pic-io-gradient-text" />
              <span className="font-semibold pic-io-gradient-text">Pic.io</span>
            </motion.div>
            <p className="pic-io-text-muted text-sm">
              Crafted with passion for creators who demand excellence
            </p>
            <p className="text-xs pic-io-text-muted">
              Contact: <span className="pic-io-gradient-text-accent">kladnan321@gmail.com</span>
            </p>
            <div className="flex items-center justify-center space-x-4 text-xs pic-io-text-muted">
              <span>🌍 Global fonts</span>
              <span>🇮🇳 Indian languages</span>
              <span>✨ Premium effects</span>
              <span>🎯 Text behind subject</span>
            </div>
          </div>
        </motion.footer>
      </motion.main>

      {/* Floating Action Buttons */}
      <FloatingActionButton
        icon={Wand2}
        label="Magic Effects"
        onClick={() => showNotification('More effects coming soon! ✨', 'info')}
        color="primary"
      />
      
      <FloatingActionButton
        icon={Heart}
        label="Save Favorite"
        onClick={() => showNotification('Added to favorites! ❤️', 'success')}
        color="secondary"
      />
    </div>
  )
}

export default App

