import { defineComponent } from 'vue'
import { Icon } from '@iconify/vue'
import { useIdeaGraph } from '../composables/useIdeaGraph'

function copy(text: string, onDone: () => void) {
  navigator.clipboard?.writeText(text).then(onDone, onDone)
}

export default defineComponent({
  name: 'ResultDrawer',
  setup() {
    const g = useIdeaGraph()
    const d = g.drawer

    function copyAll() {
      let text = ''
      if (d.mode === 'ideas') {
        text = d.ideas.map((i, n) => `${n + 1}. ${i.title}\n   ${i.desc}`).join('\n\n')
      } else {
        text = d.names.map((i, n) => `${n + 1}. ${i.name} — ${i.slogan}`).join('\n')
      }
      copy(text, () => g.showToast('已复制全部'))
    }

    return () => {
      const title = d.mode === 'ideas' ? '创意点子 / 方案' : '命名 / 标语'
      return (
        <div class={['drawer', d.open ? 'open' : '']}>
          <div class="drawer-head">
            <div>
              <div class="drawer-title">{title}</div>
              <div class="drawer-sub">基于：{d.words.join(' · ')}</div>
            </div>
            <button class="drawer-close" onClick={() => (d.open = false)}>
              <Icon icon="lucide:x" />
            </button>
          </div>

          <div class="drawer-body">
            {d.loading ? (
              <div class="drawer-loading">
                <span class="pulse-dot" />
                <span class="pulse-dot" />
                <span class="pulse-dot" />
                <div class="loading-text">正在生成…</div>
              </div>
            ) : d.error ? (
              <div class="drawer-error">生成失败：{d.error}</div>
            ) : d.mode === 'ideas' ? (
              d.ideas.map((i, n) => (
                <div class="res-card" key={n}>
                  <div class="res-top">
                    <div class="res-title">{i.title}</div>
                    <div class="res-acts">
                      <button title="加入画布" onClick={() => g.addResultAsNode(i.title)}>
                        <Icon icon="lucide:plus" />
                      </button>
                      <button title="复制" onClick={() => copy(`${i.title}\n${i.desc}`, () => g.showToast('已复制'))}>
                        <Icon icon="lucide:copy" />
                      </button>
                    </div>
                  </div>
                  <div class="res-desc">{i.desc}</div>
                </div>
              ))
            ) : (
              d.names.map((i, n) => (
                <div class="res-card" key={n}>
                  <div class="res-top">
                    <div class="res-title">{i.name}</div>
                    <div class="res-acts">
                      <button title="加入画布" onClick={() => g.addResultAsNode(i.name)}>
                        <Icon icon="lucide:plus" />
                      </button>
                      <button title="复制" onClick={() => copy(`${i.name} — ${i.slogan}`, () => g.showToast('已复制'))}>
                        <Icon icon="lucide:copy" />
                      </button>
                    </div>
                  </div>
                  <div class="res-slogan">“{i.slogan}”</div>
                </div>
              ))
            )}
          </div>

          {!d.loading && !d.error && (d.ideas.length || d.names.length) ? (
            <div class="drawer-foot">
              <button class="df-copy" onClick={copyAll}>
                复制全部
              </button>
              <button
                class="df-regen"
                onClick={() => g.generate(d.mode)}
                title="重新生成"
              >
                <Icon icon="lucide:refresh-cw" /> 重新生成
              </button>
            </div>
          ) : null}
        </div>
      )
    }
  },
})
