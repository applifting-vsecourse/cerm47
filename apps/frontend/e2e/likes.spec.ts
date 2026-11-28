// End-to-end flows E1 to E5 of cases.md.
// Contract: inside a quack the button is named "Like quack" (not liked) or
// "Unlike quack" (liked). The count is plain text, shown from 1 up.
import { expect, test, type Browser, type Page } from "@playwright/test"

import { signIn } from "./signIn"

const API = "http://localhost:4050/api"

async function postQuackViaApi(page: Page, text: string): Promise<string> {
  const response = await page.request.post(`${API}/quacks`, { data: { text } })
  expect(response.status()).toBe(201)
  return ((await response.json()) as { id: string }).id
}

async function signInAs(browser: Browser, email: string, password: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage()
  await signIn(page, email, password)
  return page
}

const duck = ["caffeinatedduck@example.com", "password1"] as const
const deep = ["deepduckthoughts@example.com", "password2"] as const
const admin = ["admin@example.com", "adminpassword"] as const

const quackWith = (page: Page, text: string) => page.getByRole("article").filter({ hasText: text })

async function openFeed(page: Page) {
  await page.goto("/quacks")
}

// Only the like count is a bare number in a quack ("1 reply" and dates are not).
const countOf = (quack: ReturnType<typeof quackWith>) => quack.getByText(/^\d+$/)

test("E1: I like a quack, it survives a reload, and I take the like back", async ({ page }) => {
  const text = `E2E like quack ${Date.now()}`
  await signIn(page, ...duck)
  await openFeed(page)
  await page.getByLabel("New quack").fill(text)
  await page.getByRole("button", { name: "Quack", exact: true }).click()
  const quack = quackWith(page, text)
  await expect(quack).toBeVisible()

  // a new quack: a like button, no number
  await expect(quack.getByRole("button", { name: "Like quack" })).toBeVisible()
  await expect(countOf(quack)).toHaveCount(0)

  await quack.getByRole("button", { name: "Like quack" }).click()
  await expect(quack.getByRole("button", { name: "Unlike quack" })).toBeVisible()
  await expect(countOf(quack)).toHaveText("1")

  await page.reload()
  await expect(quack.getByRole("button", { name: "Unlike quack" })).toBeVisible()
  await expect(countOf(quack)).toHaveText("1")

  await quack.getByRole("button", { name: "Unlike quack" }).click()
  await expect(quack.getByRole("button", { name: "Like quack" })).toBeVisible()
  await expect(countOf(quack)).toHaveCount(0)

  await page.reload()
  await expect(quack.getByRole("button", { name: "Like quack" })).toBeVisible()
  await expect(countOf(quack)).toHaveCount(0)

  await quack.getByRole("button", { name: "Delete quack" }).click()
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click()
  await expect(quack).toHaveCount(0)
})

test("E2: two people like it, each sees 2 and their own button as liked; a third sees 2 not liked", async ({
  page,
  browser,
}) => {
  const text = `E2E two likes ${Date.now()}`
  await signIn(page, ...duck)
  const id = await postQuackViaApi(page, text)

  const other = await signInAs(browser, ...deep)
  await openFeed(other)
  await quackWith(other, text).getByRole("button", { name: "Like quack" }).click()
  await expect(countOf(quackWith(other, text))).toHaveText("1")

  await openFeed(page) // the author likes their own quack
  await quackWith(page, text).getByRole("button", { name: "Like quack" }).click()
  await expect(countOf(quackWith(page, text))).toHaveText("2")

  for (const person of [page, other]) {
    await person.reload()
    await expect(countOf(quackWith(person, text))).toHaveText("2")
    await expect(
      quackWith(person, text).getByRole("button", { name: "Unlike quack" }),
    ).toBeVisible()
  }

  const third = await signInAs(browser, ...admin)
  await openFeed(third)
  await expect(countOf(quackWith(third, text))).toHaveText("2")
  await expect(quackWith(third, text).getByRole("button", { name: "Like quack" })).toBeVisible()

  expect((await page.request.delete(`${API}/quacks/${id}`)).status()).toBe(204)
})

test("E3: I like a quack from a search result, and the plain feed agrees", async ({
  page,
  browser,
}) => {
  const text = `E2E searchable ${Date.now()}`
  const author = await signInAs(browser, ...deep)
  const id = await postQuackViaApi(author, text)

  await signIn(page, ...duck)
  await openFeed(page)
  await page.getByLabel("Search quacks").fill(text)
  await quackWith(page, text).getByRole("button", { name: "Like quack" }).click()
  await expect(countOf(quackWith(page, text))).toHaveText("1")

  await page.getByRole("button", { name: "Clear search" }).click()
  await expect(quackWith(page, text).getByRole("button", { name: "Unlike quack" })).toBeVisible()
  await expect(countOf(quackWith(page, text))).toHaveText("1")

  expect((await author.request.delete(`${API}/quacks/${id}`)).status()).toBe(204)
})

test("E4: a deleted quack shows no like button and no count, and keeps its reply", async ({
  page,
  browser,
}) => {
  const text = `E2E liked then deleted ${Date.now()}`
  const replyText = `E2E reply to liked ${Date.now()}`
  await signIn(page, ...duck)
  const id = await postQuackViaApi(page, text)
  const other = await signInAs(browser, ...deep)
  await openFeed(other)
  await quackWith(other, text).getByRole("button", { name: "Like quack" }).click()
  await expect(countOf(quackWith(other, text))).toHaveText("1")
  const reply = await other.request.post(`${API}/quacks/${id}/replies`, {
    data: { text: replyText },
  })
  expect(reply.status()).toBe(201)
  const replyId = ((await reply.json()) as { id: string }).id

  expect((await page.request.delete(`${API}/quacks/${id}`)).status()).toBe(204)
  await openFeed(other)

  const tombstone = other
    .getByRole("article")
    .filter({ hasText: "This quack was deleted" })
    .filter({ has: other.getByRole("button", { name: "1 reply" }) })
  await expect(tombstone).toBeVisible()
  await expect(tombstone.getByRole("button", { name: /like quack/i })).toHaveCount(0)
  await expect(countOf(tombstone)).toHaveCount(0)

  expect((await other.request.delete(`${API}/quacks/${id}/replies/${replyId}`)).status()).toBe(204)
})

test("E5: a second like sent straight to the API is refused and the page still says 1", async ({
  page,
}) => {
  const text = `E2E double like ${Date.now()}`
  await signIn(page, ...duck)
  const id = await postQuackViaApi(page, text)
  await openFeed(page)
  await quackWith(page, text).getByRole("button", { name: "Like quack" }).click()
  await expect(countOf(quackWith(page, text))).toHaveText("1")

  expect((await page.request.post(`${API}/quacks/${id}/like`)).status()).toBe(409)

  await page.reload()
  await expect(countOf(quackWith(page, text))).toHaveText("1")

  expect((await page.request.delete(`${API}/quacks/${id}`)).status()).toBe(204)
})
