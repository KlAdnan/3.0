// Advanced Font Effects Component
export const FontEffects = {
  // Fading effect - gradual transparency from solid to transparent
  applyFadingEffect: (ctx, text, x, y, fontSize, color, direction = 'right') => {
    const textWidth = ctx.measureText(text).width
    const textHeight = fontSize
    
    let gradient
    switch (direction) {
      case 'right':
        gradient = ctx.createLinearGradient(x - textWidth/2, y, x + textWidth/2, y)
        break
      case 'left':
        gradient = ctx.createLinearGradient(x + textWidth/2, y, x - textWidth/2, y)
        break
      case 'down':
        gradient = ctx.createLinearGradient(x, y - textHeight/2, x, y + textHeight/2)
        break
      case 'up':
        gradient = ctx.createLinearGradient(x, y + textHeight/2, x, y - textHeight/2)
        break
      default:
        gradient = ctx.createLinearGradient(x - textWidth/2, y, x + textWidth/2, y)
    }
    
    // Create smooth fading gradient
    gradient.addColorStop(0, color)
    gradient.addColorStop(0.3, color)
    gradient.addColorStop(0.7, color + '80') // 50% opacity
    gradient.addColorStop(0.9, color + '40') // 25% opacity
    gradient.addColorStop(1, color + '00') // Fully transparent
    
    ctx.fillStyle = gradient
    ctx.fillText(text, x, y)
  },

  // Glass effect - frosted glass appearance
  applyGlassEffect: (ctx, text, x, y, fontSize, baseColor = '#ffffff') => {
    // Save current state
    ctx.save()
    
    // Create glass background
    const textWidth = ctx.measureText(text).width
    const textHeight = fontSize
    const padding = 20
    
    // Glass background with blur effect
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)'
    ctx.fillRect(x - textWidth/2 - padding, y - textHeight/2 - padding, 
                 textWidth + padding*2, textHeight + padding*2)
    
    // Glass border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)'
    ctx.lineWidth = 2
    ctx.strokeRect(x - textWidth/2 - padding, y - textHeight/2 - padding, 
                   textWidth + padding*2, textHeight + padding*2)
    
    // Text with glass effect
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)'
    ctx.lineWidth = 1
    
    ctx.fillText(text, x, y)
    ctx.strokeText(text, x, y)
    
    // Restore state
    ctx.restore()
  },

  // Transparent effect - semi-transparent text
  applyTransparentEffect: (ctx, text, x, y, color, opacity = 0.5) => {
    ctx.save()
    ctx.globalAlpha = opacity
    ctx.fillStyle = color
    ctx.fillText(text, x, y)
    ctx.restore()
  },

  // Invisible/Outline effect - only text outline visible
  applyInvisibleEffect: (ctx, text, x, y, color, lineWidth = 3) => {
    ctx.save()
    ctx.strokeStyle = color
    ctx.lineWidth = lineWidth
    ctx.fillStyle = 'transparent'
    ctx.strokeText(text, x, y)
    ctx.restore()
  },

  // Neon glow effect
  applyNeonEffect: (ctx, text, x, y, color, glowSize = 10) => {
    ctx.save()
    
    // Create multiple glow layers
    for (let i = glowSize; i > 0; i--) {
      ctx.shadowColor = color
      ctx.shadowBlur = i * 2
      ctx.fillStyle = color
      ctx.fillText(text, x, y)
    }
    
    // Final bright text
    ctx.shadowBlur = 0
    ctx.fillStyle = '#ffffff'
    ctx.fillText(text, x, y)
    
    ctx.restore()
  },

  // 3D effect
  apply3DEffect: (ctx, text, x, y, color, depth = 5) => {
    ctx.save()
    
    // Draw shadow layers
    for (let i = depth; i > 0; i--) {
      ctx.fillStyle = `rgba(0, 0, 0, ${0.1 * (depth - i + 1)})`
      ctx.fillText(text, x + i, y + i)
    }
    
    // Draw main text
    ctx.fillStyle = color
    ctx.fillText(text, x, y)
    
    ctx.restore()
  },

  // Gradient text effect
  applyGradientEffect: (ctx, text, x, y, colors = ['#ff0000', '#00ff00', '#0000ff']) => {
    const textWidth = ctx.measureText(text).width
    const gradient = ctx.createLinearGradient(x - textWidth/2, y, x + textWidth/2, y)
    
    colors.forEach((color, index) => {
      gradient.addColorStop(index / (colors.length - 1), color)
    })
    
    ctx.fillStyle = gradient
    ctx.fillText(text, x, y)
  },

  // Chrome/metallic effect
  applyChromeEffect: (ctx, text, x, y, fontSize) => {
    ctx.save()
    
    const textWidth = ctx.measureText(text).width
    const gradient = ctx.createLinearGradient(x - textWidth/2, y - fontSize/2, x + textWidth/2, y + fontSize/2)
    
    gradient.addColorStop(0, '#eee')
    gradient.addColorStop(0.2, '#999')
    gradient.addColorStop(0.5, '#fff')
    gradient.addColorStop(0.8, '#999')
    gradient.addColorStop(1, '#eee')
    
    ctx.fillStyle = gradient
    ctx.fillText(text, x, y)
    
    // Add metallic border
    ctx.strokeStyle = '#666'
    ctx.lineWidth = 2
    ctx.strokeText(text, x, y)
    
    ctx.restore()
  }
}

