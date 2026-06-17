import { defineComponent } from 'vue'
import { useIdeaGraph } from '../composables/useIdeaGraph'

const OFFSET = 5000

export default defineComponent({
  name: 'LinksLayer',
  setup() {
    const g = useIdeaGraph()
    return () => (
      <svg
        class="links"
        style={{
          position: 'absolute',
          left: -OFFSET + 'px',
          top: -OFFSET + 'px',
          width: OFFSET * 2 + 'px',
          height: OFFSET * 2 + 'px',
          overflow: 'visible',
          pointerEvents: 'none',
        }}
      >
        {g.links.map((l, i) => {
          const a = g.byId(l.a)
          const b = g.byId(l.b)
          if (!a || !b) return null
          const ax = a.x + OFFSET
          const ay = a.y + OFFSET
          const bx = b.x + OFFSET
          const by = b.y + OFFSET
          const mx = (ax + bx) / 2
          const my = (ay + by) / 2
          const dx = bx - ax
          const dy = by - ay
          const cx = mx - dy * 0.08
          const cy = my + dx * 0.08
          const cls = l.flow ? 'link flow' : a.selected && b.selected ? 'link sel' : 'link'
          return <path key={i} class={cls} d={`M${ax},${ay} Q${cx},${cy} ${bx},${by}`} />
        })}
      </svg>
    )
  },
})
