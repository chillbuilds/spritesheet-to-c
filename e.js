const sharp = require('sharp')
const fs = require('fs')
fs.writeFileSync('./bitmaps.h', '')

const spriteSheet = 'gunnerDeath.png'
const imageName = spriteSheet.split('.')[0]
const imageWidth = 24
const imageHeight = 20
const totalImages = 6

const THRESHOLD = 128

function packBitsToBytes(bits) {
  const bytes = []
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0
    for (let b = 0; b < 8 && i + b < bits.length; b++) {
      byte = (byte << 1) | bits[i + b]
    }
    // pad last byte
    const remaining = bits.length - i
    if (remaining < 8) byte <<= (8 - remaining)
    bytes.push(byte)
  }
  return bytes
}

(async () => {
  // load once only for metadata
  const meta = await sharp(spriteSheet).metadata()

  for (let f = 0; f < totalImages; f++) {
    const x = f * imageWidth

    // IMPORTANT: create a fresh sharp() instance for each extract
    const { data } = await sharp(spriteSheet)
      .extract({ left: x, top: 0, width: imageWidth, height: imageHeight })
      .raw()
      .toBuffer({ resolveWithObject: true })

    const bits = []

    // data = [r,g,b,r,g,b,...]
    for (let i = 0; i < data.length; i += 3) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      const brightness = (r + g + b) / 3
      const bit = brightness < THRESHOLD ? 1 : 0
      bits.push(bit)
    }

    const bytes = packBitsToBytes(bits)

    const arrayName = `${imageName}${f + 1}`
    const byteStr = bytes
      .map(b => `0x${b.toString(16).padStart(2, '0')}`)
      .join(', ')

    const output = `
const unsigned char ${arrayName} [] PROGMEM = { // ${imageWidth} x ${imageHeight}
  ${byteStr}
};`

    fs.appendFileSync('./bitmaps.h', output.trim() + '\n')
    console.log(`exported ${arrayName} frame`)
  }
})().then(() => {
    let headerArrayObj = 
`const int ${imageName}ArrayLength = ${totalImages};
const unsigned char* ${imageName}Array[${imageName}ArrayLength] = { \n`

    for(let i = 0; i < totalImages; i++){
        if(i >= totalImages - 1){
            headerArrayObj += '\t' + imageName + (i + 1) 
        }else{
            headerArrayObj += '\t' + imageName + (i + 1) + ',\n' 
        }
    }
    headerArrayObj += `\n};`
    fs.appendFileSync('./bitmaps.h', '\n' + headerArrayObj);
})
