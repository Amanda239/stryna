<template>
  <Teleport to="body"><div class="admin-modal-backdrop" @mousedown.self="emit('close')">
      <section
        class="admin-modal"
        :class="`admin-modal-${size || 'medium'}`"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
      >
        <header class="admin-modal-header">
          <div>
            <h2>{{ title }}</h2>
            <p v-if="description">{{ description }}</p>
          </div>
          <button class="admin-modal-close" type="button" aria-label="Tutup" @click="emit('close')">
            <X :size="20" />
          </button>
        </header>
        <div class="admin-modal-content"><slot /></div>
      </section></div></Teleport>
</template>
<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { X } from 'lucide-vue-next'
defineProps<{ title: string; description?: string; size?: 'medium' | 'large' }>()
const emit = defineEmits<{ close: [] }>()
function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape') emit('close')
}
onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))
</script>
