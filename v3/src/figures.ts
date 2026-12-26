// Draws the 3D figures on the cards of v3.html.
// One WebGL renderer is shared by every card: it draws a figure off screen and
// copies the picture onto the card's own 2D canvas, so a long page stays light on a phone.
import * as THREE from 'three'
import { Library, type Asset, type ClipHeader, type Sex } from './player/asset'
import { equipment, floor, place, primitive, stretch } from './player/index'
import { paintMuscles } from './player/paint'
import { Skin } from './player/skin'

export { ExercisePlayer } from './player/index'

const FOV = 6
const MOST = 0.8

export interface Figure {
  id: string
  skin: Skin
  group: THREE.Group
  body: THREE.BufferGeometry
  props: [joint: number | null, object: THREE.Object3D][]
  parts: THREE.Mesh[]
  rigid: THREE.Mesh[]
  frame: number
  used: number
}

/** Builds the body and the equipment of one clip. */
export async function build(library: Library, id: string, sex: Sex, shares: number[], material: THREE.Material): Promise<Figure> {
  const clip: Asset<ClipHeader> = await library.clip(id, sex)
  const { rig, prop, stationary, pieces = [], rigid = [], parts = [], shadows } = clip.header
  const [bones, moving, fixed, ...machine] = await Promise.all([
    library.rig(rig),
    prop ? library.equipment(prop) : null,
    stationary ? library.equipment(stationary) : null,
    ...[...pieces.map(([name]) => name), ...rigid].map((name) => library.equipment(name)),
  ])
  const skin = new Skin(clip, bones)
  const count = skin.weld.length
  const body = new THREE.BufferGeometry()
  for (const [name, size] of [['position', 3], ['normal', 3], ['paint', 1]] as const) {
    body.setAttribute(name, new THREE.BufferAttribute(new Float32Array(count * size), size))
  }
  body.setAttribute('uv', new THREE.BufferAttribute(bones.array('uv', Uint16Array), 2, true))
  body.setIndex(new THREE.BufferAttribute(skin.indices, 1))
  const group = new THREE.Group()
  const mesh = new THREE.Mesh(body, material)
  mesh.frustumCulled = false
  group.add(mesh)

  if (fixed) group.add(equipment(fixed))
  const props: Figure['props'] = []
  if (moving) {
    const object = equipment(moving)
    const joints = skin.propJoints.length ? skin.propJoints : [null]
    joints.forEach((joint, i) => props.push([joint, i ? object.clone() : object]))
    group.add(...props.map(([, held]) => held))
  }
  const ends: THREE.Mesh[] = []
  for (const part of parts) {
    const object = primitive(part)
    group.add(object)
    if (part.length === 4) ends.push(object)
    else stretch(object, part, 4)
  }
  const turning: THREE.Mesh[] = []
  machine.forEach((asset, i) => {
    const object = equipment(asset!)
    if (i < pieces.length) place(object, pieces[i].slice(1) as number[], 0)
    else turning.push(object)
    group.add(object)
  })
  if (shadows) group.add(floor(shadows))

  const figure: Figure = { id, skin, group, body, props, parts: ends, rigid: turning, frame: -1, used: 0 }
  pose(figure, 0)
  const weights = paintMuscles(skin, shares.map((s) => MOST * s))
  const paint = body.getAttribute('paint') as THREE.BufferAttribute
  skin.weld.forEach((v, i) => paint.setX(i, weights[v]))
  return figure
}

/** Moves the body and the equipment to a frame. */
export function pose(figure: Figure, frame: number) {
  if (figure.frame === frame) return
  figure.frame = frame
  const { skin, body, props, parts, rigid } = figure
  skin.pose(frame)
  const position = body.getAttribute('position') as THREE.BufferAttribute
  const normal = body.getAttribute('normal') as THREE.BufferAttribute
  const [p, n] = [position.array, normal.array]
  for (let i = 0; i < skin.weld.length; i++) {
    const k = 3 * skin.weld[i]
    for (let c = 0; c < 3; c++) {
      p[3 * i + c] = skin.points[k + c]
      n[3 * i + c] = skin.normals[k + c]
    }
  }
  position.needsUpdate = normal.needsUpdate = true
  for (const [joint, object] of props) {
    if (joint === null) object.position.copy(skin.bar)
    else skin.hold(joint, object.position, object.quaternion)
  }
  parts.forEach((part, i) => stretch(part, skin.ends, 6 * i))
  rigid.forEach((part, i) => place(part, skin.places, 7 * i))
}

/** The frame where the movement is furthest from its start: the position to hold in a stretch. */
export function peak(figure: Figure) {
  const depth = figure.skin.clip.floats('depth')
  let best = 0
  depth.forEach((d, i) => (best = d > depth[best] + 1e-4 ? i : best))
  return best
}

/** Points the camera at the figure, turned by `yaw` radians from the view its author chose. */
export function aim(camera: THREE.PerspectiveCamera, figure: Figure, yaw: number) {
  const { center, from, height, width } = figure.skin.clip.header.camera
  const tall = 1.04 * Math.max(height, width / camera.aspect)
  const target = new THREE.Vector3(...center)
  const away = new THREE.Vector3(...from).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw)
  camera.position.copy(target).addScaledVector(away, tall / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2))))
  camera.lookAt(target)
}

