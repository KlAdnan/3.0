import { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'

export const CircularSlider = ({ 
  value, 
  onChange, 
  min = 0, 
  max = 100, 
  step = 1, 
  size = 80, 
  strokeWidth = 8,
  label,
  unit = '',
  color = 'from-purple-500 to-pink-500',
  icon: Icon
}) => {
  const [isDragging, setIsDragging] = useState(false)
  const [localValue, setLocalValue] = useState(value)
  const sliderRef = useRef(null)

  useEffect(() => {
    setLocalValue(value)
  }, [value])

  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const normalizedValue = ((localValue - min) / (max - min)) * 100
  const strokeDasharray = circumference
  const strokeDashoffset = circumference - (normalizedValue / 100) * circumference

  const handleMouseDown = (e) => {
    setIsDragging(true)
    updateValue(e)
  }

  const handleMouseMove = (e) => {
    if (isDragging) {
      updateValue(e)
    }
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  const updateValue = (e) => {
    if (!sliderRef.current) return

    const rect = sliderRef.current.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2
    
    const deltaX = e.clientX - centerX
    const deltaY = e.clientY - centerY
    
    let angle = Math.atan2(deltaY, deltaX) * (180 / Math.PI)
    angle = (angle + 90 + 360) % 360 // Normalize to 0-360, starting from top
    
    const percentage = angle / 360
    const newValue = Math.round((min + percentage * (max - min)) / step) * step
    const clampedValue = Math.max(min, Math.min(max, newValue))
    
    setLocalValue(clampedValue)
    onChange(clampedValue)
  }

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
      return () => {
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
      }
    }
  }, [isDragging])

  return (
    <div className="flex flex-col items-center space-y-3">
      {label && (
        <label className="text-sm font-medium text-center">
          {label} • {localValue}{unit}
        </label>
      )}
      
      <motion.div
        ref={sliderRef}
        className="relative cursor-pointer select-none"
        style={{ width: size, height: size }}
        onMouseDown={handleMouseDown}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        animate={{ scale: isDragging ? 1.1 : 1 }}
      >
        {/* Background Circle */}
        <svg
          width={size}
          height={size}
          className="absolute inset-0 transform -rotate-90"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-gray-700"
          />
          
          {/* Progress Circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            strokeDasharray={strokeDasharray}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className={`bg-gradient-to-r ${color}`}
            style={{
              stroke: `url(#gradient-${label?.replace(/\s+/g, '-') || 'default'})`
            }}
          />
          
          {/* Gradient Definition */}
          <defs>
            <linearGradient id={`gradient-${label?.replace(/\s+/g, '-') || 'default'}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#8b5cf6" />
              <stop offset="100%" stopColor="#ec4899" />
            </linearGradient>
          </defs>
        </svg>
        
        {/* Center Content */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            {Icon ? (
              <Icon className="h-6 w-6 mx-auto mb-1 text-white" />
            ) : (
              <div className="text-lg font-bold text-white">
                {localValue}
              </div>
            )}
            {unit && !Icon && (
              <div className="text-xs text-gray-400">{unit}</div>
            )}
          </div>
        </div>
        
        {/* Drag Handle */}
        <motion.div
          className="absolute w-4 h-4 bg-white rounded-full shadow-lg border-2 border-purple-500"
          style={{
            left: size / 2 + (radius - 2) * Math.cos((normalizedValue / 100) * 2 * Math.PI - Math.PI / 2) - 8,
            top: size / 2 + (radius - 2) * Math.sin((normalizedValue / 100) * 2 * Math.PI - Math.PI / 2) - 8,
          }}
          animate={{
            scale: isDragging ? 1.3 : 1,
            boxShadow: isDragging ? '0 0 20px rgba(139, 92, 246, 0.6)' : '0 2px 8px rgba(0, 0, 0, 0.3)'
          }}
        />
        
        {/* Glow Effect */}
        {isDragging && (
          <motion.div
            className="absolute inset-0 rounded-full"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              background: `conic-gradient(from 0deg, transparent, rgba(139, 92, 246, 0.3), transparent)`,
              filter: 'blur(8px)'
            }}
          />
        )}
      </motion.div>
      
      {/* Value Display */}
      <motion.div
        className="text-center"
        animate={{ scale: isDragging ? 1.1 : 1 }}
      >
        <div className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
          {localValue}{unit}
        </div>
        {label && (
          <div className="text-xs text-gray-500 mt-1">
            {Math.round((normalizedValue))}% of range
          </div>
        )}
      </motion.div>
    </div>
  )
}

export const VolumeSlider = ({ value, onChange, label = "Volume" }) => {
  return (
    <CircularSlider
      value={value}
      onChange={onChange}
      min={0}
      max={100}
      step={1}
      size={100}
      strokeWidth={10}
      label={label}
      unit="%"
      color="from-blue-500 to-cyan-500"
      icon={({ className }) => (
        <svg className={className} fill="currentColor" viewBox="0 0 24 24">
          <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
        </svg>
      )}
    />
  )
}

export default CircularSlider

