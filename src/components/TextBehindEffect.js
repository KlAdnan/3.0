class TextBehindEffect {
    constructor(options = {}) {
        this.defaultOptions = {
            // Background removal
            tolerance: 30,
            edgeSmoothing: true,
            backgroundSamples: 4,
            
            // Text styling
            fontSize: 60,
            fontFamily: 'Arial Black',
            textColor: '#FF4444',
            strokeColor: '#FFFFFF',
            strokeWidth: 2,
            
            // Effects
            shadowEnabled: true,
            shadowColor: 'rgba(0,0,0,0.6)',
            shadowBlur: 6,
            shadowOffsetX: 3,
            shadowOffsetY: 3,
            
            // Performance
            maxImageSize: 2048,
            useWorker: false
        };
        
        this.options = { ...this.defaultOptions, ...options };
        this.cache = new Map();
    }

    /**
     * Main function to create text-behind effect
     * @param {HTMLImageElement|HTMLCanvasElement} source - Source image
     * @param {string} text - Text to place behind subject
     * @param {Object} customOptions - Override default options
     * @returns {Promise} - Canvas with effect applied
     */
    async createEffect(source, text, customOptions = {}) {
        const options = { ...this.options, ...customOptions };
        
        try {
            // Validate inputs
            this.validateInputs(source, text);
            
            // Create optimized canvas
            const canvas = this.createOptimizedCanvas(source, options);
            const ctx = canvas.getContext('2d', { alpha: true, willReadFrequently: false });
            
            // Draw source image
            ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
            
            // Apply background removal if needed
            if (options.removeBackground) {
                await this.removeBackgroundAdvanced(ctx, canvas, options);
            }
            
            // Create text layer with advanced styling
            const textCanvas = this.createTextLayer(canvas, text, options);
            
            // Apply the behind effect using optimized compositing
            this.applyBehindEffect(ctx, textCanvas, options);
            
            return canvas;
            
        } catch (error) {
            console.error('TextBehindEffect Error:', error);
            throw new Error(`Failed to create effect: ${error.message}`);
        }
    }

    /**
     * Advanced background removal with edge detection and smoothing
     */
    async removeBackgroundAdvanced(ctx, canvas, options) {
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        const width = canvas.width;
        const height = canvas.height;
        
        // Sample background colors from corners
        const bgColors = this.sampleBackgroundColors(data, width, height, options.backgroundSamples);
        
        // Create alpha mask with edge detection
        const alphaMask = new Uint8Array(width * height);
        
        // First pass: mark obvious background pixels
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const idx = (y * width + x) * 4;
                const pixel = [data[idx], data[idx + 1], data[idx + 2]];
                
                // Check if pixel matches background
                let isBackground = false;
                for (const bgColor of bgColors) {
                    if (this.colorDistance(pixel, bgColor) < options.tolerance) {
                        isBackground = true;
                        break;
                    }
                }
                
                alphaMask[y * width + x] = isBackground ? 0 : 255;
            }
        }
        
        // Apply edge smoothing
        if (options.edgeSmoothing) {
            this.smoothEdges(alphaMask, width, height);
        }
        
        // Apply alpha mask to image data
        for (let i = 0; i < alphaMask.length; i++) {
            data[i * 4 + 3] = alphaMask[i];
        }
        
        ctx.putImageData(imageData, 0, 0);
    }

    /**
     * Sample background colors from image corners
     */
    sampleBackgroundColors(data, width, height, samples) {
        const colors = [];
        const samplePoints = [
            [0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1],
            [Math.floor(width / 2), 0], [Math.floor(width / 2), height - 1],
            [0, Math.floor(height / 2)], [width - 1, Math.floor(height / 2)]
        ];
        
        for (let i = 0; i < Math.min(samples, samplePoints.length); i++) {
            const [x, y] = samplePoints[i];
            const idx = (y * width + x) * 4;
            colors.push([data[idx], data[idx + 1], data[idx + 2]]);
        }
        
        return colors;
    }

    /**
     * Calculate color distance between two RGB colors
     */
    colorDistance(color1, color2) {
        const [r1, g1, b1] = color1;
        const [r2, g2, b2] = color2;
        return Math.sqrt(
            Math.pow(r1 - r2, 2) + 
            Math.pow(g1 - g2, 2) + 
            Math.pow(b1 - b2, 2)
        );
    }

    /**
     * Smooth edges of alpha mask
     */
    smoothEdges(alphaMask, width, height) {
        const smoothed = new Uint8Array(alphaMask);
        
        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                const idx = y * width + x;
                
                if (alphaMask[idx] > 0 && alphaMask[idx] < 255) {
                    let bgNeighbors = 0;
                    
                    // Check 3x3 neighborhood
                    for (let dy = -1; dy <= 1; dy++) {
                        for (let dx = -1; dx <= 1; dx++) {
                            const nIdx = (y + dy) * width + (x + dx);
                            if (alphaMask[nIdx] === 0) bgNeighbors++;
                        }
                    }
                    
                    // Apply gradient alpha based on neighbors
                    if (bgNeighbors > 0) {
                        const alpha = Math.max(0, 255 - (bgNeighbors * 32));
                        smoothed[idx] = alpha;
                    }
                }
            }
        }
        
        alphaMask.set(smoothed);
    }

    /**
     * Create advanced text layer with multiple effects
     */
    createTextLayer(sourceCanvas, text, options) {
        const textCanvas = document.createElement('canvas');
        textCanvas.width = sourceCanvas.width;
        textCanvas.height = sourceCanvas.height;
        const ctx = textCanvas.getContext('2d');
        
        // Enable high-quality text rendering
        ctx.textRenderingOptimization = 'optimizeQuality';
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        
        // Calculate responsive font size
        const fontSize = this.calculateOptimalFontSize(text, sourceCanvas, options);
        
        // Apply text styling
        ctx.font = `${fontSize}px ${options.fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        const centerX = textCanvas.width / 2;
        const centerY = textCanvas.height / 2;
        
        // Apply shadow if enabled
        if (options.shadowEnabled) {
            ctx.shadowColor = options.shadowColor;
            ctx.shadowBlur = options.shadowBlur;
            ctx.shadowOffsetX = options.shadowOffsetX;
            ctx.shadowOffsetY = options.shadowOffsetY;
        }
        
        // Draw stroke outline
        if (options.strokeWidth > 0) {
            ctx.strokeStyle = options.strokeColor;
            ctx.lineWidth = options.strokeWidth;
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';
            ctx.strokeText(text, centerX, centerY);
        }
        
        // Draw main text
        ctx.fillStyle = options.textColor;
        ctx.fillText(text, centerX, centerY);
        
        return textCanvas;
    }

    /**
     * Calculate optimal font size based on canvas dimensions
     */
    calculateOptimalFontSize(text, canvas, options) {
        const baseSize = Math.min(canvas.width, canvas.height) * 0.15;
        const lengthFactor = Math.max(0.5, 1 - (text.length - 6) * 0.05);
        return Math.floor(baseSize * lengthFactor);
    }

    /**
     * Apply behind effect with optimized compositing
     */
    applyBehindEffect(ctx, textCanvas, options) {
        // Save current state
        ctx.save();
        
        // Use destination-over for behind effect
        ctx.globalCompositeOperation = 'destination-over';
        
        // Apply any additional blending if specified
        if (options.blendMode) {
            ctx.globalCompositeOperation = options.blendMode;
        }
        
        // Draw text behind subject
        ctx.drawImage(textCanvas, 0, 0);
        
        // Restore normal compositing
        ctx.restore();
    }

    /**
     * Create optimized canvas with proper sizing
     */
    createOptimizedCanvas(source, options) {
        const canvas = document.createElement('canvas');
        
        // Calculate optimal dimensions
        let { width, height } = this.calculateCanvasDimensions(source, options);
        
        canvas.width = width;
        canvas.height = height;
        
        // Optimize for high DPI displays
        const dpr = window.devicePixelRatio || 1;
        if (dpr > 1) {
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            canvas.width = width * dpr;
            canvas.height = height * dpr;
            
            const ctx = canvas.getContext('2d');
            ctx.scale(dpr, dpr);
        }
        
        return canvas;
    }

    /**
     * Calculate optimal canvas dimensions
     */
    calculateCanvasDimensions(source, options) {
        let width = source.width || source.videoWidth;
        let height = source.height || source.videoHeight;
        
        // Scale down large images for performance
        if (Math.max(width, height) > options.maxImageSize) {
            const scale = options.maxImageSize / Math.max(width, height);
            width *= scale;
            height *= scale;
        }
        
        return { width: Math.floor(width), height: Math.floor(height) };
    }

    /**
     * Input validation
     */
    validateInputs(source, text) {
        if (!source) {
            throw new Error('Source image is required');
        }
        
        if (!text || typeof text !== 'string') {
            throw new Error('Valid text string is required');
        }
        
        if (text.length > 50) {
            console.warn('Text is quite long, consider shorter text for better results');
        }
    }

    /**
     * Batch process multiple images
     */
    async batchProcess(sources, texts, options = {}) {
        const results = [];
        const batchOptions = { ...this.options, ...options };
        
        for (let i = 0; i < sources.length; i++) {
            const source = sources[i];
            const text = texts[i] || texts[0]; // Use first text if not enough texts provided
            
            try {
                const result = await this.createEffect(source, text, batchOptions);
                results.push({ success: true, result, index: i });
            } catch (error) {
                results.push({ success: false, error: error.message, index: i });
            }
        }
        
        return results;
    }
}

export default TextBehindEffect;

