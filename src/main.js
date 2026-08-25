import { CameraController } from './camera.js'
import { CanvasRecorder } from './recorder.js'
import { createSlide, nextSlideNumber } from './state.js'
import { Teleprompter } from './teleprompter.js'
import { Whiteboard } from './whiteboard.js'

const elements = {
  addSlide: document.querySelector('#add-slide'),
  slideList: document.querySelector('#slide-list'),
  activeSlideName: document.querySelector('#active-slide-name'),
  canvasShell: document.querySelector('#canvas-shell'),
  whiteboardCanvas: document.querySelector('#whiteboard'),
  toolGrid: document.querySelector('#tool-grid'),
  strokeColor: document.querySelector('#stroke-color'),
  strokeWidth: document.querySelector('#stroke-width'),
  strokeWidthLabel: document.querySelector('#stroke-width-label'),
  canvasPattern: document.querySelector('#canvas-pattern'),
  clearSlide: document.querySelector('#clear-slide'),
  cameraPreview: document.querySelector('#camera-preview'),
  cameraVideo: document.querySelector('#camera-video'),
  includeMicrophone: document.querySelector('#include-microphone'),
  includeCamera: document.querySelector('#include-camera'),
  toggleCamera: document.querySelector('#toggle-camera'),
  recordButton: document.querySelector('#record-button'),
  recordingStatus: document.querySelector('#recording-status'),
  downloadRecording: document.querySelector('#download-recording'),
  recordingError: document.querySelector('#recording-error'),
  promptScript: document.querySelector('#prompt-script'),
  promptPreview: document.querySelector('#prompt-preview'),
  promptCopy: document.querySelector('#prompt-copy'),
  promptSpeed: document.querySelector('#prompt-speed'),
  promptToggle: document.querySelector('#prompt-toggle'),
}

let slides = [createSlide(1)]
let activeSlideId = slides[0].id
let activePattern = slides[0].pattern

const activeSlide = () => slides.find((slide) => slide.id === activeSlideId)

const whiteboard = new Whiteboard(elements.whiteboardCanvas, (imageData) => {
  const slide = activeSlide()
  if (slide) slide.imageData = imageData
  renderSlides()
})

const camera = new CameraController(elements.cameraVideo, elements.cameraPreview)
const recorder = new CanvasRecorder(({ active, recordingUrl }) => {
  elements.recordingStatus.textContent = active ? 'Recording' : 'Ready'
  elements.recordingStatus.classList.toggle('live', active)
  elements.recordButton.textContent = active ? 'Stop recording' : 'Start recording'
  elements.recordButton.classList.toggle('stop', active)
  setRecordingOptionsDisabled(active)

  if (recordingUrl) {
    elements.downloadRecording.href = recordingUrl
    elements.downloadRecording.hidden = false
  }
})

new Teleprompter({
  scriptInput: elements.promptScript,
  preview: elements.promptPreview,
  copy: elements.promptCopy,
  speedInput: elements.promptSpeed,
  toggleButton: elements.promptToggle,
})

function setRecordingOptionsDisabled(disabled) {
  elements.includeMicrophone.disabled = disabled
  elements.includeCamera.disabled = disabled
  elements.toggleCamera.disabled = disabled
}

function saveCurrentSlide() {
  const slide = activeSlide()
  if (slide) slide.imageData = whiteboard.exportImage()
}

async function loadActiveSlide() {
  const slide = activeSlide()
  if (!slide) return

  activePattern = slide.pattern
  elements.activeSlideName.textContent = slide.name
  elements.canvasPattern.value = slide.pattern
  elements.canvasShell.className = `canvas-shell pattern-${slide.pattern}`
  await whiteboard.restore(slide.imageData)
  renderSlides()
}

