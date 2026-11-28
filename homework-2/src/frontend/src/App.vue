<script setup>
import { useToast } from './stores/toast'
const toast = useToast()
</script>

<template>
  <header class="topbar">
    <router-link to="/" class="brand">🎧 Support Desk</router-link>
    <nav>
      <router-link to="/">Tickets</router-link>
      <router-link to="/new">New ticket</router-link>
      <router-link to="/import">Import</router-link>
    </nav>
  </header>
  <main class="container"><router-view /></main>
  <div class="toasts" aria-live="polite">
    <div v-for="t in toast.items" :key="t.id" :class="['toast', t.type]" role="status">
      <span>{{ t.message }}</span>
      <button class="link" @click="toast.dismiss(t.id)" aria-label="Dismiss">×</button>
    </div>
  </div>
</template>
