// Photos are made ready here, not on the server: a phone photo becomes a tenth of its size before it is
// sent, and the server never has to open a file from a stranger.

const PORTRAIT_WIDTH = 1000
const LANDSCAPE_WIDTH = 1600

// A long screenshot (1170 x 12766 from a health app) shrunk whole would be unreadable for the AI,
// so it is cut into parts that overlap a little: a line on the edge is whole in one of them.
const MAX_PART_HEIGHT = 2500
const OVERLAP = 80

export const MAX_PHOTOS = 5
const MAX_PARTS = 20

/** The message can be shown to the person. */
export class PhotoError extends Error {}

export interface Size {
  width: number
  height: number
}

/** The size to shrink to and the top of each part. */
export function planParts({ width, height }: Size): Size & { tops: number[]; partHeight: number } {
  const target = Math.min(width, height > width ? PORTRAIT_WIDTH : LANDSCAPE_WIDTH)
  const fullHeight = Math.max(1, Math.round((height * target) / width))
  if (fullHeight <= MAX_PART_HEIGHT) return { width: target, height: fullHeight, tops: [0], partHeight: fullHeight }

  const tops: number[] = []
  for (let top = 0; ; top += MAX_PART_HEIGHT - OVERLAP) {
    tops.push(top)
    if (top + MAX_PART_HEIGHT >= fullHeight) break
  }
  return { width: target, height: fullHeight, tops, partHeight: MAX_PART_HEIGHT }
}

// Reads only the beginning of the file, without unpacking all the pixels.
function readSize(file: File): Promise<Size> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve({ width: image.naturalWidth, height: image.naturalHeight })
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error("unreadable"))
    }
    image.src = url
  })
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality))

async function preparePhoto(file: File): Promise<File[]> {
  const plan = planParts(await readSize(file))
  const bitmap = await createImageBitmap(file, { resizeWidth: plan.width, resizeQuality: "high" })
  const parts: File[] = []

  try {
    // Older browsers ignore resizeWidth, so the scale is taken from what really came back.
    const scale = bitmap.width / plan.width

    for (const top of plan.tops) {
      const canvas = document.createElement("canvas")
      canvas.width = plan.width
      canvas.height = Math.min(plan.partHeight, plan.height - top)
      canvas
        .getContext("2d")!
        .drawImage(bitmap, 0, top * scale, bitmap.width, canvas.height * scale, 0, 0, canvas.width, canvas.height)

      // Safari cannot write WebP and silently answers with PNG, which is too heavy for a photo.
      let blob = await toBlob(canvas, "image/webp", 0.85)
      if (blob?.type !== "image/webp") blob = await toBlob(canvas, "image/jpeg", 0.92)
      if (!blob) throw new Error("not encoded")

      parts.push(new File([blob], `part${parts.length + 1}`, { type: blob.type }))
    }
  } finally {
    bitmap.close()
  }
  return parts
}

export async function preparePhotos(files: File[]): Promise<File[]> {
  const parts: File[] = []

  // One after another: five big photos open at the same time are too much for an older phone.
  for (const file of files) {
    try {
      parts.push(...(await preparePhoto(file)))
    } catch {
      throw new PhotoError(
        /\.(heic|heif)$/i.test(file.name) || /hei[cf]/.test(file.type)
          ? `This browser cannot open “${file.name}”, an iPhone photo in HEIC. Send it as JPEG.`
          : `“${file.name}” cannot be opened as a photo.`,
      )
    }
  }

  if (parts.length > MAX_PARTS) throw new PhotoError("That is too much to read at once. Try fewer or shorter screenshots.")
  return parts
}
