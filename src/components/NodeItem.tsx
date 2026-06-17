import { defineComponent, onMounted, ref, type PropType } from 'vue'
import type { IdeaNode } from '../types'
import { fontFor, nodeSize, useIdeaGraph } from '../composables/useIdeaGraph'

export default defineComponent({
  name: 'NodeItem',
  props: {
    node: { type: Object as PropType<IdeaNode>, required: true },
  },
  setup(props) {
    const g = useIdeaGraph()
    const show = ref(false)
    onMounted(() => requestAnimationFrame(() => (show.value = true)))

    let downX = 0
    let downY = 0
    let startNX = 0
    let startNY = 0
    let moved = false
    let dragging = false
    let pendingClick: ReturnType<typeof setTimeout> | null = null

    function onPointerdown(e: PointerEvent) {
      if (e.button === 2) return // right button -> context menu
      e.stopPropagation()
      downX = e.clientX
      downY = e.clientY
      startNX = props.node.x
      startNY = props.node.y
      moved = false
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    }

    function onPointermove(e: PointerEvent) {
      if (downX === 0 && downY === 0 && !dragging) return
      const dx = e.clientX - downX
      const dy = e.clientY - downY
      if (!dragging && Math.abs(dx) + Math.abs(dy) > 5) {
        moved = true
        dragging = true
      }
      if (dragging) {
        const nx = startNX + dx / g.view.k
        const ny = startNY + dy / g.view.k
        props.node.x = nx
        props.node.y = ny
        props.node.fx = nx
        props.node.fy = ny
        g.reheat(0.4)
      }
    }

    function onPointerup(e: PointerEvent) {
      try {
        ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
      } catch {
        /* ignore */
      }
      downX = 0
      downY = 0
      if (dragging) {
        dragging = false
        if (props.node.level !== 0) {
          props.node.fx = null
          props.node.fy = null
        }
        g.reheat(0.3)
        return
      }
      if (moved) return
      // distinguish single (select) vs double (expand)
      if (pendingClick) {
        clearTimeout(pendingClick)
        pendingClick = null
        void g.expandNode(props.node)
      } else {
        pendingClick = setTimeout(() => {
          pendingClick = null
          g.toggleSelect(props.node)
        }, 240)
      }
    }

    function onContextmenu(e: MouseEvent) {
      e.preventDefault()
      e.stopPropagation()
      g.openCtxMenu(props.node.id, e.clientX, e.clientY)
    }

    return () => {
      const n = props.node
      const size = nodeSize(n)
      const fs = fontFor(size)
      const cls = [
        'node',
        show.value ? 'show' : '',
        n.level === 0 ? 'center' : '',
        n.selected ? 'selected' : '',
        n.loading ? 'loading' : '',
      ]
        .filter(Boolean)
        .join(' ')
      return (
        <div
          class={cls}
          style={{
            width: size + 'px',
            height: size + 'px',
            left: n.x + 'px',
            top: n.y + 'px',
          }}
          onPointerdown={onPointerdown}
          onPointermove={onPointermove}
          onPointerup={onPointerup}
          onContextmenu={onContextmenu}
        >
          <div class="zh" style={{ fontSize: fs + 'px' }}>
            {n.zh}
          </div>
          {n.en ? (
            <div class="en" style={{ fontSize: Math.max(9, Math.round(fs * 0.72)) + 'px' }}>
              {n.en}
            </div>
          ) : null}
        </div>
      )
    }
  },
})
