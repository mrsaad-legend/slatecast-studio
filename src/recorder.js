import { drawPattern } from './patterns.js'

export class CanvasRecorder {
  #mediaRecorder = null
  #animationFrame = null
  #microphoneStream = null
  #canvasStream = null
  #recordingUrl = null
  #onStateChange

  constructor(onStateChange) {
    this.#onStateChange = onStateChange
  }

  get active() {
    return this.#mediaRecorder?.state === 'recording'
  }

  get recordingUrl() {
    return this.#recordingUrl
  }

  async start({ whiteboardCanvas, cameraVideo, pattern, includeCamera, includeMicrophone }) {
    if (!('MediaRecorder' in window) || typeof whiteboardCanvas.captureStream !== 'function') {
      throw new Error('This browser does not support canvas recording.')
    }

    const outputCanvas = document.createElement('canvas')
    outputCanvas.width = 1600
    outputCanvas.height = 900
    const outputContext = outputCanvas.getContext('2d')
    if (!outputContext) throw new Error('The recording canvas could not be created.')

    const drawFrame = () => {
      drawPattern(outputContext, outputCanvas.width, outputCanvas.height, pattern())
      outputContext.drawImage(whiteboardCanvas, 0, 0, outputCanvas.width, outputCanvas.height)

      if (includeCamera && cameraVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        const width = 320
        const height = 180
        const padding = 32
        const x = outputCanvas.width - width - padding
        const y = outputCanvas.height - height - padding

        outputContext.save()
        outputContext.shadowColor = 'rgba(15, 23, 42, 0.24)'
        outputContext.shadowBlur = 24
        outputContext.fillStyle = '#ffffff'
        outputContext.fillRect(x - 3, y - 3, width + 6, height + 6)
        outputContext.translate(x + width, y)
        outputContext.scale(-1, 1)
        outputContext.drawImage(cameraVideo, 0, 0, width, height)
        outputContext.restore()
      }

      this.#animationFrame = requestAnimationFrame(drawFrame)
    }

    drawFrame()

    const canvasStream = outputCanvas.captureStream(30)
    this.#canvasStream = canvasStream
    const tracks = [...canvasStream.getVideoTracks()]

    if (includeMicrophone) {
      this.#microphoneStream = await navigator.mediaDevices.getUserMedia({ audio: true })
      tracks.push(...this.#microphoneStream.getAudioTracks())
    }

    const combinedStream = new MediaStream(tracks)
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
      ? 'video/webm;codecs=vp9,opus'
      : 'video/webm'
    const chunks = []
    const recorder = new MediaRecorder(combinedStream, { mimeType })

    recorder.addEventListener('dataavailable', (event) => {
      if (event.data.size > 0) chunks.push(event.data)
    })

    recorder.addEventListener('stop', () => {
      this.#stopFrameLoop()
      this.#stopMicrophone()
      combinedStream.getTracks().forEach((track) => track.stop())
      this.#canvasStream = null

      if (this.#recordingUrl) URL.revokeObjectURL(this.#recordingUrl)
      this.#recordingUrl = URL.createObjectURL(new Blob(chunks, { type: mimeType }))
      this.#onStateChange({ active: false, recordingUrl: this.#recordingUrl })
    })

    this.#mediaRecorder = recorder
    recorder.start(250)
    this.#onStateChange({ active: true, recordingUrl: this.#recordingUrl })
  }

  stop() {
    if (this.#mediaRecorder?.state === 'recording') {
      this.#mediaRecorder.stop()
    }
  }

  cancelPendingResources() {
    this.#stopFrameLoop()
    this.#stopMicrophone()
    this.#canvasStream?.getTracks().forEach((track) => track.stop())
    this.#canvasStream = null
  }

  #stopFrameLoop() {
    if (this.#animationFrame) cancelAnimationFrame(this.#animationFrame)
    this.#animationFrame = null
  }

  #stopMicrophone() {
    this.#microphoneStream?.getTracks().forEach((track) => track.stop())
    this.#microphoneStream = null
  }
}
