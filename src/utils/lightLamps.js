import * as THREE from 'three'

// headlight glass in the model
const LAMP_GLASS = 'Color_B02'
const GLOW = new THREE.Color('#fff3d6')

// 0 is off, 1 is fully on
export function lightLamps(scene, brightness) {
  if (!scene.userData.lamps) {
    scene.traverse((object) => {
      if (object.material?.name === LAMP_GLASS) scene.userData.lamps = object.material
    })
    scene.userData.lamps.emissive.copy(GLOW)
  }

  scene.userData.lamps.emissiveIntensity = brightness * 8
}
