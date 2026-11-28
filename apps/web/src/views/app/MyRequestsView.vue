<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import CabinetPlaceholder from '@/components/layout/CabinetPlaceholder.vue'

const { t } = useI18n()
</script>

<template>
  <CabinetPlaceholder :title="t('cabinet.tenant.title')" :text="t('cabinet.tenant.text')" />
</template>
