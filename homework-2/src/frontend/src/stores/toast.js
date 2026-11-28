import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useToast = defineStore('toast', () => {
  const items = ref([])
  let next = 1
  function push(type, message, ms = 5000) {
    const id = next++
    items.value.push({ id, type, message })
    setTimeout(() => dismiss(id), ms)
  }
  const dismiss = (id) => (items.value = items.value.filter((t) => t.id !== id))
  return {
    items,
    dismiss,
    success: (m) => push('success', m),
    error: (m) => push('error', m, 8000),
  }
})
