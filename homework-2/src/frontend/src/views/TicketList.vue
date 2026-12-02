<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import { api } from '../api/client'
import { useToast } from '../stores/toast'
import { CATEGORIES, PRIORITIES, STATUSES, label } from '../validation'
import Badge from '../components/Badge.vue'

const toast = useToast()
const tickets = ref([])
const loading = ref(false)
const filters = reactive({ category: '', priority: '', status: '', q: '' })

// Responses can arrive out of order, so only the latest request may update the view.
let latestRequest = 0

async function load() {
  const request = ++latestRequest
  loading.value = true
  try {
    const result = await api.list(filters)
    if (request === latestRequest) tickets.value = result
  } catch (e) {
    if (request === latestRequest) toast.error(`Could not load tickets: ${e.message}`)
  } finally {
    if (request === latestRequest) loading.value = false
  }
}

async function remove(t) {
  if (!confirm(`Delete ticket "${t.subject}"?`)) return
  try {
    await api.remove(t.id)
    toast.success('Ticket deleted')
    load()
  } catch (e) {
    toast.error(e.message)
  }
}

let timer
watch(filters, () => {
  clearTimeout(timer)
  timer = setTimeout(load, 200)
})
onMounted(load)
const clear = () => Object.assign(filters, { category: '', priority: '', status: '', q: '' })
</script>

<template>
  <div class="page-head">
    <h1>Tickets <small v-if="!loading">({{ tickets.length }})</small></h1>
    <router-link class="btn primary" to="/new">+ New ticket</router-link>
  </div>

  <section class="filters card">
    <input v-model="filters.q" type="search" placeholder="Search subject or description…" aria-label="Search" />
    <select v-model="filters.category" aria-label="Category">
      <option value="">All categories</option>
      <option v-for="c in CATEGORIES" :key="c" :value="c">{{ label(c) }}</option>
    </select>
    <select v-model="filters.priority" aria-label="Priority">
      <option value="">All priorities</option>
      <option v-for="p in PRIORITIES" :key="p" :value="p">{{ label(p) }}</option>
    </select>
    <select v-model="filters.status" aria-label="Status">
      <option value="">All statuses</option>
      <option v-for="s in STATUSES" :key="s" :value="s">{{ label(s) }}</option>
    </select>
    <button class="btn" @click="clear">Clear</button>
  </section>

  <p v-if="loading" class="muted">Loading…</p>
  <p v-else-if="!tickets.length" class="card empty">
    No tickets found. <router-link to="/import">Import some</router-link> or
    <router-link to="/new">create one</router-link>.
  </p>

  <div v-else class="table-wrap card">
    <table class="tickets">
      <thead>
        <tr><th>Subject</th><th>Customer</th><th>Category</th><th>Priority</th><th>Status</th><th>Created</th><th></th></tr>
      </thead>
      <tbody>
        <tr v-for="t in tickets" :key="t.id">
          <td data-label="Subject"><router-link :to="`/tickets/${t.id}`">{{ t.subject }}</router-link></td>
          <td data-label="Customer">{{ t.customer_name }}</td>
          <td data-label="Category"><Badge :value="t.category" kind="category" /></td>
          <td data-label="Priority"><Badge :value="t.priority" kind="priority" /></td>
          <td data-label="Status"><Badge :value="t.status" kind="status" /></td>
          <td data-label="Created">{{ new Date(t.created_at).toLocaleDateString() }}</td>
          <td class="actions">
            <router-link class="btn small" :to="`/tickets/${t.id}/edit`">Edit</router-link>
            <button class="btn small danger" @click="remove(t)">Delete</button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
