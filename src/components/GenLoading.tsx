import { defineComponent } from 'vue'
import { Icon } from '@iconify/vue'
import { useIdeaGraph } from '../composables/useIdeaGraph'

export default defineComponent({
  name: 'GenLoading',
  setup() {
    const g = useIdeaGraph()
    return () => {
      if (!g.genLoading.value) return null
      return (
        <div class="gen-mask">
          <div class="gen-card">
            <button class="gen-card-close" onClick={() => (g.genLoading.value = false)}>
              <Icon icon="lucide:x" />
            </button>
            <div class="gen-spark-wrap">
              <Icon class="gen-spark" icon="lucide:sparkles" />
            </div>
            <div class="gen-text">正在融合你的灵感…</div>
          </div>
        </div>
      )
    }
  },
})
