import { defineComponent, ref } from 'vue'
import { Icon } from '@iconify/vue'
import { useIdeaGraph } from '../composables/useIdeaGraph'

export default defineComponent({
  name: 'ZoomControls',
  setup() {
    const g = useIdeaGraph()
    const spacingOpen = ref(false)

    return () => (
      <div class="zoom-ctl">
        <button class="zc-btn" title="放大" onClick={() => g.zoomBy(1.15)}>
          <Icon icon="lucide:plus" />
        </button>
        <div class="zc-pct">{g.zoomPct.value}%</div>
        <button class="zc-btn" title="缩小" onClick={() => g.zoomBy(0.87)}>
          <Icon icon="lucide:minus" />
        </button>

        <div class="zc-sep" />

        <div class="zc-spacing-wrap">
          <button
            class={['zc-btn', spacingOpen.value ? 'active' : '']}
            title="节点间距"
            onClick={() => (spacingOpen.value = !spacingOpen.value)}
          >
            <Icon icon="lucide:scaling" />
          </button>
          {spacingOpen.value ? (
            <div class="spacing-pop">
              <div class="spacing-head">
                <Icon icon="lucide:git-fork" />
                <span>节点间距</span>
                <span class="spacing-val">{g.spacing.value.toFixed(1)}×</span>
              </div>
              <input
                class="spacing-range"
                type="range"
                min="0.5"
                max="2"
                step="0.1"
                value={g.spacing.value}
                onInput={(e) => g.setSpacing(Number((e.target as HTMLInputElement).value))}
              />
              <div class="spacing-scale">
                <span>紧凑</span>
                <span>稀疏</span>
              </div>
            </div>
          ) : null}
        </div>

        <div class="zc-sep" />

        <button
          class="zc-btn"
          title={g.theme.value === 'dark' ? '切换到日间' : '切换到夜间'}
          onClick={() => g.toggleTheme()}
        >
          <Icon icon={g.theme.value === 'dark' ? 'lucide:sun' : 'lucide:moon'} />
        </button>
        <button class="zc-btn" title="设置" onClick={() => (g.settingsOpen.value = true)}>
          <Icon icon="lucide:settings" />
        </button>
      </div>
    )
  },
})
