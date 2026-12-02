import type { PluginPanelContext } from '@auto-mas/host'
import { SectionCard, SwitchTile } from '@auto-mas/ui'
import { Button, FormItem, Input } from 'ant-design-vue'
import { computed, defineComponent, h, ref, type PropType } from 'vue'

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

    const stage = async (field: string, value: string | boolean) => {
      feedback.value = ''
      const res = await props.panel.saveConfig(
        [{ group: 'general', field, value }],
        'draft'
      )
      if (!res.ok) {
        feedback.value = res.message || 'Save draft failed'
      }
    }

    const submit = async () => {
      saving.value = true
      feedback.value = ''
      try {
        const current = general.value
        const res = await props.panel.saveConfig(
          [
            { group: 'general', field: 'enabled', value: Boolean(current.enabled) },
            {
              group: 'general',
              field: 'project_label',
              value: String(current.project_label ?? ''),
            },
          ],
          'commit'
        )
        feedback.value = res.ok
          ? props.panel.t('plugins.my_plugin.ui.saved')
          : res.message || 'Save failed'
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
                  disabled: disabled.value,
                  onClick: submit,
                },
                { default: () => props.panel.t('plugins.my_plugin.ui.save') }
              ),
            default: () => [
              h(SwitchTile, {
                title: props.panel.t('plugins.my_plugin.fields.enabled'),
                checked: Boolean(general.value.enabled),
                disabled: disabled.value,
                onChange: (checked: boolean) => void stage('enabled', checked),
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
                      value: String(general.value.project_label ?? ''),
                      disabled: disabled.value,
                      'onUpdate:value': (val: string) => void stage('project_label', val),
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
