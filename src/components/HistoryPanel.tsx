import { defineComponent, ref } from 'vue'
import { Icon } from '@iconify/vue'
import { useIdeaGraph } from '../composables/useIdeaGraph'

export default defineComponent({
  name: 'HistoryPanel',
  setup() {
    const g = useIdeaGraph()
    // collapse by default on small screens to free up canvas space
    const collapsed = ref(
      typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches,
    )

    return () => (
      <div class={['hist-panel', collapsed.value ? 'collapsed' : '']}>
        <div class="hist-head" onClick={() => (collapsed.value = !collapsed.value)}>
          <div class="hist-title">
            <Icon class="hist-ico" icon="lucide:history" />
            <span>历史记录</span>
          </div>
          <Icon class="chev" icon={collapsed.value ? 'lucide:chevron-right' : 'lucide:chevron-down'} />
        </div>

        <div class="hist-body">
          {g.history.length === 0 ? (
            <div class="hist-empty">
              还没有任何词语
              <br />
              在下方输入开始发散
            </div>
          ) : (
            g.history
              .map((id) => g.byId(id))
              .filter((n): n is NonNullable<typeof n> => !!n)
              .map((n) => (
                <div
                  class={['hist-item', n.selected ? 'is-sel' : '']}
                  key={n.id}
                  onClick={() => g.focusNode(n.id)}
                >
                  <div>
                    <div class="hzh">{n.zh}</div>
                    {n.en ? <div class="hen">{n.en}</div> : null}
                  </div>
                  <div class="lvl">L{n.level}</div>
                </div>
              ))
          )}
        </div>

        <div class="hist-foot">
          <button onClick={() => g.clearSelection()}>清除选中</button>
          <button
            onClick={() => {
              if (g.nodes.length && confirm('清空所有词语和连线？')) g.resetAll()
            }}
          >
            全部清空
          </button>
        </div>
      </div>
    )
  },
})