export function dispose(figure: Figure, keep: THREE.Material) {
  figure.group.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return
    object.geometry.dispose()
    for (const material of [object.material].flat() as THREE.Material[]) {
      if (material === keep) continue
      if (material instanceof THREE.MeshBasicMaterial) material.map?.dispose()
      material.dispose()
    }
  })
}

export class Figures {
  private readonly library: Library
  private readonly canvas = document.createElement('canvas')
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200)
  private material: Promise<THREE.MeshStandardMaterial> | null = null
  private readonly figures = new Map<string, Promise<Figure>>()
  private readonly ready = new Map<string, Figure>()
  private clock = 0
  /** True after the phone has taken the graphics context away, until it gives it back. */
  lost = false

  /** Throws when the browser has no WebGL. `limit` is how many figures stay in memory. */
  constructor(
    data: string,
    private readonly sex: Sex,
    private readonly shares: (id: string) => number[],
    private readonly accent: THREE.ColorRepresentation = 0xff4f2e,
    private readonly limit = 10,
  ) {
    this.library = new Library(data)
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true })
    this.canvas.addEventListener('webglcontextlost', () => (this.lost = true))
    this.canvas.addEventListener('webglcontextrestored', () => (this.lost = false))
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xb9c3cf, 1.5))
    for (const [strength, x, y, z] of [[2.1, -2.5, 5, 3.5], [0.9, 2, 2, -3], [0.5, 1, 0, 2]]) {
      const light = new THREE.DirectionalLight(0xffffff, strength)
      light.position.set(x, y, z)
      this.scene.add(light)
    }
  }

  /** The skin that all bodies share. A failed download may be tried again. */
  private surface() {
    this.material ??= new THREE.TextureLoader()
      .loadAsync(this.library.skin(this.sex))
      .then((map) => bodyMaterial(map, this.accent))
      .catch((error) => {
        this.material = null
        throw error
      })
    return this.material
  }

  /** The figure if it is loaded. Otherwise it starts loading. */
  get(id: string): Figure | undefined {
    if (!this.figures.has(id)) {
      const figure = this.surface().then((material) => build(this.library, id, this.sex, this.shares(id), material))
      this.figures.set(id, figure)
      figure.then((f) => this.ready.set(id, f)).catch(() => {})
    }
    return this.ready.get(id)
  }

  /** Settles when the figure is loaded, or fails with the reason. */
  loaded(id: string) {
    this.get(id)
    return this.figures.get(id)!
  }

  /** Lets a failed figure be tried again. */
  forget(id: string) {
    if (!this.ready.has(id)) this.figures.delete(id)
  }

  draw(target: HTMLCanvasElement, figure: Figure, frame: number, yaw: number) {
    const ratio = Math.min(2, devicePixelRatio || 1)
    const [w, h] = [Math.round(target.clientWidth * ratio), Math.round(target.clientHeight * ratio)]
    if (!w || !h || this.lost) return
    if (target.width !== w || target.height !== h) [target.width, target.height] = [w, h]
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.renderer.setSize(w, h, false)
      this.camera.aspect = w / h
      this.camera.updateProjectionMatrix()
    }
    figure.used = ++this.clock
    pose(figure, frame)
    aim(this.camera, figure, yaw)
    this.scene.add(figure.group)
    this.renderer.render(this.scene, this.camera)
    this.scene.remove(figure.group)
    const context = target.getContext('2d')!
    context.setTransform(1, 0, 0, 1, 0, 0) // the 2D figures leave their own scale behind
    context.clearRect(0, 0, w, h)
    context.drawImage(this.canvas, 0, 0)
  }

  /** Frees the figures that were drawn longest ago, except the ones in `keep`. */
  async tidy(keep: Set<string>) {
    if (this.ready.size <= this.limit) return
    const material = await this.surface()
    const old = [...this.ready.values()].filter((f) => !keep.has(f.id)).sort((a, b) => a.used - b.used)
    for (const figure of old.slice(0, Math.max(0, this.ready.size - this.limit))) {
      dispose(figure, material)
      this.ready.delete(figure.id)
      this.figures.delete(figure.id)
    }
  }
}

function bodyMaterial(map: THREE.Texture, accent: THREE.ColorRepresentation) {
  map.colorSpace = THREE.SRGBColorSpace
  map.flipY = false // the rigs count v from the top of the picture
  map.needsUpdate = true
  map.anisotropy = 4
  const material = new THREE.MeshStandardMaterial({ map, color: 0xcad5e1, roughness: 0.6, side: THREE.DoubleSide })
  const tint = { value: new THREE.Color(accent) }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tint = tint
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float paint;\nvarying float vPaint;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaint = paint;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vPaint;\nuniform vec3 tint;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, tint, ${MOST} * smoothstep(0.0, 1.0, clamp(vPaint, 0.0, 1.0)));`,
      )
  }
  return material
}
