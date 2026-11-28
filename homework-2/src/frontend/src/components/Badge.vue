<script setup>
import { label } from '../validation'
defineProps({ value: String, kind: String })
</script>
<template>
  <span :class="['badge', kind, value]">{{ label(value) }}</span>
</template>
