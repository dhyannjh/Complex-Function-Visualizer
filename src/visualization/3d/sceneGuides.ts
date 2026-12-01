import {
  BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Material,
  OrthographicCamera,
  Scene,
  Sprite,
  SpriteMaterial,
  Vector3,
  ArrowHelper,
  PerspectiveCamera,
} from 'three'
import { DISPLAY_MAGNITUDE_LIMIT, SURFACE_HEIGHT_SCALE } from './surfaceGeometry.ts'

const ACCENT = '#d9782d'
const NEUTRAL = '#595c59'

function disposeMaterial(material: Material | Material[]): void {
  for (const item of Array.isArray(material) ? material : [material]) item.dispose()
}

function makeTextSprite(text: string, color = NEUTRAL, scale = 0.34): Sprite {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 48
  const context = canvas.getContext('2d')
  if (context) {
    context.clearRect(0, 0, canvas.width, canvas.height)
    context.fillStyle = color
    context.font = '600 28px system-ui, sans-serif'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText(text, canvas.width / 2, canvas.height / 2)
  }

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = 'srgb'
  const material = new SpriteMaterial({ map: texture, transparent: true, depthTest: false })
  const sprite = new Sprite(material)
  sprite.scale.set(scale, scale * 0.38, 1)
  return sprite
}

export function createPlotMarkers(): { group: Group; dispose: () => void } {
  const group = new Group()
  const labelSprites: Sprite[] = []
  const tickPositions: number[] = []

  for (let value = -2; value <= 2.001; value += 0.5) {
    tickPositions.push(value, -0.07, 0.015, value, 0.07, 0.015)
    tickPositions.push(-0.07, value, 0.015, 0.07, value, 0.015)

    if (Number.isInteger(value)) {
      const realLabel = makeTextSprite(String(value), NEUTRAL, 0.32)
      realLabel.position.set(value, 2.13, 0.035)
      group.add(realLabel)
      labelSprites.push(realLabel)

      const imaginaryValue = value === 0 ? '0' : `${value}i`
      const imaginaryAxisLabel = makeTextSprite(imaginaryValue, NEUTRAL, 0.32)
      imaginaryAxisLabel.position.set(-2.13, value, 0.035)
      group.add(imaginaryAxisLabel)
      labelSprites.push(imaginaryAxisLabel)
    }
  }

  for (let magnitude = 0; magnitude <= DISPLAY_MAGNITUDE_LIMIT + 0.001; magnitude += 0.5) {
    const height = magnitude * SURFACE_HEIGHT_SCALE
    tickPositions.push(-0.07, 0, height, 0.07, 0, height)

    if (Number.isInteger(magnitude)) {
      const heightLabel = makeTextSprite(String(magnitude), NEUTRAL, 0.3)
      heightLabel.position.set(0.2, 0, height)
      group.add(heightLabel)
      labelSprites.push(heightLabel)
    }
  }

  const tickGeometry = new BufferGeometry()
  tickGeometry.setAttribute('position', new Float32BufferAttribute(tickPositions, 3))
  const tickMaterial = new LineBasicMaterial({ color: '#777a77' })
  const tickLines = new LineSegments(tickGeometry, tickMaterial)
  group.add(tickLines)

  return {
    group,
    dispose: () => {
      tickGeometry.dispose()
      tickMaterial.dispose()
      for (const sprite of labelSprites) {
        const material = sprite.material as SpriteMaterial
        material.map?.dispose()
        material.dispose()
      }
    },
  }
}

export function createOrientationGizmo(): {
  scene: Scene
  camera: OrthographicCamera
  dispose: () => void
} {
  const scene = new Scene()
  scene.background = new Color('#e2e3e1')
  const camera = new OrthographicCamera(-1.65, 1.65, 1.65, -1.65, 0.1, 20)
  camera.position.set(0, 0, 5)
  camera.lookAt(0, 0, 0)

  const axisSpecs = [
    { direction: new Vector3(1, 0, 0), label: 'Re', color: NEUTRAL },
    { direction: new Vector3(0, 1, 0), label: 'Im', color: NEUTRAL },
    { direction: new Vector3(0, 0, 1), label: '|f(z)|', color: ACCENT },
  ]
  const sprites: Sprite[] = []

  for (const axis of axisSpecs) {
    scene.add(new ArrowHelper(axis.direction, new Vector3(), 1.05, axis.color, 0.2, 0.13))
    const label = makeTextSprite(axis.label, axis.color, axis.label.length > 3 ? 0.58 : 0.42)
    label.position.copy(axis.direction).multiplyScalar(1.38)
    scene.add(label)
    sprites.push(label)
  }

  return {
    scene,
    camera,
    dispose: () => {
      scene.traverse((object) => {
        if (object instanceof ArrowHelper) {
          object.line.geometry.dispose()
          object.cone.geometry.dispose()
          disposeMaterial(object.line.material)
          disposeMaterial(object.cone.material)
        }
      })
      for (const sprite of sprites) {
        const material = sprite.material as SpriteMaterial
        material.map?.dispose()
        material.dispose()
      }
    },
  }
}

export function syncOrientationCamera(
  mainCamera: PerspectiveCamera,
  target: Vector3,
  gizmoCamera: OrthographicCamera,
): void {
  gizmoCamera.position.copy(mainCamera.position).sub(target).normalize().multiplyScalar(5)
  gizmoCamera.quaternion.copy(mainCamera.quaternion)
  gizmoCamera.up.copy(mainCamera.up)
  gizmoCamera.updateMatrixWorld()
}
