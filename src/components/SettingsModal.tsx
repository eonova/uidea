import { computed, defineComponent, reactive, watch } from 'vue'
import { useIdeaGraph } from '../composables/useIdeaGraph'
import { getProvider, PROVIDERS } from '../providers'

export default defineComponent({
  name: 'SettingsModal',
  setup() {
    const g = useIdeaGraph()
    const form = reactive({
      provider: g.config.provider,
      key: g.config.key,
      model: g.config.model,
      base: g.config.base,
    })

    const provider = computed(() => getProvider(form.provider))
    /** 当前模型不在预设列表里时，走自定义模型输入 */
    const isCustomModel = computed(
      () => provider.value.custom || !provider.value.models.some((m) => m.value === form.model),
    )

    watch(
      () => g.settingsOpen.value,
      (open) => {
        if (open) {
          form.provider = g.config.provider
          form.key = g.config.key
          form.model = g.config.model
          form.base = g.config.base
        }
      },
    )

    /** 切换服务商：套用其默认地址 / 模型，并取出该商已存的 Key */
    function onProvider(id: string) {
      form.provider = id
      const p = getProvider(id)
      form.key = g.keys[id] ?? ''
      if (!p.custom) {
        form.base = p.base
        form.model = p.models[0]?.value ?? ''
      } else {
        form.model = ''
      }
    }

    function onModel(value: string) {
      form.model = value === '__custom__' ? '' : value
    }

    function save() {
      g.saveConfig({
        provider: form.provider,
        key: form.key.trim(),
        model: form.model.trim(),
        base: form.base.trim(),
      })
      g.settingsOpen.value = false
      g.showToast('设置已保存')
    }

    return () => {
      if (!g.settingsOpen.value) return null
      const hasKey = !!g.config.key
      const p = provider.value
      return (
        <div
          class="modal-mask"
          onClick={(e: MouseEvent) => {
            if (e.target === e.currentTarget) g.settingsOpen.value = false
          }}
        >
          <div class="modal-card">
            <h2>设置 · 模型服务</h2>
            <p>
              本工具调用大模型生成关联词与内容。选择服务商并填入对应 API Key，仅保存在本地浏览器。
              {p.keyUrl ? (
                <>
                  <br />
                  获取地址：{p.keyUrl}
                </>
              ) : null}
            </p>

            <label>服务商</label>
            <select
              class="select-field"
              value={form.provider}
              onChange={(e) => onProvider((e.target as HTMLSelectElement).value)}
            >
              {PROVIDERS.map((pv) => (
                <option key={pv.id} value={pv.id}>
                  {pv.label}
                </option>
              ))}
            </select>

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
            {p.custom ? (
              <input
                type="text"
                placeholder="模型名，如 gpt-4o"
                value={form.model}
                onInput={(e) => (form.model = (e.target as HTMLInputElement).value)}
              />
            ) : (
              <>
                <select
                  class="select-field"
                  value={isCustomModel.value ? '__custom__' : form.model}
                  onChange={(e) => onModel((e.target as HTMLSelectElement).value)}
                >
                  {p.models.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                  <option value="__custom__">自定义模型…</option>
                </select>
                {isCustomModel.value ? (
                  <input
                    type="text"
                    placeholder="输入模型名"
                    value={form.model}
                    onInput={(e) => (form.model = (e.target as HTMLInputElement).value)}
                  />
                ) : null}
              </>
            )}

            <label>接口地址{p.custom ? '' : '（一般无需修改）'}</label>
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
