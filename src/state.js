export function createSlide(number) {
  return {
    id: crypto.randomUUID(),
    name: `Slide ${number}`,
    imageData: null,
    pattern: 'plain',
  }
}

export function nextSlideNumber(slides) {
  const usedNumbers = slides
    .map((slide) => Number(slide.name.replace(/^Slide\s+/, '')))
    .filter(Number.isFinite)

  return Math.max(0, ...usedNumbers) + 1
}
