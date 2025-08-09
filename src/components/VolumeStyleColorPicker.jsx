import { useState, useRef, useEffect, useCallback } from 'react'
import { Button } from './ui/button'
import { Label } from './ui/label'
import { Volume2, VolumeX, Palette } from 'lucide-react'

export function VolumeStyleColorPicker({ 
  value = '#ff0000', 
  onChange, 
  label = 'Color',
  size = 120,
  disabled = false 
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [hue, setHue] = useState(0)
  const [saturation, setSaturation] = useState(100)
  const [lightness, setLightness] = useState(50)
  const [isDragging, setIsDragging] = useState(null)
  
  const containerRef = useRef(null)
  const hueBarRef = useRef(null)
  const satBarRef = useRef(null)
  const lightBarRef = useRef(null)
  
  // Color presets that look like volume levels
  const colorPresets = [
    '#ff0000', // Red (max volume)
    '#ff4500', // Orange Red
    '#ff8c00', // Dark Orange
    '#ffd700', // Gold
    '#9acd32', // Yellow Green
    '#32cd32', // Lime Green
    '#00ced1', // Dark Turquoise
    '#1e90ff', // Dodger Blue
    '#8a2be2', // Blue Violet
    '#ff1493', // Deep Pink
  ]
  
  // Convert HSL to RGB
  const hslToRgb = useCallback((h, s, l) => {
    h /= 360
    s /= 100
    l /= 100
    
    const a = s * Math.min(l, 1 - l)
    const f = (n) => {
      const k = (n + h * 12) % 12
      return l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)
    }
    
    return [
      Math.round(f(0) * 255),
      Math.round(f(8) * 255),
      Math.round(f(4) * 255)
    ]
  }, [])
  
  // Convert RGB to HSL
  const rgbToHsl = useCallback((r, g, b) => {
    r /= 255
    g /= 255
    b /= 255
    
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    let h, s, l = (max + min) / 2
    
    if (max === min) {
      h = s = 0
    } else {
      const d = max - min
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
      
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break
        case g: h = (b - r) / d + 2; break
        case b: h = (r - g) / d + 4; break
      }
      h /= 6
    }
    
    return [h * 360, s * 100, l * 100]
  }, [])
  
  // Parse hex color to HSL
  const parseColor = useCallback((hexColor) => {
    const hex = hexColor.replace('#', '')
    const r = parseInt(hex.substr(0, 2), 16)
    const g = parseInt(hex.substr(2, 2), 16)
    const b = parseInt(hex.substr(4, 2), 16)
    return rgbToHsl(r, g, b)
  }, [rgbToHsl])
  
  // Convert HSL to hex
  const hslToHex = useCallback((h, s, l) => {
    const [r, g, b] = hslToRgb(h, s, l)
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`
  }, [hslToRgb])
  
  // Initialize HSL values from prop
  useEffect(() => {
    if (value) {
      const [h, s, l] = parseColor(value)
      setHue(h)
      setSaturation(s)
      setLightness(l)
    }
  }, [value, parseColor])
  
  // Update color when HSL changes
  useEffect(() => {
    const newColor = hslToHex(hue, saturation, lightness)
    if (newColor !== value && onChange) {
      onChange(newColor)
    }
  }, [hue, saturation, lightness, hslToHex, value, onChange])
  
  // Handle mouse/touch events for sliders
  const handlePointerDown = (type, event) => {
    event.preventDefault()
    setIsDragging(type)
    handlePointerMove(type, event)
  }
  
  const handlePointerMove = (type, event) => {
    if (!isDragging && type !== isDragging) return
    
    const rect = event.currentTarget.getBoundingClientRect()
    const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height))
    const value = (1 - y) * 100 // Invert Y axis
    
    switch (type) {
      case 'hue':
        setHue((1 - y) * 360)
        break
      case 'saturation':
        setSaturation(value)
        break
      case 'lightness':
        setLightness(value)
        break
    }
  }
  
  const handlePointerUp = () => {
    setIsDragging(null)
  }
  
  // Add global event listeners
  useEffect(() => {
    if (isDragging) {
      const handleGlobalMove = (e) => handlePointerMove(isDragging, e)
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
  
  // Handle preset selection
  const handlePresetClick = (color) => {
    if (onChange) {
      onChange(color)
    }
    setIsOpen(false)
  }
  
  // Volume bar component
  const VolumeBar = ({ type, value, color, height = 80 }) => {
    const percentage = type === 'hue' ? (value / 360) * 100 : value
    const barHeight = (percentage / 100) * height
    
    return (
      <div className="flex flex-col items-center space-y-1">
        <div
          className="relative w-6 bg-gray-200 rounded-full cursor-pointer select-none"
          style={{ height: `${height}px` }}
          onMouseDown={(e) => handlePointerDown(type, e)}
          onTouchStart={(e) => handlePointerDown(type, e)}
        >
          {/* Background gradient */}
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background: type === 'hue' 
                ? 'linear-gradient(to top, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)'
                : type === 'saturation'
                ? `linear-gradient(to top, hsl(${hue}, 0%, ${lightness}%), hsl(${hue}, 100%, ${lightness}%))`
                : `linear-gradient(to top, hsl(${hue}, ${saturation}%, 0%), hsl(${hue}, ${saturation}%, 50%), hsl(${hue}, ${saturation}%, 100%))`
            }}
          />
          
          {/* Volume level fill */}
          <div
            className="absolute bottom-0 left-0 right-0 rounded-full transition-all duration-150"
            style={{
              height: `${barHeight}px`,
              background: color,
              boxShadow: '0 0 8px rgba(0,0,0,0.3)'
            }}
          />
          
          {/* Handle */}
          <div
            className="absolute w-8 h-3 bg-white border-2 border-gray-400 rounded-full shadow-md transform -translate-x-1/2 -translate-y-1/2"
            style={{
              left: '50%',
              top: `${100 - percentage}%`,
              borderColor: color
            }}
          />
        </div>
        
        {/* Label */}
        <span className="text-xs font-medium text-gray-600 uppercase tracking-wide">
          {type === 'hue' ? 'H' : type === 'saturation' ? 'S' : 'L'}
        </span>
      </div>
    )
  }
  
  const currentColor = hslToHex(hue, saturation, lightness)
  
  return (
    <div className="relative" ref={containerRef}>
      <Label className="text-xs font-medium mb-2 block">{label}</Label>
      
      {/* Volume-style button */}
      <Button
        variant="outline"
        size="lg"
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
        className="w-full h-16 flex items-center justify-center space-x-3 border-2 hover:border-gray-400 transition-all duration-200"
        style={{ borderColor: currentColor }}
      >
        <div className="flex items-center space-x-2">
          <Volume2 className="h-5 w-5" style={{ color: currentColor }} />
          <div className="flex space-x-1">
            {/* Volume level indicators */}
            {[...Array(10)].map((_, i) => {
              const level = (i + 1) * 10
              const isActive = (lightness + saturation) / 2 >= level
              return (
                <div
                  key={i}
                  className={`w-1 rounded-full transition-all duration-200 ${
                    isActive ? 'opacity-100' : 'opacity-30'
                  }`}
                  style={{
                    height: `${8 + i * 2}px`,
                    backgroundColor: isActive ? currentColor : '#d1d5db'
                  }}
                />
              )
            })}
          </div>
          <Palette className="h-4 w-4 text-gray-500" />
        </div>
      </Button>
      
      {/* Color picker panel */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 p-4 bg-white border border-gray-200 rounded-lg shadow-xl z-50 min-w-[280px]">
          <div className="space-y-4">
            {/* Volume-style sliders */}
            <div className="flex justify-center space-x-6">
              <VolumeBar
                type="hue"
                value={hue}
                color={`hsl(${hue}, 100%, 50%)`}
                height={100}
              />
              <VolumeBar
                type="saturation"
                value={saturation}
                color={currentColor}
                height={100}
              />
              <VolumeBar
                type="lightness"
                value={lightness}
                color={currentColor}
                height={100}
              />
            </div>
            
            {/* Current color display */}
            <div className="flex items-center justify-center space-x-3">
              <div
                className="w-12 h-12 rounded-full border-2 border-gray-300 shadow-inner"
                style={{ backgroundColor: currentColor }}
              />
              <div className="text-center">
                <div className="text-sm font-mono text-gray-600">{currentColor.toUpperCase()}</div>
                <div className="text-xs text-gray-500">
                  HSL({Math.round(hue)}, {Math.round(saturation)}%, {Math.round(lightness)}%)
                </div>
              </div>
            </div>
            
            {/* Color presets */}
            <div>
              <Label className="text-xs font-medium mb-2 block">Quick Colors</Label>
              <div className="grid grid-cols-5 gap-2">
                {colorPresets.map((preset, index) => (
                  <button
                    key={preset}
                    onClick={() => handlePresetClick(preset)}
                    className="w-8 h-8 rounded-full border-2 border-gray-300 hover:border-gray-400 transition-all duration-200 hover:scale-110"
                    style={{ backgroundColor: preset }}
                    title={`Preset ${index + 1}: ${preset}`}
                  />
                ))}
              </div>
            </div>
            
            {/* Close button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsOpen(false)}
              className="w-full"
            >
              Done
            </Button>
          </div>
        </div>
      )}
      
      {/* Backdrop to close picker */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  )
}

