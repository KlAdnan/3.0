import { useState } from 'react'
import { Button } from './ui/button'
import { Label } from './ui/label'
import { Volume2, VolumeX } from 'lucide-react'

export function SoundBarColorControl({ 
  value = '#ff0000', 
  onChange, 
  label = 'Color Control'
}) {
  const [currentLevel, setCurrentLevel] = useState(5)
  
  // Color levels like a sound bar (10 levels)
  const colorLevels = [
    '#6b7280', // Level 1 - Muted Gray
    '#ef4444', // Level 2 - Red
    '#f97316', // Level 3 - Orange  
    '#eab308', // Level 4 - Yellow
    '#84cc16', // Level 5 - Lime
    '#22c55e', // Level 6 - Green
    '#06b6d4', // Level 7 - Cyan
    '#3b82f6', // Level 8 - Blue
    '#8b5cf6', // Level 9 - Purple
    '#ec4899'  // Level 10 - Pink
  ]
  
  // Handle level change
  const handleLevelChange = (level) => {
    setCurrentLevel(level)
    if (onChange) {
      onChange(colorLevels[level - 1])
    }
  }
  
  // Get current color
  const currentColor = colorLevels[currentLevel - 1]
  
  return (
    <div className="w-full">
      <Label className="text-xs font-medium mb-2 block">{label}</Label>
      
      {/* Sound Bar Style Control */}
      <div className="bg-gray-900 p-4 rounded-lg border-2 border-gray-700">
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            {currentLevel === 1 ? (
              <VolumeX className="h-4 w-4 text-gray-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-white" />
            )}
            <span className="text-white text-sm font-mono">
              LEVEL {currentLevel}/10
            </span>
          </div>
          <div 
            className="w-6 h-6 rounded border-2 border-white"
            style={{ backgroundColor: currentColor }}
          />
        </div>
        
        {/* Sound Bar Levels */}
        <div className="flex justify-center space-x-1">
          {colorLevels.map((color, index) => {
            const level = index + 1
            const isActive = currentLevel >= level
            const height = 8 + (level * 3) // Increasing height like equalizer
            
            return (
              <button
                key={level}
                onClick={() => handleLevelChange(level)}
                className="flex flex-col items-center justify-end transition-all duration-200 hover:scale-110 focus:outline-none group"
                style={{ height: '50px', width: '16px' }}
              >
                {/* Level Bar */}
                <div
                  className={`w-full rounded-t transition-all duration-300 ${
                    isActive ? 'shadow-lg' : ''
                  }`}
                  style={{
                    height: `${height}px`,
                    backgroundColor: isActive ? color : '#374151',
                    opacity: isActive ? 1 : 0.4,
                    boxShadow: isActive ? `0 0 8px ${color}60` : 'none',
                    border: isActive ? `1px solid ${color}` : '1px solid #4b5563'
                  }}
                />
                
                {/* Base */}
                <div className="w-full h-1 bg-gray-600 rounded-b" />
                
                {/* Level Number */}
                <span className="text-xs text-gray-400 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  {level}
                </span>
              </button>
            )
          })}
        </div>
        
        {/* Level Labels */}
        <div className="flex justify-between text-xs text-gray-400 mt-2">
          <span>MUTE</span>
          <span>LOW</span>
          <span>MID</span>
          <span>HIGH</span>
          <span>MAX</span>
        </div>
        
        {/* Current Color Info */}
        <div className="text-center mt-3 pt-3 border-t border-gray-700">
          <div className="text-xs text-gray-400">CURRENT COLOR</div>
          <div className="text-sm font-mono text-white">{currentColor.toUpperCase()}</div>
        </div>
      </div>
    </div>
  )
}

