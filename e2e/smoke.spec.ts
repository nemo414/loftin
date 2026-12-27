import { expect, test } from '@playwright/test';

test.describe('Loftin critical user flows', () => {
  test('1. Guest load renders 3D canvas and idle timer cleanly without uncaught errors', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page).toHaveTitle('Loftin');
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'Start Lock In' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('2. Grouped 7-method selector opens and Focus Lock hides Shop and Edit Room', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Pomodoro' }).first().click();

    const dialog = page.getByRole('dialog', { name: 'Study Method Selector' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Fokus & Waktu')).toBeVisible();
    await expect(dialog.getByText('Pemahaman & Hafalan')).toBeVisible();
    await expect(dialog.getByText('Membaca & Latihan')).toBeVisible();
    await expect(dialog.getByText('Cocok untuk latihan soal campuran lintas topik')).toBeVisible();

    await dialog.getByRole('button', { name: /Interleaving/i }).click();
    await expect(dialog.getByText('Input 2-3 Topik Bergantian')).toBeVisible();

    await dialog.getByRole('button', { name: /SQ3R/i }).click();
    await expect(dialog.getByText('Timer Survey')).toBeVisible();

    await dialog.getByRole('button', { name: /Spaced Repetition Lite/i }).click();
    await expect(dialog.getByText('Due for Review')).toBeVisible();

    await dialog.getByRole('button', { name: /Pomodoro/i }).click();
    await dialog.getByRole('button', { name: 'Mulai Lock In' }).click();

    await expect(page.getByRole('button', { name: 'Abort focus session' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Room Shop' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Edit room' })).toBeHidden();
  });

  test('3. Studio Inspector shows starter room expansion, locked room preview, and Shop opens', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Style, pet and room mode' }).click();

    const inspector = page.getByRole('dialog', { name: 'Studio Inspector' });
    await expect(inspector).toBeVisible();
    await expect(inspector.getByText('Starter Room Size')).toBeVisible();
    await expect(inspector.getByRole('button', { name: /Expand ke 10x10/i })).toBeVisible();
    await expect(inspector.getByRole('button', { name: 'Preview' }).first()).toBeVisible();

    await inspector.getByRole('button', { name: 'Close studio inspector' }).click();
    await page.getByRole('button', { name: 'Room Shop' }).click();
    await expect(page.getByRole('dialog', { name: /Room Gallery/i })).toBeVisible();
  });

  test('4. Edit Room mode opens floating dock and exits cleanly', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Edit room' }).click();

    const editSection = page.getByRole('region', { name: 'Edit room controls' });
    await expect(editSection).toBeVisible();
    await expect(editSection.getByRole('button', { name: 'Done' })).toBeVisible();

    await editSection.getByRole('button', { name: 'Done' }).click();
    await expect(editSection).toBeHidden();
  });

  test('5. Narrow split-screen viewport (450x800) has no horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 450, height: 800 });
    await page.goto('/');

    await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Lock In' })).toBeVisible();

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
  });
});
