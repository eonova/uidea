import { defineComponent } from 'vue'
import { useIdeaGraph } from '../composables/useIdeaGraph'
import LinksLayer from './LinksLayer'
import NodeItem from './NodeItem'

const MIN_K = 0.3
const MAX_K = 2.5
const clampK = (k: number) => Math.min(MAX_K, Math.max(MIN_K, k))

export default defineComponent({
  name: 'GraphCanvas',
  setup() {
    const g = useIdeaGraph()

    // active pointers on the stage background (excludes node drags)
    const pointers = new Map<number, { x: number; y: number }>()

    // single-pointer pan
    let panning = false
    let panId: number | null = null
    let sx = 0
    let sy = 0
    let ox = 0
    let oy = 0

    // two-pointer pinch
    let pinching = false
    let pinchDist = 0
    let pinchK = 1
    let pinchMidX = 0
    let pinchMidY = 0
    let pinchViewX = 0
    let pinchViewY = 0

    function twoPointers() {
      const it = pointers.values()
      const a = it.next().value as { x: number; y: number }
      const b = it.next().value as { x: number; y: number }
      return { a, b }
    }

    function beginPan(id: number, x: number, y: number) {
      panning = true
      panId = id
      sx = x
      sy = y
      ox = g.view.x
      oy = g.view.y
    }

    function beginPinch() {
      const { a, b } = twoPointers()
      pinching = true
      panning = false
      pinchDist = Math.hypot(b.x - a.x, b.y - a.y) || 1
      pinchK = g.view.k
      pinchMidX = (a.x + b.x) / 2
      pinchMidY = (a.y + b.y) / 2
      pinchViewX = g.view.x
      pinchViewY = g.view.y
    }

    function onPointerdown(e: PointerEvent) {
      if ((e.target as HTMLElement).closest('.node')) return // node handles its own drag
      g.closeCtxMenu()
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
      if (pointers.size === 1) beginPan(e.pointerId, e.clientX, e.clientY)
      else if (pointers.size === 2) beginPinch()
    }

    function onPointermove(e: PointerEvent) {
      if (!pointers.has(e.pointerId)) return
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })

      if (pinching && pointers.size >= 2) {
        const { a, b } = twoPointers()
        const dist = Math.hypot(b.x - a.x, b.y - a.y) || 1
        const midX = (a.x + b.x) / 2
        const midY = (a.y + b.y) / 2
        const nk = clampK((pinchK * dist) / pinchDist)
        // world point under the pinch's start midpoint, kept anchored while panning by mid delta
        const wx = (pinchMidX - pinchViewX) / pinchK
        const wy = (pinchMidY - pinchViewY) / pinchK
        g.view.k = nk
        g.view.x = midX - wx * nk
        g.view.y = midY - wy * nk
        return
      }

      if (panning && e.pointerId === panId) {
        g.view.x = ox + (e.clientX - sx)
        g.view.y = oy + (e.clientY - sy)
      }
    }

    function endPointer(e: PointerEvent) {
      if (!pointers.has(e.pointerId)) return
      pointers.delete(e.pointerId)
      try {
        ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
      } catch {
        /* ignore */
      }
      if (pointers.size < 2) pinching = false
      if (pointers.size === 1) {
        // resume panning with the remaining finger (no jump)
        const [id, p] = pointers.entries().next().value as [number, { x: number; y: number }]
        beginPan(id, p.x, p.y)
      } else if (pointers.size === 0) {
        panning = false
        panId = null
      }
    }

    function onWheel(e: WheelEvent) {
      e.preventDefault()
      const factor = e.deltaY < 0 ? 1.1 : 0.9
      const nk = clampK(g.view.k * factor)
      const wx = (e.clientX - g.view.x) / g.view.k
      const wy = (e.clientY - g.view.y) / g.view.k
      g.view.k = nk
      g.view.x = e.clientX - wx * nk
      g.view.y = e.clientY - wy * nk
    }

    function onContextmenu(e: MouseEvent) {
      if (!(e.target as HTMLElement).closest('.node')) e.preventDefault()
    }

    return () => (
      <div
        class={['stage', panning ? 'panning' : '']}
        onPointerdown={onPointerdown}
        onPointermove={onPointermove}
        onPointerup={endPointer}
        onPointercancel={endPointer}
        onWheel={onWheel}
        onContextmenu={onContextmenu}
      >
        <div
          class="world"
          style={{
            transform: `translate(${g.view.x}px, ${g.view.y}px) scale(${g.view.k})`,
          }}
        >
          <LinksLayer />
          {g.nodes.map((n) => (
            <NodeItem key={n.id} node={n} />
          ))}
        </div>
      </div>
    )
  },
})
