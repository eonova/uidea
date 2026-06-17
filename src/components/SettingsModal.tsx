import { defineComponent, reactive, watch } from 'vue'
import { useIdeaGraph } from '../composables/useIdeaGraph'

export default defineComponent({
  name: 'SettingsModal',
  setup() {
    const g = useIdeaGraph()
    const form = reactive({ key: g.config.key, model: g.config.model, base: g.config.base })

    watch(
      () => g.settingsOpen.value,
      (open) => {
        if (open) {
          form.key = g.config.key
          form.model = g.config.model
          form.base = g.config.base
        }
      },
    )

    function save() {
      g.saveConfig({ key: form.key.trim(), model: form.model, base: form.base.trim() })
      g.settingsOpen.value = false
      g.showToast('设置已保存')
    }

    return () => {
      if (!g.settingsOpen.value) return null
      const hasKey = !!g.config.key
      return (
        <div class="modal-mask" onClick={(e: MouseEvent) => { if (e.target === e.currentTarget) g.settingsOpen.value = false }}>
          <div class="modal-card">
            <h2>设置 · DeepSeek API</h2>
            <p>
              本工具调用 DeepSeek 生成关联词与内容。请填入你的 API Key，仅保存在本地浏览器。
              <br />
              获取地址：platform.deepseek.com
            </p>

            <label>API Key</label>
            <input
              type="password"
              placeholder="sk-..."
              value={form.key}
              onInput={(e) => (form.key = (e.target as HTMLInputElement).value)}
            />
            <div class={['key-status', hasKey ? 'ok' : 'no']}>
              {hasKey ? '✓ 已配置 Key' : '✗ 尚未配置 Key，无法生成内容'}
            </div>

            <label>模型</label>
            <select value={form.model} onChange={(e) => (form.model = (e.target as HTMLSelectElement).value)}>
              <option value="deepseek-chat">deepseek-chat（推荐）</option>
              <option value="deepseek-reasoner">deepseek-reasoner</option>
            </select>

            <label>接口地址（一般无需修改）</label>
            <input
              type="text"
              placeholder="https://api.deepseek.com"
              value={form.base}
              onInput={(e) => (form.base = (e.target as HTMLInputElement).value)}
            />

            <div class="modal-actions">
              <button class="btn-cancel" onClick={() => (g.settingsOpen.value = false)}>
                取消
              </button>
              <button class="btn-save" onClick={save}>
                保存
              </button>
            </div>
          </div>
        </div>
      )
    }
  },
})
