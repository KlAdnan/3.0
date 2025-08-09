import { useState, useRef, useEffect } from 'react'
import { Button } from './ui/button'
import { Label } from './ui/label'
import { Volume2, VolumeX, Palette, RotateCcw } from 'lucide-react'

export function VolumeStyleColorControl({ 
  value = '#ff0000', 
  onChange, 
  label = 'Color Volume Control'
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  
  // Color presets arranged like volume levels (low to high intensity)
  const colorLevels = [
    { color: '#6b7280', name: 'Muted', level: 1 },
    { color: '#ef4444', name: 'Low Red', level: 2 },
    { color: '#f97316', name: 'Orange', level: 3 },
    { color: '#eab308', name: 'Yellow', level: 4 },
    { color: '#84cc16', name: 'Lime', level: 5 },
    { color: '#22c55e', name: 'Green', level: 6 },
    { color: '#06b6d4', name: 'Cyan', level: 7 },
    { color: '#3b82f6', name: 'Blue', level: 8 },
    { color: '#8b5cf6', name: 'Purple', level: 9 },
    { color: '#ec4899', name: 'Pink', level: 10 }
  ]
  
  // Get current level based on selected color
  const getCurrentLevel = () => {
    const found = colorLevels.find(level => level.color === value)
    return found ? found.level : 5
  }
  
  const currentLevel = getCurrentLevel()
  
  // Handle level selection
  const handleLevelSelect = (color) => {
    if (onChange) {
      onChange(color)
    }
  }
  
  // Volume bar component that looks like audio equipment
  const VolumeBar = ({ level, isActive, color, onClick }) => {
    const height = 8 + (level * 4) // Increasing height like equalizer
    const opacity = isActive ? 1 : 0.3
    const glowEffect = isActive ? `0 0 8px ${color}40` : 'none'
    
    return (
      <button
        onClick={onClick}
        className="flex flex-col items-center justify-end transition-all duration-200 hover:scale-110 focus:outline-none"
        style={{ height: '60px', width: '12px' }}
      >
        <div
          className="w-full rounded-t-sm transition-all duration-300"
          style={{
            height: `${height}px`,
            backgroundColor: color,
            opacity,
            boxShadow: glowEffect,
            border: isActive ? `1px solid ${color}` : '1px solid #d1d5db'
          }}
        />
        <div className="w-full h-1 bg-gray-300 rounded-b-sm" />
      </button>
    )
  }
  
  return (
    <div className="relative w-full">
      <Label className="text-xs font-medium mb-2 block">{label}</Label>
      
      {/* Main Volume Control Button */}
      <Button
        variant="outline"
        size="lg"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full h-20 flex flex-col items-center justify-center space-y-2 border-2 hover:border-gray-400 transition-all duration-200 bg-gradient-to-b from-gray-50 to-gray-100"
        style={{ borderColor: value }}
      >
        {/* Volume Icon and Level Display */}
        <div className="flex items-center space-x-2">
          {currentLevel === 1 ? (
            <VolumeX className="h-5 w-5 text-gray-500" />
          ) : (
            <Volume2 className="h-5 w-5" style={{ color: value }} />
          )}
          <span className="text-sm font-mono font-bold" style={{ color: value }}>
            {currentLevel}/10
          </span>
        </div>
        
        {/* Mini Volume Bars Preview */}
        <div className="flex space-x-1">
          {colorLevels.slice(0, 8).map((level, index) => (
            <div
              key={index}
              className="w-1 rounded-full transition-all duration-200"
              style={{
                height: `${4 + index * 2}px`,
                backgroundColor: currentLevel > index ? value : '#d1d5db',
                opacity: currentLevel > index ? 1 : 0.3
              }}
            />
          ))}
        </div>
        
        <div className="flex items-center space-x-1 text-xs text-gray-500">
          <Palette className="h-3 w-3" />
          <span>Color Level</span>
        </div>
      </Button>
      
      {/* Volume Control Panel */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 p-6 bg-white border border-gray-200 rounded-lg shadow-xl z-50 w-full min-w-[320px]">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900">Color Volume Mixer</h3>
                <p className="text-xs text-gray-500">Select intensity level</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleLevelSelect('#6b7280')}
                title="Reset to muted"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>
            
            {/* Volume Level Display */}
            <div className="text-center">
              <div
                className="w-16 h-16 rounded-full border-4 border-gray-300 mx-auto mb-2 flex items-center justify-center shadow-inner"
                style={{ backgroundColor: value, borderColor: value }}
              >
                <span className="text-white font-bold text-lg drop-shadow">
                  {currentLevel}
                </span>
              </div>
              <div className="text-sm font-mono text-gray-600">{value.toUpperCase()}</div>
              <div className="text-xs text-gray-500">
                {colorLevels.find(l => l.color === value)?.name || 'Custom'}
              </div>
            </div>
            
            {/* Volume Bars */}
            <div>
              <Label className="text-xs font-medium mb-3 block">Intensity Levels</Label>
              <div className="flex justify-center space-x-2 p-4 bg-gray-900 rounded-lg">
                {colorLevels.map((level) => (
                  <VolumeBar
                    key={level.level}
                    level={level.level}
                    isActive={currentLevel >= level.level}
                    color={level.color}
                    onClick={() => handleLevelSelect(level.color)}
                  />
                ))}
              </div>
            </div>
            
            {/* Level Labels */}
            <div className="flex justify-between text-xs text-gray-500">
              <span>Muted</span>
              <span>Low</span>
              <span>Medium</span>
              <span>High</span>
              <span>Max</span>
            </div>
            
            {/* Quick Presets */}
            <div>
              <Label className="text-xs font-medium mb-2 block">Quick Presets</Label>
              <div className="grid grid-cols-5 gap-2">
                {colorLevels.slice(1, 6).map((preset) => (
                  <button
                    key={preset.color}
                    onClick={() => handleLevelSelect(preset.color)}
                    className={`w-full h-8 rounded border-2 transition-all duration-200 hover:scale-105 ${
                      preset.color === value ? 'border-gray-600 ring-2 ring-blue-300' : 'border-gray-300'
                    }`}
                    style={{ backgroundColor: preset.color }}
                    title={`${preset.name} (Level ${preset.level})`}
                  />
                ))}
              </div>
            </div>
            
            {/* Close Button */}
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
      
      {/* Backdrop to close panel */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  )
}

