import { expect, test } from "@playwright/test"

test("初期HTMLはデータ取得を待たずにヘッダーと読み込み中表示を先に返す", async ({
  request,
}) => {
  const response = await request.get("/")
  expect(response.ok()).toBe(true)

  const html = await response.text()
  const headerIndex = html.indexOf("Notionのデータを更新")
  const skeletonIndex = html.indexOf('data-testid="dashboard-skeleton"')
  const contentIndex = html.indexOf("週間レビュー")

  expect(headerIndex).toBeGreaterThanOrEqual(0)
  expect(skeletonIndex).toBeGreaterThan(headerIndex)
  // データ依存の本文は静的シェルの後からストリーミングされる。
  expect(contentIndex).toBeGreaterThan(skeletonIndex)
})

test("データ取得後は読み込み中表示が消え、本文と書き出し操作が表示される", async ({
  page,
}) => {
  await page.goto("/")

  await expect(page.getByTestId("dashboard-skeleton")).toHaveCount(0)
  await expect(page.getByRole("region", { name: "週間レビュー" })).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Notionのデータを更新" })
  ).toBeEnabled()

  const pageWidth = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
  }))
  expect(pageWidth.content).toBeLessThanOrEqual(pageWidth.viewport)
})
