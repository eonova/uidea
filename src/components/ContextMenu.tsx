import { defineComponent } from 'vue'
import { Icon } from '@iconify/vue'
import { useIdeaGraph } from '../composables/useIdeaGraph'

export default defineComponent({
  name: 'ContextMenu',
  setup() {
    const g = useIdeaGraph()

    function withNode(fn: (id: number) => void) {
      const id = g.ctxMenu.nodeId
      g.closeCtxMenu()
      if (id >= 0) fn(id)
    }

    return () => {
      if (!g.ctxMenu.open) return null
      const node = g.byId(g.ctxMenu.nodeId)
      if (!node) return null
      const maxX = window.innerWidth - 170
      const maxY = window.innerHeight - 200
      return (
        <>
          <div class="ctx-backdrop" onPointerdown={() => g.closeCtxMenu()} onContextmenu={(e: MouseEvent) => e.preventDefault()} />
          <div
            class="ctx-menu"
            style={{ left: Math.min(g.ctxMenu.x, maxX) + 'px', top: Math.min(g.ctxMenu.y, maxY) + 'px' }}
          >
            <div class="ctx-head">{node.zh}</div>
            <div class="ctx-item" onClick={() => withNode((id) => { const n = g.byId(id); if (n) void g.expandNode(n) })}>
              <Icon icon="lucide:sparkles" /> 发散关联词
            </div>
            <div class="ctx-item" onClick={() => withNode((id) => { const n = g.byId(id); if (n) g.toggleSelect(n) })}>
              <Icon icon={node.selected ? 'lucide:circle-x' : 'lucide:circle-dot'} /> {node.selected ? '取消选中' : '选中此词'}
            </div>
            <div
              class="ctx-item"
              onClick={() =>
                withNode((id) => {
                  const n = g.byId(id)
                  const next = window.prompt('重命名词语：', n?.zh ?? '')
                  if (next != null) g.renameNode(id, next)
                })
              }
            >
              <Icon icon="lucide:pencil" /> 重命名
            </div>
            <div class="ctx-sep" />
            <div class="ctx-item danger" onClick={() => withNode((id) => g.deleteNode(id))}>
              <Icon icon="lucide:trash-2" /> 删除节点
            </div>
          </div>
        </>
      )
    }
  },
})
