import * as THREE from 'three'

// how many times the tread pattern repeats around the tyre
const REPEATS = 36

// Height map for one slice of tyre: sidewall, tread, sidewall from top to bottom
function drawTread() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 1024
  const draw = canvas.getContext('2d')

  const block = (color, x, y, width, height) => {
    draw.fillStyle = color
    draw.fillRect(x, y, width, height)
  }

  block('#999', 0, 0, 256, 1024)

  for (const side of [0, 1]) {
    draw.save()
    if (side) {
      draw.translate(0, 1024)
      draw.scale(1, -1)
    }

    // rings and fine ribs on the sidewall
    block('#fff', 0, 34, 256, 10)
    block('#444', 0, 150, 256, 5)
    block('#444', 0, 204, 256, 5)
    for (let x = 0; x < 256; x += 32) block('#ddd', x, 160, 14, 40)

    // slanted cuts at the shoulder, then a groove around the tyre
    draw.strokeStyle = '#000'
    draw.lineWidth = 16
    for (const x of [-128, 0, 128, 256]) {
      draw.beginPath()
      draw.moveTo(x, 232)
      draw.lineTo(x + 70, 372)
      draw.stroke()
    }
    block('#000', 0, 396, 256, 26)
    draw.restore()
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.repeat.set(REPEATS, 1)
  texture.anisotropy = 8
  return texture
}

export function createWheelMaterials() {
  return {
    // rubber hardly shines, or the neon lights turn it purple
    rubber: new THREE.MeshPhysicalMaterial({
      name: 'rubber',
      color: '#1c1c1e',
      roughness: 0.9,
      specularIntensity: 0.35,
      bumpMap: drawTread(),
      bumpScale: 3
    }),
    rim: new THREE.MeshStandardMaterial({
      name: 'rim',
      color: '#34363b',
      metalness: 0.9,
      roughness: 0.4
    }),
    plastic: new THREE.MeshPhysicalMaterial({
      name: 'plastic',
      color: '#0d0d0f',
      roughness: 0.8,
      specularIntensity: 0.08
    })
  }
}
