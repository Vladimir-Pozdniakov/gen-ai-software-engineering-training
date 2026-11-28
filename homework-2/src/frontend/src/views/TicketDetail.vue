<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '../api/client'
import { useToast } from '../stores/toast'
import { label } from '../validation'
import Badge from '../components/Badge.vue'

const props = defineProps({ id: String })
const router = useRouter()
const toast = useToast()
const ticket = ref(null)
const classifying = ref(false)

const fmt = (d) => (d ? new Date(d).toLocaleString() : '—')

async function load() {
  try {
    ticket.value = await api.get(props.id)
  } catch (e) {
    toast.error(e.message)
    router.push('/')
  }
}

async function classify() {
  classifying.value = true
  try {
    await api.classify(props.id)
    await load()
    toast.success('Ticket classified')
  } catch (e) {
    toast.error(e.message)
  } finally {
    classifying.value = false
  }
}

async function remove() {
  if (!confirm('Delete this ticket?')) return
  try {
    await api.remove(props.id)
    toast.success('Ticket deleted')
    router.push('/')
  } catch (e) {
    toast.error(e.message)
  }
}
onMounted(load)
</script>

<template>
  <p v-if="!ticket" class="muted">Loading…</p>
  <template v-else>
    <div class="page-head">
      <h1>{{ ticket.subject }}</h1>
      <div class="row">
        <router-link class="btn" :to="`/tickets/${ticket.id}/edit`">Edit</router-link>
        <button class="btn danger" @click="remove">Delete</button>
      </div>
    </div>

    <div class="detail-grid">
      <section class="card">
        <div class="row wrap">
          <Badge :value="ticket.category" kind="category" />
          <Badge :value="ticket.priority" kind="priority" />
          <Badge :value="ticket.status" kind="status" />
        </div>
        <p class="description">{{ ticket.description }}</p>
        <div class="row wrap"><span v-for="t in ticket.tags" :key="t" class="tag">#{{ t }}</span></div>
      </section>

      <section class="card">
        <h2>Customer</h2>
        <dl>
          <dt>Name</dt><dd>{{ ticket.customer_name }}</dd>
          <dt>Email</dt><dd>{{ ticket.customer_email }}</dd>
          <dt>Customer ID</dt><dd>{{ ticket.customer_id }}</dd>
          <dt>Assigned to</dt><dd>{{ ticket.assigned_to || 'Unassigned' }}</dd>
        </dl>
      </section>

      <section class="card">
        <h2>Metadata</h2>
        <dl>
          <dt>Source</dt><dd>{{ label(ticket.metadata?.source) }}</dd>
          <dt>Browser</dt><dd>{{ ticket.metadata?.browser || '—' }}</dd>
          <dt>Device</dt><dd>{{ ticket.metadata?.device_type || '—' }}</dd>
          <dt>Created</dt><dd>{{ fmt(ticket.created_at) }}</dd>
          <dt>Updated</dt><dd>{{ fmt(ticket.updated_at) }}</dd>
          <dt>Resolved</dt><dd>{{ fmt(ticket.resolved_at) }}</dd>
          <dt>ID</dt><dd class="mono">{{ ticket.id }}</dd>
        </dl>
      </section>

      <section class="card">
        <div class="page-head">
          <h2>Auto-classification</h2>
          <button class="btn primary" :disabled="classifying" @click="classify">
            {{ classifying ? 'Classifying…' : ticket.classification ? 'Re-classify' : 'Auto-classify' }}
          </button>
        </div>
        <template v-if="ticket.classification">
          <dl>
            <dt>Category</dt><dd><Badge :value="ticket.classification.category" kind="category" /></dd>
            <dt>Priority</dt><dd><Badge :value="ticket.classification.priority" kind="priority" /></dd>
            <dt>Confidence</dt>
            <dd>
              <div class="meter"><div :style="{ width: ticket.classification.confidence * 100 + '%' }"></div></div>
              {{ Math.round(ticket.classification.confidence * 100) }}%
            </dd>
            <dt>Reasoning</dt><dd>{{ ticket.classification.reasoning }}</dd>
            <dt>Keywords</dt>
            <dd><span v-for="k in ticket.classification.keywords_found" :key="k" class="tag">{{ k }}</span>
              <span v-if="!ticket.classification.keywords_found.length">none</span></dd>
          </dl>
          <p class="muted small">Manual edits to category or priority override this result.</p>
        </template>
        <p v-else class="muted">Not classified yet.</p>
      </section>
    </div>
  </template>
</template>
