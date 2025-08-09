import { useState, useRef } from 'react'
import { Button } from './ui/button'
import { Label } from './ui/label'
import { Volume2, Palette } from 'lucide-react'

export function VolumeColorControl({ 
  value = '#ff0000', 
  onChange, 
  label = 'Color Control'
}) {
  const [isOpen, setIsOpen] = useState(false)
  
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
  
  // Handle preset selection
  const handlePresetClick = (color) => {
    if (onChange) {
      onChange(color)
    }
    setIsOpen(false)
  }
  
  return (
    <div className="relative w-full">
      <Label className="text-xs font-medium mb-2 block">{label}</Label>
      
      {/* Volume-style button */}
      <Button
        variant="outline"
        size="lg"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full h-16 flex items-center justify-center space-x-3 border-2 hover:border-gray-400 transition-all duration-200"
        style={{ borderColor: value }}
      >
        <div className="flex items-center space-x-3">
          <Volume2 className="h-5 w-5" style={{ color: value }} />
          
          {/* Volume level indicators */}
          <div className="flex space-x-1">
            {[...Array(8)].map((_, i) => {
              const level = (i + 1) * 12.5
              const currentLevel = colorPresets.indexOf(value) + 1
              const isActive = currentLevel * 10 >= level
              
              return (
                <div
                  key={i}
                  className={`w-1 rounded-full transition-all duration-200 ${
                    isActive ? 'opacity-100' : 'opacity-30'
                  }`}
                  style={{
                    height: `${8 + i * 3}px`,
                    backgroundColor: isActive ? value : '#d1d5db'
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
        <div className="absolute top-full left-0 mt-2 p-4 bg-white border border-gray-200 rounded-lg shadow-xl z-50 w-full">
          <div className="space-y-4">
            {/* Current color display */}
            <div className="flex items-center justify-center space-x-3">
              <div
                className="w-12 h-12 rounded-full border-2 border-gray-300 shadow-inner"
                style={{ backgroundColor: value }}
              />
              <div className="text-center">
                <div className="text-sm font-mono text-gray-600">{value.toUpperCase()}</div>
                <div className="text-xs text-gray-500">Current Color</div>
              </div>
            </div>
            
            {/* Color presets */}
            <div>
              <Label className="text-xs font-medium mb-2 block">Volume Colors</Label>
              <div className="grid grid-cols-5 gap-2">
                {colorPresets.map((preset, index) => (
                  <button
                    key={preset}
                    onClick={() => handlePresetClick(preset)}
                    className={`w-10 h-10 rounded-full border-2 transition-all duration-200 hover:scale-110 ${
                      preset === value ? 'border-gray-600 ring-2 ring-blue-300' : 'border-gray-300 hover:border-gray-400'
                    }`}
                    style={{ backgroundColor: preset }}
                    title={`Level ${index + 1}: ${preset}`}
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

