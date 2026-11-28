<script setup>
import { ref } from 'vue'
import { api } from '../api/client'
import { useToast } from '../stores/toast'

const toast = useToast()
const file = ref(null)
const autoClassify = ref(false)
const busy = ref(false)
const result = ref(null)
const fileError = ref('')

const ALLOWED = ['csv', 'json', 'xml']

function onFile(e) {
  const f = e.target.files[0]
  result.value = null
  fileError.value = ''
  file.value = null
  if (!f) return
  const ext = f.name.split('.').pop().toLowerCase()
  if (!ALLOWED.includes(ext)) {
    fileError.value = 'Unsupported file type. Choose a .csv, .json or .xml file.'
    return
  }
  file.value = f
}

async function upload() {
  if (!file.value) {
    fileError.value = fileError.value || 'Choose a file first'
    return
  }
  busy.value = true
  try {
    result.value = await api.importFile(file.value, autoClassify.value)
    const { successful, failed } = result.value
    if (failed) toast.error(`Imported ${successful}, ${failed} failed. See details below.`)
    else toast.success(`Imported ${successful} tickets`)
  } catch (e) {
    result.value = null
    toast.error(e.message)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <h1>Bulk import</h1>
  <form class="card form" @submit.prevent="upload">
    <label>File (CSV, JSON or XML)
      <input type="file" accept=".csv,.json,.xml" @change="onFile" />
      <span class="err">{{ fileError }}</span>
    </label>
    <label class="check"><input v-model="autoClassify" type="checkbox" /> Auto-classify imported tickets</label>
    <div class="row"><button class="btn primary" :disabled="busy">{{ busy ? 'Importing…' : 'Import' }}</button></div>
  </form>

  <section v-if="result" class="card">
    <h2>Import summary <small class="muted">({{ result.format }})</small></h2>
    <div class="stats">
      <div><strong>{{ result.total }}</strong><span>Total</span></div>
      <div class="ok"><strong>{{ result.successful }}</strong><span>Successful</span></div>
      <div class="bad"><strong>{{ result.failed }}</strong><span>Failed</span></div>
    </div>
    <ul v-if="result.errors.length" class="errors">
      <li v-for="e in result.errors" :key="e.record">
        <strong>Record {{ e.record }}:</strong> {{ e.errors.join('; ') }}
      </li>
    </ul>
    <router-link class="btn" to="/">View tickets</router-link>
  </section>
</template>
