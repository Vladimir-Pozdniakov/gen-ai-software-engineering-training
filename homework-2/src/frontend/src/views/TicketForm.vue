<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '../api/client'
import { useToast } from '../stores/toast'
import { CATEGORIES, DEVICES, PRIORITIES, SOURCES, STATUSES, label, validateTicket } from '../validation'

const props = defineProps({ id: String })
const router = useRouter()
const toast = useToast()
const isEdit = computed(() => !!props.id)

const form = reactive({
  customer_id: '', customer_name: '', customer_email: '', subject: '', description: '',
  category: 'other', priority: 'medium', status: 'new', assigned_to: '', tags: '',
  source: '', browser: '', device_type: '',
})
const autoClassify = ref(false)
const errors = ref({})
const saving = ref(false)

onMounted(async () => {
  if (!isEdit.value) return
  try {
    const t = await api.get(props.id)
    Object.assign(form, t, {
      assigned_to: t.assigned_to ?? '',
      tags: (t.tags || []).join(', '),
      source: t.metadata?.source ?? '',
      browser: t.metadata?.browser ?? '',
      device_type: t.metadata?.device_type ?? '',
    })
  } catch (e) {
    toast.error(e.message)
    router.push('/')
  }
})

function payload() {
  return {
    customer_id: form.customer_id.trim(),
    customer_name: form.customer_name.trim(),
    customer_email: form.customer_email.trim(),
    subject: form.subject.trim(),
    description: form.description,
    category: form.category,
    priority: form.priority,
    status: form.status,
    assigned_to: form.assigned_to.trim() || null,
    tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
    metadata: {
      source: form.source || null,
      browser: form.browser.trim() || null,
      device_type: form.device_type || null,
    },
  }
}

async function submit() {
  errors.value = validateTicket(form)
  if (Object.keys(errors.value).length) {
    toast.error('Please fix the highlighted fields')
    return
  }
  saving.value = true
  try {
    const saved = isEdit.value
      ? await api.update(props.id, payload())
      : await api.create(payload(), autoClassify.value)
    toast.success(isEdit.value ? 'Ticket updated' : 'Ticket created')
    router.push(`/tickets/${saved.id}`)
  } catch (e) {
    toast.error(e.message)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <h1>{{ isEdit ? 'Edit ticket' : 'New ticket' }}</h1>
  <form class="card form" novalidate @submit.prevent="submit">
    <div class="grid">
      <label>Customer ID *
        <input v-model="form.customer_id" :class="{ invalid: errors.customer_id }" />
        <span class="err">{{ errors.customer_id }}</span></label>
      <label>Customer name *
        <input v-model="form.customer_name" :class="{ invalid: errors.customer_name }" />
        <span class="err">{{ errors.customer_name }}</span></label>
      <label class="wide">Customer email *
        <input v-model="form.customer_email" type="email" :class="{ invalid: errors.customer_email }" />
        <span class="err">{{ errors.customer_email }}</span></label>
      <label class="wide">Subject * <small>({{ form.subject.length }}/200)</small>
        <input v-model="form.subject" :class="{ invalid: errors.subject }" />
        <span class="err">{{ errors.subject }}</span></label>
      <label class="wide">Description * <small>({{ form.description.length }}/2000, min 10)</small>
        <textarea v-model="form.description" rows="5" :class="{ invalid: errors.description }"></textarea>
        <span class="err">{{ errors.description }}</span></label>

      <label>Category
        <select v-model="form.category"><option v-for="c in CATEGORIES" :key="c" :value="c">{{ label(c) }}</option></select></label>
      <label>Priority
        <select v-model="form.priority"><option v-for="p in PRIORITIES" :key="p" :value="p">{{ label(p) }}</option></select></label>
      <label>Status
        <select v-model="form.status"><option v-for="s in STATUSES" :key="s" :value="s">{{ label(s) }}</option></select></label>
      <label>Assigned to <input v-model="form.assigned_to" /></label>
      <label class="wide">Tags (comma separated) <input v-model="form.tags" /></label>

      <label>Source
        <select v-model="form.source"><option value="">—</option><option v-for="s in SOURCES" :key="s" :value="s">{{ label(s) }}</option></select></label>
      <label>Browser <input v-model="form.browser" /></label>
      <label>Device
        <select v-model="form.device_type"><option value="">—</option><option v-for="d in DEVICES" :key="d" :value="d">{{ d }}</option></select></label>
    </div>

    <label v-if="!isEdit" class="check">
      <input v-model="autoClassify" type="checkbox" /> Auto-classify on creation (overrides category and priority)
    </label>

    <div class="row">
      <button class="btn primary" :disabled="saving">{{ saving ? 'Saving…' : 'Save' }}</button>
      <router-link class="btn" to="/">Cancel</router-link>
    </div>
  </form>
</template>
