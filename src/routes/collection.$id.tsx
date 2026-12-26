import { createFileRoute } from '@tanstack/react-router'

import { idParams, requireId } from '@/lib/params'

export const Route = createFileRoute('/collection/$id')({
  params: idParams,
  beforeLoad: requireId,
})
