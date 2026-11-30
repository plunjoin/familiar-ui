/* Studio softbox environment, prefiltered once per shared renderer. */

import * as THREE from 'three'
import { colorFromCss } from './color'

export function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const envScene = new THREE.Scene()
  envScene.background = colorFromCss('#e2e6ed')
  const planeGeo = new THREE.PlaneGeometry(1, 1)

  const addSoftbox = (
    w: number,
    h: number,
    pos: [number, number, number],
    rot: [number, number, number],
    color: string,
    intensity: number
  ) => {
    const mat = new THREE.MeshBasicMaterial({
      color: colorFromCss(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    })
    const mesh = new THREE.Mesh(planeGeo, mat)
    mesh.scale.set(w, h, 1)
    mesh.position.set(...pos)
    mesh.rotation.set(...rot)
    envScene.add(mesh)
  }

  addSoftbox(26, 8, [0, 13, 4], [Math.PI / 2.3, 0, 0], '#ffffff', 5.4)
  addSoftbox(6, 24, [-14, 1, 5], [0, Math.PI / 2.4, 0], '#ffffff', 4.6)
  addSoftbox(6, 24, [14, 1, 5], [0, -Math.PI / 2.4, 0], '#ffffff', 4.6)
  addSoftbox(26, 12, [0, -13, 3], [-Math.PI / 2.2, 0, 0], '#ffffff', 2.8)
  addSoftbox(10, 26, [-13, 0, -8], [0, Math.PI / 4, 0], '#1e2430', 1.0)
  addSoftbox(10, 26, [13, 0, -8], [0, -Math.PI / 4, 0], '#1e2430', 1.0)

  const pmrem = new THREE.PMREMGenerator(renderer)
  pmrem.compileCubemapShader()
  const envTexture = pmrem.fromScene(envScene, 0.035).texture
  pmrem.dispose()
  return envTexture
}
