import { api } from "@/lib/api-client"

import { likeStateSchema } from "@/features/quack/api/quackSchemas"
import type { LikeState } from "@/features/quack/lib/likeMath"

export async function likeQuack(quackId: string): Promise<LikeState> {
  return likeStateSchema.parse(await api.post(`quacks/${quackId}/like`).json())
}

export async function unlikeQuack(quackId: string): Promise<LikeState> {
  return likeStateSchema.parse(await api.delete(`quacks/${quackId}/like`).json())
}
