import { Resvg } from '@resvg/resvg-js'
import { readFileSync, writeFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const svgContent = readFileSync(join(__dirname, '../public/favicon.svg'), 'utf-8')

function renderPng(size: number): Buffer {
  const resvg = new Resvg(svgContent, { fitTo: { mode: 'width', value: size } })
  return Buffer.from(resvg.render().asPng())
}

function createIco(images: { size: number; data: Buffer }[]): Buffer {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(images.length, 4)

  let imageOffset = 6 + 16 * images.length
  const dirs = images.map(({ size, data }) => {
    const dir = Buffer.alloc(16)
    dir.writeUInt8(size >= 256 ? 0 : size, 0)
    dir.writeUInt8(size >= 256 ? 0 : size, 1)
    dir.writeUInt8(0, 2)
    dir.writeUInt8(0, 3)
    dir.writeUInt16LE(1, 4)
    dir.writeUInt16LE(32, 6)
    dir.writeUInt32LE(data.length, 8)
    dir.writeUInt32LE(imageOffset, 12)
    imageOffset += data.length
    return dir
  })

  return Buffer.concat([header, ...dirs, ...images.map(i => i.data)])
}

const png16 = renderPng(16)
const png32 = renderPng(32)
const png48 = renderPng(48)
const png180 = renderPng(180)

const publicDir = join(__dirname, '../public')
writeFileSync(join(publicDir, 'favicon-16x16.png'), png16)
writeFileSync(join(publicDir, 'favicon-32x32.png'), png32)
writeFileSync(join(publicDir, 'apple-touch-icon.png'), png180)
writeFileSync(join(publicDir, 'favicon.ico'), createIco([
  { size: 16, data: png16 },
  { size: 32, data: png32 },
  { size: 48, data: png48 },
]))

console.log('Generated: favicon.ico, favicon-16x16.png, favicon-32x32.png, apple-touch-icon.png')
