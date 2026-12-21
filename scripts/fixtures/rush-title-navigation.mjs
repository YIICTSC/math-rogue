// Use the real title and mode selector so browser checks exercise both steps.
export async function startRushMix(page, activate = button => button.click()) {
  await activate(page.locator('[data-asr-open-start]'));
  await activate(page.getByRole('button', { name: /^(ミックスラッシュ|Mix Rush)$/ }));
}

export async function openRushLauncher(page, activate = button => button.click()) {
  const menu = page.getByRole('button', { name: 'ミニゲーム', exact: true });
  await menu.waitFor({ timeout: 90_000 });
  const limitNotice = page.locator('[role=dialog][aria-labelledby=web-play-limit-title]');
  if (await limitNotice.isVisible()) {
    await activate(limitNotice.getByRole('button', { name: 'わかった！', exact: true }));
  }
  await activate(menu);
  await page.locator('.mini-launch-grid').waitFor();
}

export async function chooseRushProblems(page, activate = button => button.click()) {
  const picker = page.locator('[data-gamepad-initial-scope^=mode-selection-]').first();
  await picker.waitFor();
  const math = picker.getByRole('button', { name: /^(計算|けいさん)$/ }).first();
  if (await math.isVisible()) await activate(math);
  await activate(picker.getByRole('button', { name: /1(?:けた|ケタ).*(?:たしざん|たし算)/ }).first());
  await activate(picker.getByRole('button', { name: /この(?:条件|じょうけん)で\s*(?:開始|かいし|はじめる)/ }).first());
}
