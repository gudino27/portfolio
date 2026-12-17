// A device that says it is modest (few cores, little memory) or a phone-sized screen draws the 3D scenes
// with fewer points and at a lower resolution, so the page stays smooth on older hardware.
export const lowEnd = () =>
  typeof navigator !== 'undefined' &&
  ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4)

export const pixelRatio = () => Math.min(window.devicePixelRatio || 1, lowEnd() ? 1.25 : 2)
