// Cases R11 to R13 of cases.md.
// Contract: the button is named "Like quack" (not liked) or "Unlike quack"
// (liked); the count is plain text next to it, shown from 1 up.
import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { deferred, renderFeed, setServerQuack } from "@/features/quack/components/likeTestHarness"
import type { LikeState } from "@/features/quack/lib/likeMath"

const likeQuack = vi.hoisted(() => vi.fn())
const unlikeQuack = vi.hoisted(() => vi.fn())
vi.mock("@/features/quack/api/likeQuack", () => ({ likeQuack, unlikeQuack }))

const likeButton = () => screen.getByRole("button", { name: "Like quack" })
const unlikeButton = () => screen.getByRole("button", { name: "Unlike quack" })

describe("LikeButton", () => {
  beforeEach(() => {
    likeQuack.mockReset()
    unlikeQuack.mockReset()
  })

  it("R11: shows the button without a number at 0", () => {
    renderFeed({ likeCount: 0, isLikedByMe: false })

    expect(likeButton()).toBeInTheDocument()
    expect(screen.queryByText(/\d/)).not.toBeInTheDocument()
  })

  it("R11: shows the number from 1 up", () => {
    renderFeed({ likeCount: 3, isLikedByMe: true })

    expect(unlikeButton()).toBeInTheDocument()
    expect(screen.getByText("3")).toBeInTheDocument()
  })

  it("R12: shows the like at once, before the server answers", async () => {
    renderFeed({ likeCount: 0, isLikedByMe: false })
    likeQuack.mockReturnValue(deferred<LikeState>().promise)

    await userEvent.click(likeButton())

    expect(unlikeButton()).toBeInTheDocument()
    expect(screen.getByText("1")).toBeInTheDocument()
    expect(likeQuack).toHaveBeenCalledWith("q1")
  })

  it("R12: goes back to 0 likes and not liked when the server fails", async () => {
    renderFeed({ likeCount: 0, isLikedByMe: false })
    likeQuack.mockRejectedValue(new Error("network down"))

    await userEvent.click(likeButton())

    await waitFor(() => expect(likeButton()).toBeInTheDocument())
    expect(screen.queryByText(/\d/)).not.toBeInTheDocument()
  })

  it("R13: quick clicks reach the server in order and the last one stays", async () => {
    renderFeed({ likeCount: 0, isLikedByMe: false })
    const first = deferred<LikeState>()
    likeQuack.mockReturnValue(first.promise)
    unlikeQuack.mockResolvedValue({ likeCount: 0, isLikedByMe: false })

    await userEvent.click(likeButton())
    await userEvent.click(unlikeButton())
    // the second call waits for the first
    expect(unlikeQuack).not.toHaveBeenCalled()

    setServerQuack({ id: "q1", likeCount: 0, isLikedByMe: false })
    first.resolve({ likeCount: 1, isLikedByMe: true })

    await waitFor(() => expect(unlikeQuack).toHaveBeenCalledWith("q1"))
    await waitFor(() => expect(likeButton()).toBeInTheDocument())
    expect(screen.queryByText(/\d/)).not.toBeInTheDocument()
  })
})
