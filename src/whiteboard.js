function pointerPosition(event, canvas) {
  const bounds = canvas.getBoundingClientRect()
  return {
    x: event.clientX - bounds.left,
    y: event.clientY - bounds.top,
  }
}

export class Whiteboard {
  #canvas
  #context
  #tool = 'pen'
  #color = '#1d4ed8'
  #lineWidth = 5
  #drawing = false
  #startPoint = null
  #shapeSnapshot = null
  #onChange
  #resizeObserver

  constructor(canvas, onChange) {
    this.#canvas = canvas
    this.#context = canvas.getContext('2d', { willReadFrequently: true })
    this.#onChange = onChange

    this.#resizeObserver = new ResizeObserver(() => this.#resize())
    this.#resizeObserver.observe(canvas)
    this.#resize()

    canvas.addEventListener('pointerdown', this.#startDrawing)
    canvas.addEventListener('pointermove', this.#continueDrawing)
    canvas.addEventListener('pointerup', this.#finishDrawing)
    canvas.addEventListener('pointercancel', this.#finishDrawing)
  }

  get canvas() {
    return this.#canvas
  }

  setTool(tool) {
    this.#tool = tool
  }

  setColor(color) {
    this.#color = color
  }

  setLineWidth(lineWidth) {
    this.#lineWidth = lineWidth
  }

  clear() {
    this.#context.save()
    this.#context.setTransform(1, 0, 0, 1, 0, 0)
    this.#context.clearRect(0, 0, this.#canvas.width, this.#canvas.height)
    this.#context.restore()
    this.#onChange(null)
  }

  exportImage() {
    return this.#canvas.toDataURL('image/png')
  }

  async restore(imageData) {
    this.#context.save()
    this.#context.setTransform(1, 0, 0, 1, 0, 0)
    this.#context.clearRect(0, 0, this.#canvas.width, this.#canvas.height)

    if (!imageData) {
      this.#context.restore()
      return
    }

    const image = new Image()
    await new Promise((resolve, reject) => {
      image.onload = resolve
      image.onerror = reject
      image.src = imageData
    })
    this.#context.drawImage(image, 0, 0, this.#canvas.width, this.#canvas.height)
    this.#context.restore()
  }

  #resize() {
    const bounds = this.#canvas.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return

    const snapshot = this.exportImage()
    const scale = window.devicePixelRatio || 1
    const nextWidth = Math.round(bounds.width * scale)
    const nextHeight = Math.round(bounds.height * scale)

    if (this.#canvas.width === nextWidth && this.#canvas.height === nextHeight) return

    this.#canvas.width = nextWidth
    this.#canvas.height = nextHeight
    this.#context.setTransform(scale, 0, 0, scale, 0, 0)

    if (snapshot) {
      const image = new Image()
      image.onload = () => {
        this.#context.save()
        this.#context.setTransform(1, 0, 0, 1, 0, 0)
        this.#context.drawImage(image, 0, 0, nextWidth, nextHeight)
        this.#context.restore()
      }
      image.src = snapshot
    }
  }

  #prepareStroke() {
    this.#context.lineCap = 'round'
    this.#context.lineJoin = 'round'
    this.#context.lineWidth = this.#lineWidth
    this.#context.strokeStyle = this.#color
    this.#context.globalCompositeOperation = this.#tool === 'eraser' ? 'destination-out' : 'source-over'
  }

  #startDrawing = (event) => {
    if (event.button !== 0) return

    this.#canvas.setPointerCapture(event.pointerId)
    this.#drawing = true
    this.#startPoint = pointerPosition(event, this.#canvas)
    this.#shapeSnapshot = this.#context.getImageData(0, 0, this.#canvas.width, this.#canvas.height)
    this.#prepareStroke()

    if (this.#tool === 'pen' || this.#tool === 'eraser') {
      this.#context.beginPath()
      this.#context.moveTo(this.#startPoint.x, this.#startPoint.y)
    }
  }

  #continueDrawing = (event) => {
    if (!this.#drawing || !this.#startPoint) return

    const point = pointerPosition(event, this.#canvas)
    this.#prepareStroke()

    if (this.#tool === 'pen' || this.#tool === 'eraser') {
      this.#context.lineTo(point.x, point.y)
      this.#context.stroke()
      return
    }

    if (this.#shapeSnapshot) {
      this.#context.putImageData(this.#shapeSnapshot, 0, 0)
    }

    this.#context.globalCompositeOperation = 'source-over'
    this.#context.beginPath()

    if (this.#tool === 'line') {
      this.#context.moveTo(this.#startPoint.x, this.#startPoint.y)
      this.#context.lineTo(point.x, point.y)
    } else {
      this.#context.rect(
        this.#startPoint.x,
        this.#startPoint.y,
        point.x - this.#startPoint.x,
        point.y - this.#startPoint.y,
      )
    }

    this.#context.stroke()
  }

  #finishDrawing = (event) => {
    if (!this.#drawing) return

    this.#drawing = false
    this.#startPoint = null
    this.#shapeSnapshot = null
    this.#context.globalCompositeOperation = 'source-over'

    if (this.#canvas.hasPointerCapture(event.pointerId)) {
      this.#canvas.releasePointerCapture(event.pointerId)
    }

    this.#onChange(this.exportImage())
  }
}
