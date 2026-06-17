import { defineComponent, ref } from 'vue'
import { Icon } from '@iconify/vue'
import { useIdeaGraph } from '../composables/useIdeaGraph'

export default defineComponent({
  name: 'ActionBar',
  setup() {
    const g = useIdeaGraph()
    const text = ref('')
    const inputRef = ref<HTMLInputElement>()

    function submit() {
      const v = text.value.trim()
      if (!v) return
      g.submitWord(v)
      text.value = ''
    }
    function onKeydown(e: KeyboardEvent) {
      if (e.key === 'Enter') submit()
    }
    function onPlus() {
      if (text.value.trim()) submit()
      else inputRef.value?.focus()
    }

    return () => {
      const sel = g.selectedNodes.value
      const placeholder = sel.length
        ? `连接到 “${sel[0].zh}”${sel.length > 1 ? ` 等 ${sel.length} 个词` : ''}…`
        : '输入一个词语，开始发散灵感…'
      return (
        <div class={['input-wrap', g.started.value ? 'docked' : '']}>
          <div class="capsule">
            <button class="cap-plus" title="添加 / 连接" onClick={onPlus}>
              <Icon icon="lucide:plus" />
            </button>
            <input
              ref={inputRef}
              class="word-input"
              type="text"
              placeholder={placeholder}
              autocomplete="off"
              value={text.value}
              onInput={(e) => (text.value = (e.target as HTMLInputElement).value)}
              onKeydown={onKeydown}
            />
            <button class="cap-btn shuffle" title="随机灵感词" onClick={() => g.addRandomWord()}>
              <Icon icon="lucide:dices" />
            </button>
            <button class="cap-btn go" title="创建 / 连接" onClick={submit}>
              <Icon icon="lucide:arrow-up" />
            </button>
          </div>
          {!g.started.value ? (
            <div class="hint">回车或点击创建中心词 · 单击节点选中 · 双击发散 · 右键菜单</div>
          ) : null}
        </div>
      )
    }
  },
})
