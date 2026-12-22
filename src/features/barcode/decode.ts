import BinaryBitmap from '@zxing/library/esm/core/BinaryBitmap'
import HybridBinarizer from '@zxing/library/esm/core/common/HybridBinarizer'
import RGBLuminanceSource from '@zxing/library/esm/core/RGBLuminanceSource'
import MultiFormatUPCEANReader from '@zxing/library/esm/core/oned/MultiFormatUPCEANReader'
import BarcodeFormat from '@zxing/library/esm/core/BarcodeFormat'
import UPCEReader from '@zxing/library/esm/core/oned/UPCEReader'
import { validCode } from './product'

const reader = new MultiFormatUPCEANReader()
export function decode(source: HTMLVideoElement | ImageBitmap) {
  const video = source instanceof HTMLVideoElement
  const width = video ? source.videoWidth : source.width
  const height = video ? source.videoHeight : source.height
  if (!width || !height) return
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, 1280 / Math.max(width, height))
  const w = canvas.width = Math.round(width * scale)
  const h = canvas.height = Math.round(height * scale)
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(source, 0, 0, w, h)
  const pixels = ctx.getImageData(0, 0, w, h).data
  const luminance = new RGBLuminanceSource(new Int32Array(pixels.buffer), w, h)
  try {
    const result = reader.decode(new BinaryBitmap(new HybridBinarizer(luminance)))
    const code = result.getBarcodeFormat() === BarcodeFormat.UPC_E
      ? UPCEReader.convertUPCEtoUPCA(result.getText()) : result.getText()
    if (validCode(code)) return code
  } catch { /* No readable barcode in this frame. */ }
}
