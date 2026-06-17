import { defineComponent } from 'vue'
import { useIdeaGraph } from '../composables/useIdeaGraph'
import LinksLayer from './LinksLayer'
import NodeItem from './NodeItem'

export default defineComponent({
  name: 'GraphCanvas',
  setup() {
    const g = useIdeaGraph()
    let panning = false
    let sx = 0
    let sy = 0
    let ox = 0
    let oy = 0

    function onPointerdown(e: PointerEvent) {
      if ((e.target as HTMLElement).closest('.node')) return
      g.closeCtxMenu()
      panning = true
      sx = e.clientX
      sy = e.clientY
      ox = g.view.x
      oy = g.view.y
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    }
    function onPointermove(e: PointerEvent) {
      if (!panning) return
      g.view.x = ox + (e.clientX - sx)
      g.view.y = oy + (e.clientY - sy)
    }
    function onPointerup(e: PointerEvent) {
      panning = false
      try {
        ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
      } catch {
        /* ignore */
      }
    }
    function onWheel(e: WheelEvent) {
      e.preventDefault()
      const factor = e.deltaY < 0 ? 1.1 : 0.9
      const nk = Math.min(2.5, Math.max(0.3, g.view.k * factor))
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
        onPointerup={onPointerup}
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
