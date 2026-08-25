export function drawPattern(context, width, height, pattern) {
  context.save()
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, width, height)

  if (pattern === 'grid') {
    context.strokeStyle = '#e8edf4'
    context.lineWidth = 1
    const step = 42
    context.beginPath()
    for (let x = 0; x <= width; x += step) {
      context.moveTo(x, 0)
      context.lineTo(x, height)
    }
    for (let y = 0; y <= height; y += step) {
      context.moveTo(0, y)
      context.lineTo(width, y)
    }
    context.stroke()
  }

  if (pattern === 'dots') {
    context.fillStyle = '#cbd5e1'
    const step = 36
    for (let x = step / 2; x <= width; x += step) {
      for (let y = step / 2; y <= height; y += step) {
        context.beginPath()
        context.arc(x, y, 1.8, 0, Math.PI * 2)
        context.fill()
      }
    }
  }

  context.restore()
}
