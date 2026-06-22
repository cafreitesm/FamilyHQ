import sharp from 'sharp'

// Full-bleed (sin esquinas redondeadas: iOS aplica su propia máscara).
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 100 100">
  <defs><linearGradient id="g" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
    <stop stop-color="#FF8A5C"/><stop offset=".55" stop-color="#FF5C8A"/><stop offset="1" stop-color="#C44FD0"/>
  </linearGradient></defs>
  <rect width="100" height="100" fill="url(#g)"/>
  <path d="M16 50 L50 22 L84 50" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <circle cx="38" cy="64" r="9" fill="#fff"/>
  <circle cx="62" cy="64" r="9" fill="#ffffff99"/>
  <path d="M24 84 C24 75 30 70 38 70 C46 70 52 75 52 84" fill="#fff"/>
  <path d="M48 84 C48 75 54 70 62 70 C70 70 76 75 76 84" fill="#ffffff99"/>
</svg>`

const out = 'public/apple-touch-icon.png'
const info = await sharp(Buffer.from(svg)).png().toFile(out)
console.log('ok', out, info.width + 'x' + info.height)
