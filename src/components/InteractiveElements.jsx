import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, Zap, Star, Crown, Heart, Flame } from 'lucide-react'

export const HoverCard = ({ children, className = '', ...props }) => {
  return (
    <motion.div
      className={`cred-card ${className}`}
      whileHover={{ 
        scale: 1.02, 
        y: -4,
        boxShadow: '0 20px 40px rgba(0, 0, 0, 0.3)'
      }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      {...props}
    >
      {children}
    </motion.div>
  )
}

export const AnimatedButton = ({ children, variant = 'primary', className = '', onClick, ...props }) => {
  const [isHovered, setIsHovered] = useState(false)

  const variants = {
    primary: 'cred-button-primary',
    secondary: 'cred-button-secondary'
  }

  return (
    <motion.button
      className={`${variants[variant]} ${className} relative overflow-hidden`}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      onClick={onClick}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      {...props}
    >
      <AnimatePresence>
        {isHovered && (
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
            initial={{ x: '-100%' }}
            animate={{ x: '100%' }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.6 }}
          />
        )}
      </AnimatePresence>
      <span className="relative z-10">{children}</span>
    </motion.button>
  )
}

export const FloatingActionButton = ({ icon: Icon, label, onClick, color = 'primary' }) => {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 1000)
    return () => clearTimeout(timer)
  }, [])

  const colorVariants = {
    primary: 'from-purple-500 to-blue-500',
    secondary: 'from-pink-500 to-red-500',
    accent: 'from-cyan-500 to-blue-500',
    success: 'from-green-500 to-emerald-500'
  }

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.button
          className={`fixed bottom-8 right-8 w-14 h-14 rounded-full bg-gradient-to-r ${colorVariants[color]} text-white shadow-lg z-50 flex items-center justify-center group`}
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          exit={{ scale: 0, rotate: 180 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={onClick}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
          <Icon className="h-6 w-6" />
          
          {/* Tooltip */}
          <motion.div
            className="absolute right-16 bg-black/80 text-white px-3 py-1 rounded-lg text-sm whitespace-nowrap opacity-0 group-hover:opacity-100"
            initial={{ opacity: 0, x: 10 }}
            whileHover={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
          >
            {label}
          </motion.div>
        </motion.button>
      )}
    </AnimatePresence>
  )
}

export const ProgressiveLoader = ({ isLoading, progress = 0 }) => {
  return (
    <AnimatePresence>
      {isLoading && (
        <motion.div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="bg-card rounded-2xl p-8 text-center max-w-sm mx-4"
            initial={{ scale: 0.8, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.8, y: 20 }}
          >
            <div className="w-16 h-16 mx-auto mb-4 relative">
              <motion.div
                className="w-full h-full rounded-full border-4 border-purple-500/30"
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              />
              <motion.div
                className="absolute inset-0 w-full h-full rounded-full border-4 border-transparent border-t-purple-500"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              />
            </div>
            <h3 className="text-lg font-semibold mb-2">Creating magic...</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Processing your typography masterpiece
            </p>
            <div className="w-full bg-gray-700 rounded-full h-2">
              <motion.div
                className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export const NotificationToast = ({ message, type = 'success', isVisible, onClose }) => {
  const icons = {
    success: Star,
    error: Flame,
    warning: Zap,
    info: Sparkles
  }

  const colors = {
    success: 'from-green-500 to-emerald-500',
    error: 'from-red-500 to-pink-500',
    warning: 'from-yellow-500 to-orange-500',
    info: 'from-blue-500 to-cyan-500'
  }

  const Icon = icons[type]

  useEffect(() => {
    if (isVisible) {
      const timer = setTimeout(onClose, 3000)
      return () => clearTimeout(timer)
    }
  }, [isVisible, onClose])

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          className="fixed top-8 right-8 z-50"
          initial={{ opacity: 0, y: -50, x: 50 }}
          animate={{ opacity: 1, y: 0, x: 0 }}
          exit={{ opacity: 0, y: -50, x: 50 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        >
          <div className={`bg-gradient-to-r ${colors[type]} p-4 rounded-xl text-white shadow-lg flex items-center space-x-3 max-w-sm`}>
            <Icon className="h-5 w-5 flex-shrink-0" />
            <p className="text-sm font-medium">{message}</p>
            <button
              onClick={onClose}
              className="ml-auto text-white/80 hover:text-white"
            >
              ×
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export const InteractiveSlider = ({ value, onChange, min = 0, max = 100, step = 1, label, ...props }) => {
  const [isDragging, setIsDragging] = useState(false)

  return (
    <div className="space-y-2">
      {label && (
        <label className="text-sm font-medium block">{label}</label>
      )}
      <div className="relative">
        <motion.div
          className="w-full h-2 bg-gray-700 rounded-full cursor-pointer"
          whileHover={{ scale: 1.02 }}
        >
          <motion.div
            className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full relative"
            style={{ width: `${((value[0] - min) / (max - min)) * 100}%` }}
            animate={{ scale: isDragging ? 1.05 : 1 }}
          >
            <motion.div
              className="absolute right-0 top-1/2 transform translate-x-1/2 -translate-y-1/2 w-5 h-5 bg-white rounded-full shadow-lg cursor-grab active:cursor-grabbing"
              whileHover={{ scale: 1.2 }}
              whileTap={{ scale: 0.9 }}
              onMouseDown={() => setIsDragging(true)}
              onMouseUp={() => setIsDragging(false)}
              onMouseLeave={() => setIsDragging(false)}
            />
          </motion.div>
        </motion.div>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value[0]}
          onChange={(e) => onChange([parseInt(e.target.value)])}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          {...props}
        />
      </div>
    </div>
  )
}

export const AnimatedCounter = ({ value, duration = 1000 }) => {
  const [displayValue, setDisplayValue] = useState(0)

  useEffect(() => {
    let startTime
    let startValue = displayValue

    const animate = (currentTime) => {
      if (!startTime) startTime = currentTime
      const elapsed = currentTime - startTime
      const progress = Math.min(elapsed / duration, 1)

      const easeOutQuart = 1 - Math.pow(1 - progress, 4)
      const currentValue = Math.round(startValue + (value - startValue) * easeOutQuart)

      setDisplayValue(currentValue)

      if (progress < 1) {
        requestAnimationFrame(animate)
      }
    }

    requestAnimationFrame(animate)
  }, [value, duration])

  return (
    <motion.span
      key={displayValue}
      initial={{ scale: 1.2, opacity: 0.8 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.2 }}
    >
      {displayValue}
    </motion.span>
  )
}