function renderSlides() {
  elements.slideList.replaceChildren()

  slides.forEach((slide, index) => {
    const card = document.createElement('div')
    card.className = `slide-card${slide.id === activeSlideId ? ' is-active' : ''}`

    const selectButton = document.createElement('button')
    selectButton.type = 'button'
    selectButton.className = 'slide-select'
    selectButton.addEventListener('click', () => selectSlide(slide.id))

    const preview = document.createElement('span')
    preview.className = `slide-preview pattern-${slide.pattern}`

    if (slide.imageData) {
      const image = document.createElement('img')
      image.src = slide.imageData
      image.alt = ''
      preview.append(image)
    }

    const number = document.createElement('span')
    number.textContent = String(index + 1)
    preview.append(number)

    const name = document.createElement('strong')
    name.className = 'slide-name'
    name.textContent = slide.name
    selectButton.append(preview, name)
    card.append(selectButton)

    if (slides.length > 1) {
      const removeButton = document.createElement('button')
      removeButton.type = 'button'
      removeButton.className = 'remove-slide'
      removeButton.textContent = 'Remove'
      removeButton.setAttribute('aria-label', `Remove ${slide.name}`)
      removeButton.addEventListener('click', () => removeSlide(slide.id))
      card.append(removeButton)
    }

    elements.slideList.append(card)
  })
}

async function selectSlide(slideId) {
  if (slideId === activeSlideId) return
  saveCurrentSlide()
  activeSlideId = slideId
  await loadActiveSlide()
}

async function addSlide() {
  saveCurrentSlide()
  const slide = createSlide(nextSlideNumber(slides))
  slides.push(slide)
  activeSlideId = slide.id
  await loadActiveSlide()
}

async function removeSlide(slideId) {
  if (slides.length === 1) return

  const index = slides.findIndex((slide) => slide.id === slideId)
  const fallback = slides[index - 1] ?? slides[index + 1]
  slides = slides.filter((slide) => slide.id !== slideId)

  if (activeSlideId === slideId && fallback) {
    activeSlideId = fallback.id
    await loadActiveSlide()
  } else {
    renderSlides()
  }
}

async function toggleCamera() {
  elements.recordingError.textContent = ''
  try {
    if (camera.enabled) {
      camera.stop()
    } else {
      await camera.start()
    }
    elements.toggleCamera.textContent = camera.enabled ? 'Disable camera' : 'Enable camera'
  } catch {
    elements.recordingError.textContent = 'Camera access was not available. Check your browser permissions.'
  }
}

async function startRecording() {
  elements.recordingError.textContent = ''

  try {
    if (elements.includeCamera.checked && !camera.enabled) {
      await camera.start()
      elements.toggleCamera.textContent = 'Disable camera'
    }

    await recorder.start({
      whiteboardCanvas: whiteboard.canvas,
      cameraVideo: elements.cameraVideo,
      pattern: () => activePattern,
      includeCamera: elements.includeCamera.checked,
      includeMicrophone: elements.includeMicrophone.checked,
    })
  } catch (error) {
    recorder.cancelPendingResources()
    elements.recordingError.textContent = error instanceof Error
      ? error.message
      : 'Recording could not start. Check your browser permissions.'
  }
}

elements.addSlide.addEventListener('click', addSlide)
elements.clearSlide.addEventListener('click', () => whiteboard.clear())

elements.toolGrid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-tool]')
  if (!button) return

  whiteboard.setTool(button.dataset.tool)
  elements.toolGrid.querySelectorAll('[data-tool]').forEach((toolButton) => {
    toolButton.classList.toggle('is-active', toolButton === button)
  })
})

elements.strokeColor.addEventListener('input', () => {
  whiteboard.setColor(elements.strokeColor.value)
})

elements.strokeWidth.addEventListener('input', () => {
  whiteboard.setLineWidth(Number(elements.strokeWidth.value))
  elements.strokeWidthLabel.textContent = `Stroke ${elements.strokeWidth.value}px`
})

elements.canvasPattern.addEventListener('change', () => {
  const slide = activeSlide()
  if (!slide) return
  slide.pattern = elements.canvasPattern.value
  activePattern = slide.pattern
  elements.canvasShell.className = `canvas-shell pattern-${slide.pattern}`
  renderSlides()
})

elements.includeCamera.addEventListener('change', () => {
  elements.toggleCamera.hidden = !elements.includeCamera.checked
  if (!elements.includeCamera.checked && camera.enabled) {
    camera.stop()
    elements.toggleCamera.textContent = 'Enable camera'
  }
})

elements.toggleCamera.addEventListener('click', toggleCamera)

elements.recordButton.addEventListener('click', () => {
  if (recorder.active) {
    recorder.stop()
  } else {
    startRecording()
  }
})

window.addEventListener('beforeunload', () => {
  camera.stop()
  recorder.cancelPendingResources()
})

loadActiveSlide()
