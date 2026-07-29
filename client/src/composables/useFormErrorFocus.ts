import { nextTick, ref } from 'vue'

export function useFormErrorFocus() {
  const formContainerRef = ref<HTMLElement | null>(null)
  const errorKey = ref<string | null>(null)

  async function focusError(key: string) {
    errorKey.value = key
    await nextTick()

    const target = formContainerRef.value?.querySelector<HTMLElement>(`[data-validation-key="${key}"]`)
    if (!target) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'center',
    })

    window.requestAnimationFrame(() => {
      const focusTarget = target.matches('button, input, textarea, [tabindex]')
        ? target
        : target.querySelector<HTMLElement>('[data-validation-focus], input, textarea, button, [tabindex]')
      focusTarget?.focus({ preventScroll: true })
    })
  }

  function clearError(key?: string) {
    if (!key || errorKey.value === key) errorKey.value = null
  }

  return {
    formContainerRef,
    errorKey,
    focusError,
    clearError,
  }
}
