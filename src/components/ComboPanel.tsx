import { defineComponent } from 'vue'
import { Icon } from '@iconify/vue'
import { useIdeaGraph } from '../composables/useIdeaGraph'

export default defineComponent({
  name: 'ComboPanel',
  setup() {
    const g = useIdeaGraph()
    return () => {
      const sel = g.selectedNodes.value
      if (sel.length === 0) return null
      return (
        <div class="combo-panel">
          <div class="combo-head">
            <div class="combo-title">
              <Icon class="combo-spark" icon="lucide:sparkles" />
              <span>创意组合</span>
            </div>
            <button class="combo-close" title="清除选中" onClick={() => g.clearSelection()}>
              <Icon icon="lucide:x" />
            </button>
          </div>

          <div class="combo-chips">
            {sel.map((n) => (
              <span class="combo-chip" key={n.id} onClick={() => g.toggleSelect(n)} title="点击取消">
                {n.zh}
              </span>
            ))}
          </div>

          <button class="combo-gen primary" onClick={() => g.generate('ideas')}>
            <Icon icon="lucide:lightbulb" />
            <span>生成创意方案</span>
            <Icon class="combo-gen-spark" icon="lucide:sparkles" />
          </button>
          <button class="combo-gen ghost" onClick={() => g.generate('naming')}>
            <Icon icon="lucide:tag" />
            <span>生成命名 / 标语</span>
          </button>
        </div>
      )
    }
  },
})
