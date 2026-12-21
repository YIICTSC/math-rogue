export async function dismissWebPlayLimitNotice(page) {
  const notice = page.locator('[role=dialog][aria-labelledby=web-play-limit-title]');
  if (await notice.isVisible()) await notice.getByRole('button').click();
}
