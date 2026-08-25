export class CameraController {
  #video
  #preview
  #stream = null

  constructor(video, preview) {
    this.#video = video
    this.#preview = preview
  }

  get stream() {
    return this.#stream
  }

  get enabled() {
    return Boolean(this.#stream)
  }

  async start() {
    if (this.#stream) return this.#stream

    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    })

    this.#stream = stream
    this.#video.srcObject = stream
    this.#preview.hidden = false
    return stream
  }

  stop() {
    this.#stream?.getTracks().forEach((track) => track.stop())
    this.#stream = null
    this.#video.srcObject = null
    this.#preview.hidden = true
  }
}
