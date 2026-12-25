import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const smoothstep = (from, to, value) => {
  const t = THREE.MathUtils.clamp((value - from) / (to - from), 0, 1)
  return t * t * (3 - 2 * t)
}

export default function DomoJumpWave() {
  const host = useRef(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const element = host.current
    if (!element) return

    let renderer
    let frame = 0
    let disposed = false
    let model
    let resizeObserver
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(28, 1, 0.01, 100)
    const clock = new THREE.Clock()
    const worldUp = new THREE.Vector3(0, 0, 1)

    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
    } catch {
      setFailed(true)
      return undefined
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7))
    renderer.setClearColor(0xffffff, 0)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.12
    element.appendChild(renderer.domElement)

    scene.add(new THREE.HemisphereLight(0xfff4e5, 0x786258, 2.1))
    const key = new THREE.DirectionalLight(0xffffff, 2.4)
    key.position.set(2.5, 4, 5)
    scene.add(key)
    const fill = new THREE.DirectionalLight(0xffb16b, 0.75)
    fill.position.set(-3, 1.5, 2)
    scene.add(fill)

    const resize = () => {
      if (!renderer || disposed) return
      const width = Math.max(1, element.clientWidth)
      const height = Math.max(1, element.clientHeight)
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(element)
    resize()

    const loader = new GLTFLoader()
    const modelUrl = window.domoModel || new URL('daymark-domo.glb', document.baseURI).href
    loader.load(
      modelUrl,
      (gltf) => {
        if (disposed) return
        model = gltf.scene
        scene.add(model)
        model.updateMatrixWorld(true)
        const bounds = new THREE.Box3().setFromObject(model)
        const size = bounds.getSize(new THREE.Vector3())
        const center = bounds.getCenter(new THREE.Vector3())
        const height = Math.max(size.y, 0.8)
        camera.position.set(center.x, center.y + height * 0.025, center.z + height * 2.65)
        camera.lookAt(center.x, center.y + height * 0.02, center.z)
        camera.near = height * 0.01
        camera.far = height * 12
        camera.updateProjectionMatrix()

        const names = ['RightShoulder', 'RightArm', 'RightForeArm', 'RightHand']
        const bones = Object.fromEntries(names.map((name) => [name, model.getObjectByName(name)]))
        const baseRotations = Object.fromEntries(
          names.map((name) => [name, bones[name]?.quaternion.clone()]),
        )
        const baseY = model.position.y
        const setWorldZ = (bone, base, angle) => {
          if (!bone || !base || !bone.parent) return
          const parentWorld = bone.parent.getWorldQuaternion(new THREE.Quaternion())
          const deltaWorld = new THREE.Quaternion().setFromAxisAngle(worldUp, angle)
          const deltaLocal = parentWorld.clone().invert().multiply(deltaWorld).multiply(parentWorld)
          bone.quaternion.copy(deltaLocal.multiply(base))
        }

        const animate = () => {
          if (disposed) return
          const elapsed = clock.getElapsedTime()
          const phase = (elapsed % 2.8) / 2.8
          let jump = 0
          if (phase < 0.12) jump = -0.018 * Math.sin((phase / 0.12) * Math.PI)
          else if (phase < 0.31) jump = 0.2 * smoothstep(0.12, 0.31, phase)
          else if (phase < 0.55) jump = 0.2
          else if (phase < 0.76) jump = 0.2 * (1 - smoothstep(0.55, 0.76, phase))
          const raised = smoothstep(0.14, 0.29, phase) * (1 - smoothstep(0.72, 0.9, phase))
          const wave = Math.sin(elapsed * 8.4) * 0.38 * raised

          model.position.y = baseY + jump
          for (const name of names) {
            if (bones[name] && baseRotations[name]) bones[name].quaternion.copy(baseRotations[name])
          }
          model.updateMatrixWorld(true)
          setWorldZ(bones.RightShoulder, baseRotations.RightShoulder, -0.92 * raised)
          model.updateMatrixWorld(true)
          setWorldZ(bones.RightArm, baseRotations.RightArm, -0.32 * raised)
          model.updateMatrixWorld(true)
          setWorldZ(bones.RightForeArm, baseRotations.RightForeArm, 0.5 * raised)
          if (bones.RightHand && baseRotations.RightHand) {
            const wristTurn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), wave)
            bones.RightHand.quaternion.copy(baseRotations.RightHand).multiply(wristTurn)
          }
          renderer.render(scene, camera)
          frame = requestAnimationFrame(animate)
        }
        animate()
      },
      undefined,
      () => {
        if (!disposed) setFailed(true)
      },
    )

    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      resizeObserver?.disconnect()
      renderer?.dispose()
      renderer?.forceContextLoss()
      scene.traverse((object) => {
        object.geometry?.dispose?.()
        if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose())
        else object.material?.dispose?.()
      })
      if (renderer?.domElement.parentNode === element) element.removeChild(renderer.domElement)
    }
  }, [])

  return (
    <div className="domo-progress" aria-label="DoMo 跳起挥手">
      <div className="domo-progress-model" ref={host}>
        {failed && <img src={window.domoPoster || './daymark-domo.png'} alt="DoMo 吉祥物" />}
      </div>
      <div className="domo-progress-copy">
        <strong>DoMo 正在帮你打包</strong>
        <span>马上就好，稍等一下～</span>
      </div>
    </div>
  )
}
