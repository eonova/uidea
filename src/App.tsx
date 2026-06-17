import { defineComponent, onMounted } from 'vue'
import { Icon } from '@iconify/vue'
import { useIdeaGraph } from './composables/useIdeaGraph'
import GraphCanvas from './components/GraphCanvas'
import ActionBar from './components/ActionBar'
import ComboPanel from './components/ComboPanel'
import HistoryPanel from './components/HistoryPanel'
import ZoomControls from './components/ZoomControls'
import ResultDrawer from './components/ResultDrawer'
import GenLoading from './components/GenLoading'
import SettingsModal from './components/SettingsModal'
import ContextMenu from './components/ContextMenu'

export default defineComponent({
  name: 'App',
  setup() {
    const g = useIdeaGraph()

    onMounted(() => {
      if (!g.config.key) {
        setTimeout(() => g.showToast('点击左下角 ⚙ 填写 DeepSeek API Key'), 700)
      }
    })

    return () => (
      <div class="app">
        <GraphCanvas />
        <ComboPanel />
        <HistoryPanel />
        <ZoomControls />
        <ActionBar />
        <ResultDrawer />
        <GenLoading />
        <ContextMenu />
        <SettingsModal />

        {g.expanding.value ? (
          <div class="spread-pill">
            <Icon class="spread-ico" icon="lucide:loader-circle" />
            <div class="spread-txt">
              星系运转中
              <span class="spread-en">Spreading…</span>
            </div>
          </div>
        ) : null}

        <div class={['toast', g.toast.visible ? 'show' : '']}>{g.toast.msg}</div>
      </div>
    )
  },
})
