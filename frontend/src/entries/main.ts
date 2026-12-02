import type { PluginPanelContext } from '@auto-mas/host'
import { SectionCard, SwitchTile } from '@auto-mas/ui'
import { Button, FormItem, Input } from 'ant-design-vue'
import { computed, defineComponent, h, ref, watch, type PropType } from 'vue'

export default defineComponent({
  name: 'MyPluginSettingsPanel',
  props: {
    panel: { type: Object as PropType<PluginPanelContext>, required: true },
  },
  setup(props) {
    const saving = ref(false)
    const feedback = ref('')
    const disabled = computed(
      () => props.panel.locked.value || props.panel.busy.value || saving.value
    )
    const general = computed(() => props.panel.values.value?.general ?? {})
    const enabled = ref(false)
    const projectLabel = ref('')
    const savedEnabled = ref(false)
    const savedProjectLabel = ref('')
    const dirty = computed(
      () => enabled.value !== savedEnabled.value || projectLabel.value !== savedProjectLabel.value
    )
    watch(
      [() => props.panel.configRevision.value, () => general.value.enabled, () => general.value.project_label],
      ([revision], previous) => {
        // 保存请求前宿主会先回显内存草稿；同一 revision 的回显不是持久化成功。
        if (previous?.[0] === revision && (saving.value || dirty.value)) return
        enabled.value = savedEnabled.value = Boolean(general.value.enabled)
        projectLabel.value = savedProjectLabel.value = String(general.value.project_label ?? '')
        feedback.value = ''
      },
      { immediate: true }
    )

    const submit = async () => {
      if (disabled.value || !dirty.value) return
      saving.value = true
      feedback.value = ''
      const revision = props.panel.configRevision.value
      const changes = []
      if (enabled.value !== savedEnabled.value) {
        changes.push({ group: 'general', field: 'enabled', value: enabled.value })
      }
      if (projectLabel.value !== savedProjectLabel.value) {
        changes.push({ group: 'general', field: 'project_label', value: projectLabel.value })
      }
      try {
        const res = await props.panel.saveConfig(changes, 'commit')
        if (res.ok) {
          if (props.panel.configRevision.value === revision) {
            savedEnabled.value = enabled.value
            savedProjectLabel.value = projectLabel.value
          }
          feedback.value = props.panel.t('plugins.my_plugin.ui.saved')
        } else if (props.panel.configRevision.value === revision) {
          feedback.value = res.message || props.panel.t('plugins.my_plugin.ui.saveFailed')
        }
      } catch {
        if (props.panel.configRevision.value === revision) {
          feedback.value = props.panel.t('plugins.my_plugin.ui.saveFailed')
        }
      } finally {
        saving.value = false
      }
    }

    return () => {
      const statusText = props.panel.locked.value
        ? props.panel.t('plugins.my_plugin.ui.readonly')
        : feedback.value
      return h('div', { class: 'my-plugin-panel' }, [
        h(
          SectionCard,
          {
            variant: 'plain',
            title: props.panel.t('plugins.my_plugin.title'),
          },
          {
            actions: () =>
              h(
                Button,
                {
                  type: 'primary',
                  loading: saving.value,
                  disabled: disabled.value || !dirty.value,
                  onClick: submit,
                },
                { default: () => props.panel.t('plugins.my_plugin.ui.save') }
              ),
            default: () => [
              h(SwitchTile, {
                title: props.panel.t('plugins.my_plugin.fields.enabled'),
                checked: enabled.value,
                disabled: disabled.value,
                onChange: (checked: boolean) => { if (!disabled.value) enabled.value = checked },
              }),
              h(
                FormItem,
                {
                  label: props.panel.t('plugins.my_plugin.fields.projectLabel'),
                  class: 'my-plugin-field',
                },
                {
                  default: () =>
                    h(Input, {
                      value: projectLabel.value,
                      disabled: disabled.value,
                      'onUpdate:value': (val: string) => { if (!disabled.value) projectLabel.value = val },
                    }),
                }
              ),
              statusText
                ? h('p', { class: 'my-plugin-status', role: 'status' }, statusText)
                : null,
            ],
          }
        ),
      ])
    }
  },
})
