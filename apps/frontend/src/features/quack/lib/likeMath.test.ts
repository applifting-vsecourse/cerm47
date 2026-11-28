import { describe, expect, it } from "vitest"

import { withLike } from "@/features/quack/lib/likeMath"

describe("withLike", () => {
  it("R1: a like adds one", () => {
    expect(withLike({ likeCount: 0, isLikedByMe: false }, true)).toEqual({
      likeCount: 1,
      isLikedByMe: true,
    })
  })

  it("R2: taking back removes one", () => {
    expect(withLike({ likeCount: 1, isLikedByMe: true }, false)).toEqual({
      likeCount: 0,
      isLikedByMe: false,
    })
  })

  it("R10: like then take back is a round trip", () => {
    const start = { likeCount: 3, isLikedByMe: false }
    expect(withLike(withLike(start, true), false)).toEqual(start)
  })

  it("keeps everything else on the quack", () => {
    const quack = { id: "q1", text: "hi", likeCount: 0, isLikedByMe: false }
    expect(withLike(quack, true)).toEqual({ ...quack, likeCount: 1, isLikedByMe: true })
  })
})
