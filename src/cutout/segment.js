import { InteractiveSegmenter } from '@mediapipe/tasks-vision'
import wasmLoaderPath from '../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js?url'
import wasmBinaryPath from '../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm?url'
import modelAssetPath from './magic_touch.tflite?url'

let pending

// A second, unrelated object can also have high confidence. Follow the connected
// foreground under the pointer, retaining its soft edges. If the tap missed the
// foreground (for example inside a handle), keep the model's prediction.
function isolate(alpha, w, h, x, y) {
  const start = Math.floor(y * h) * w + Math.floor(x * w)
  if (alpha[start] < 128) return alpha
  const queue = new Uint32Array(alpha.length)
  const kept = new Uint8ClampedArray(alpha.length)
  let end = 0
  function visit(i) {
    if (alpha[i] && !kept[i]) {
      kept[i] = alpha[i]
      queue[end++] = i
    }
  }
  visit(start)
  for (let head = 0; head < end; head++) {
    const i = queue[head]
    if (i % w) visit(i - 1)
    if (i % w < w - 1) visit(i + 1)
    if (i >= w) visit(i - w)
    if (i < alpha.length - w) visit(i + w)
  }
  return kept
}

function load() {
  if (!pending) {
    pending = InteractiveSegmenter.createFromOptions(
      { wasmLoaderPath, wasmBinaryPath },
      { baseOptions: { modelAssetPath }, outputConfidenceMasks: true },
    ).catch((error) => {
      pending = null
      throw error
    })
  }
  return pending
}

// Coordinates are fractions of the uncropped photo. Keep inference memory independent
// of print resolution and copy out the result before MediaPipe frees the masks.
export async function segment(photo, x, y) {
  const task = await load()
  const input = document.createElement('canvas')
  const scale = Math.min(1, 1280 / Math.max(photo.width, photo.height))
  input.width = Math.max(1, Math.round(photo.width * scale))
  input.height = Math.max(1, Math.round(photo.height * scale))
  const ctx = input.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, input.width, input.height)
  ctx.drawImage(photo, 0, 0, input.width, input.height)
  let result
  task.segment(input, { keypoint: { x, y } }, ({ confidenceMasks }) => {
    const mask = confidenceMasks[1] || confidenceMasks[0]
    const pixels = mask.getAsFloat32Array()
    const alpha = new Uint8ClampedArray(pixels.length)
    for (let i = 0; i < pixels.length; i++) {
      alpha[i] = (pixels[i] - 0.32) * (255 / 0.36)
    }
    const { width, height } = mask
    result = { alpha: isolate(alpha, width, height, x, y), width, height }
  })
  return result
}
