import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Volume2, Palette, RotateCcw, Sliders, Zap, Layers, Eye, EyeOff, Download, Share2, Save, Settings } from 'lucide-react'
import { VolumeColorControl } from './VolumeColorControl.jsx'

export const EnhancedControls = ({ 
  textColor,
  setTextColor,
  backgroundOpacity = 50,
  setBackgroundOpacity,
  textShadow = 0,
  setTextShadow,
  textStroke = 0,
  setTextStroke,
  textRotation = 0,
  setTextRotation,
  showNotification
}) => {
  const [activeControl, setActiveControl] = useState('color')

  // Volume-style control for background opacity
  const VolumeOpacityControl = ({ value, onChange, label = 'Opacity' }) => {
    const [isDragging, setIsDragging] = useState(false)
    const containerRef = useRef(null)

    const handlePointerDown = (e) => {
      setIsDragging(true)
      updateValueFromEvent(e)
    }

    const handlePointerMove = (e) => {
      if (!isDragging) return
      updateValueFromEvent(e)
    }

    const handlePointerUp = () => {
      setIsDragging(false)
    }

    const updateValueFromEvent = (e) => {
      if (!containerRef.current) return

      const rect = containerRef.current.getBoundingClientRect()
      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height / 2
      
      const clientX = e.clientX || (e.touches && e.touches[0]?.clientX)
      const clientY = e.clientY || (e.touches && e.touches[0]?.clientY)
      
      if (clientX === undefined || clientY === undefined) return

      const angle = Math.atan2(clientY - centerY, clientX - centerX)
      const degrees = (angle * 180 / Math.PI + 360) % 360
      const normalizedValue = (degrees / 360) * 100
      
      onChange(Math.round(normalizedValue))
    }

    useEffect(() => {
      if (isDragging) {
        const handleGlobalMove = (e) => handlePointerMove(e)
        const handleGlobalUp = () => handlePointerUp()

        document.addEventListener('mousemove', handleGlobalMove)
        document.addEventListener('mouseup', handleGlobalUp)
        document.addEventListener('touchmove', handleGlobalMove)
        document.addEventListener('touchend', handleGlobalUp)

        return () => {
          document.removeEventListener('mousemove', handleGlobalMove)
          document.removeEventListener('mouseup', handleGlobalUp)
          document.removeEventListener('touchmove', handleGlobalMove)
          document.removeEventListener('touchend', handleGlobalUp)
        }
      }
    }, [isDragging])

    const knobAngle = (value / 100) * 360 * (Math.PI / 180)
    const size = 80
    const knobRadius = (size - 12) / 2 - 8
    const knobX = Math.cos(knobAngle) * knobRadius
    const knobY = Math.sin(knobAngle) * knobRadius

    return (
      <div className="flex flex-col items-center space-y-2">
        <div className="flex items-center space-x-2">
          <Volume2 className="h-4 w-4 text-blue-400" />
          <span className="text-sm font-medium">{label}</span>
        </div>
        
        <div className="relative">
          <motion.div
            ref={containerRef}
            className="relative cursor-pointer select-none"
            style={{ width: size, height: size }}
            onMouseDown={handlePointerDown}
            onTouchStart={handlePointerDown}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            {/* Background Circle */}
            <div
              className="absolute inset-0 rounded-full border-4 border-gray-600"
              style={{
                background: `conic-gradient(from 0deg, 
                  rgba(59, 130, 246, 0.2) 0%, 
                  rgba(59, 130, 246, 0.8) ${value}%, 
                  rgba(75, 85, 99, 0.3) ${value}%, 
                  rgba(75, 85, 99, 0.3) 100%)`
              }}
            />
            
            {/* Center Display */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="text-lg font-bold text-blue-400">
                  {value}
                </div>
                <div className="text-xs text-muted-foreground">
                  %
                </div>
              </div>
            </div>

            {/* Draggable Knob */}
            <motion.div
              className="absolute w-4 h-4 bg-blue-400 border-2 border-white rounded-full shadow-lg cursor-grab active:cursor-grabbing"
              style={{
                left: size / 2 + knobX - 8,
                top: size / 2 + knobY - 8,
              }}
              animate={{
                scale: isDragging ? 1.3 : 1,
                boxShadow: isDragging 
                  ? '0 0 20px rgba(59, 130, 246, 0.6)' 
                  : '0 2px 8px rgba(0, 0, 0, 0.3)'
              }}
            />
          </motion.div>
        </div>
      </div>
    )
  }

  // Linear slider for text effects
  const LinearSlider = ({ value, onChange, min = 0, max = 100, label, icon: Icon, color = 'purple' }) => {
    const [isDragging, setIsDragging] = useState(false)
    const sliderRef = useRef(null)

    const handlePointerDown = (e) => {
      setIsDragging(true)
      updateValueFromEvent(e)
    }

    const updateValueFromEvent = (e) => {
      if (!sliderRef.current) return

      const rect = sliderRef.current.getBoundingClientRect()
      const clientX = e.clientX || (e.touches && e.touches[0]?.clientX)
      
      if (clientX === undefined) return
      
      const relativeX = (clientX - rect.left) / rect.width
      const newValue = Math.max(min, Math.min(max, min + relativeX * (max - min)))
      
      onChange(Math.round(newValue))
    }

    useEffect(() => {
      if (isDragging) {
        const handleGlobalMove = (e) => updateValueFromEvent(e)
        const handleGlobalUp = () => setIsDragging(false)

        document.addEventListener('mousemove', handleGlobalMove)
        document.addEventListener('mouseup', handleGlobalUp)
        document.addEventListener('touchmove', handleGlobalMove)
        document.addEventListener('touchend', handleGlobalUp)

        return () => {
          document.removeEventListener('mousemove', handleGlobalMove)
          document.removeEventListener('mouseup', handleGlobalUp)
          document.removeEventListener('touchmove', handleGlobalMove)
          document.removeEventListener('touchend', handleGlobalUp)
        }
      }
    }, [isDragging])

    const percentage = ((value - min) / (max - min)) * 100

    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {Icon && <Icon className={`h-4 w-4 text-${color}-400`} />}
            <span className="text-sm font-medium">{label}</span>
          </div>
          <span className="text-sm text-muted-foreground">{value}</span>
        </div>
        
        <div
          ref={sliderRef}
          className="relative h-3 bg-gray-700 rounded-full cursor-pointer"
          onMouseDown={handlePointerDown}
          onTouchStart={handlePointerDown}
        >
          {/* Progress Track */}
          <div
            className={`absolute top-0 left-0 h-full bg-gradient-to-r from-${color}-500 to-${color}-400 rounded-full transition-all duration-200`}
            style={{ width: `${percentage}%` }}
          />
          
          {/* Knob */}
          <motion.div
            className={`absolute top-1/2 w-5 h-5 bg-${color}-400 border-2 border-white rounded-full shadow-lg transform -translate-y-1/2 cursor-grab active:cursor-grabbing`}
            style={{ left: `calc(${percentage}% - 10px)` }}
            animate={{
              scale: isDragging ? 1.2 : 1,
              boxShadow: isDragging 
                ? `0 0 20px rgba(147, 51, 234, 0.6)` 
                : '0 2px 8px rgba(0, 0, 0, 0.3)'
            }}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Control Tabs */}
      <div className="flex space-x-1 bg-gray-800/50 rounded-lg p-1">
        {[
          { id: 'color', label: 'Color', icon: Palette },
          { id: 'effects', label: 'Effects', icon: Zap },
          { id: 'transform', label: 'Transform', icon: Sliders },
        ].map((tab) => (
          <motion.button
            key={tab.id}
            onClick={() => setActiveControl(tab.id)}
            className={`flex-1 flex items-center justify-center space-x-2 px-3 py-2 rounded-md text-sm transition-all ${
              activeControl === tab.id
                ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <tab.icon className="h-4 w-4" />
            <span>{tab.label}</span>
          </motion.button>
        ))}
      </div>

      {/* Control Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeControl}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.2 }}
          className="space-y-4"
        >
          {activeControl === 'color' && (
            <div className="space-y-4">
              <VolumeColorControl
                value={textColor}
                onChange={setTextColor}
                label="Text Color"
                size={120}
              />
              
              <VolumeOpacityControl
                value={backgroundOpacity}
                onChange={setBackgroundOpacity}
                label="Background Opacity"
              />
            </div>
          )}

          {activeControl === 'effects' && (
            <div className="space-y-4">
              <LinearSlider
                value={textShadow}
                onChange={setTextShadow}
                min={0}
                max={50}
                label="Text Shadow"
                icon={Layers}
                color="blue"
              />
              
              <LinearSlider
                value={textStroke}
                onChange={setTextStroke}
                min={0}
                max={10}
                label="Text Stroke"
                icon={Eye}
                color="green"
              />
            </div>
          )}

          {activeControl === 'transform' && (
            <div className="space-y-4">
              <LinearSlider
                value={textRotation}
                onChange={setTextRotation}
                min={-180}
                max={180}
                label="Text Rotation"
                icon={RotateCcw}
                color="orange"
              />
              
              {/* Quick Reset Button */}
              <motion.button
                onClick={() => {
                  setTextRotation(0)
                  setTextShadow(0)
                  setTextStroke(0)
                  setBackgroundOpacity(50)
                  showNotification('All effects reset to default', 'info')
                }}
                className="w-full px-4 py-2 bg-gray-700/50 hover:bg-gray-600/50 text-gray-300 rounded-lg transition-colors text-sm"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <RotateCcw className="h-4 w-4 inline mr-2" />
                Reset All Effects
              </motion.button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Quick Actions */}
      <div className="flex space-x-2 pt-4 border-t border-gray-700/50">
        <motion.button
          onClick={() => showNotification('Preset saved!', 'success')}
          className="flex-1 px-3 py-2 bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 rounded-lg transition-colors text-sm"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <Save className="h-4 w-4 inline mr-1" />
          Save
        </motion.button>
        
        <motion.button
          onClick={() => showNotification('Shared to clipboard!', 'success')}
          className="flex-1 px-3 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-lg transition-colors text-sm"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <Share2 className="h-4 w-4 inline mr-1" />
          Share
        </motion.button>
      </div>
    </div>
  )
}

export default EnhancedControls

