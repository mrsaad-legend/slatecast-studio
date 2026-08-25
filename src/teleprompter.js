export class Teleprompter {
  #scriptInput
  #preview
  #copy
  #speedInput
  #toggleButton
  #timer = null

  constructor({ scriptInput, preview, copy, speedInput, toggleButton }) {
    this.#scriptInput = scriptInput
    this.#preview = preview
    this.#copy = copy
    this.#speedInput = speedInput
    this.#toggleButton = toggleButton

    this.#copy.textContent = this.#scriptInput.value
    this.#scriptInput.addEventListener('input', () => {
      this.#copy.textContent = this.#scriptInput.value
    })
    this.#toggleButton.addEventListener('click', () => this.toggle())
  }

  toggle() {
    if (this.#timer) {
      this.stop()
      return
    }

    this.#toggleButton.textContent = 'Pause'
    const tick = () => {
      this.#preview.scrollTop += 1
      const delay = Math.max(16, 90 - Number(this.#speedInput.value))
      this.#timer = window.setTimeout(tick, delay)
    }
    tick()
  }

  stop() {
    if (this.#timer) window.clearTimeout(this.#timer)
    this.#timer = null
    this.#toggleButton.textContent = 'Play'
  }
}
