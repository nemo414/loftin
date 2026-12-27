import { expect, test } from '@playwright/test';

test.describe('Loftin critical user flows', () => {
  test('1. Guest load renders 3D canvas and idle timer cleanly without uncaught errors', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await expect(page).toHaveTitle('Loftin');
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'Start Lock In' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('2. Grouped 7-method selector opens and Focus Lock hides Shop, Edit Room, and Coin Store', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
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
    await expect(page.getByRole('button', { name: 'Open Coin Store' })).toBeHidden();
  });

  test('3. Avatar Styling Studio, 5-Category Room Gallery Shop, My Rooms, and Coin Store work cleanly', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Avatar Styling Studio' }).click();

    const studio = page.getByRole('dialog', { name: 'Avatar Styling Studio' });
    await expect(studio).toBeVisible();
    await studio.getByRole('button', { name: 'Close avatar studio' }).click();
    await expect(studio).toBeHidden();

    await page.getByRole('button', { name: 'Room Shop' }).click();
    const shop = page.getByRole('dialog', { name: /Room Gallery/i });
    await expect(shop).toBeVisible();
    await expect(shop.getByRole('button', { name: 'Workstation' })).toBeVisible();
    await expect(shop.getByRole('button', { name: 'Room & Finishes' })).toBeVisible();
    await expect(shop.getByRole('button', { name: 'Furniture' })).toBeVisible();
    await expect(shop.getByRole('button', { name: 'Decor' })).toBeVisible();
    await expect(shop.getByRole('button', { name: 'Owned' })).toBeVisible();

    // Navigate to Room & Finishes -> My Rooms and create 2nd Free slot
    await shop.getByRole('button', { name: 'Room & Finishes' }).click();
    await expect(shop.getByText('1 / 2 slots used')).toBeVisible();
    await shop.getByRole('button', { name: 'New Room' }).click();
    await expect(shop.getByText('2 / 2 slots used')).toBeVisible();
    await expect(shop.getByRole('button', { name: 'Unlock More Slots' })).toBeVisible();

    // Open Coin Store from Unlock More Slots
    await shop.getByRole('button', { name: 'Unlock More Slots' }).click();
    const coinStore = page.getByRole('dialog', { name: 'Coin Store & Loftin Pro' });
    await expect(coinStore).toBeVisible();
    await expect(coinStore.getByText('Architect Pack')).toBeVisible();
    await coinStore.getByRole('button', { name: 'Close Coin Store' }).click();
    await expect(coinStore).toBeHidden();
  });

  test('4. Edit Room mode opens floating dock and exits cleanly', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Edit room' }).click();

    const editSection = page.getByRole('region', { name: 'Edit room controls' });
    await expect(editSection).toBeVisible();
    await expect(editSection.getByRole('button', { name: 'Done' })).toBeVisible();

    await editSection.getByRole('button', { name: 'Done' }).click();
    await expect(editSection).toBeHidden();
  });

  test('5. Split-screen viewports (390x844 and 540x900) have zero horizontal overflow and Single Active Bottom Sheet', async ({
    page,
  }) => {
    for (const vp of [
      { width: 390, height: 844 },
      { width: 540, height: 900 },
    ]) {
      await page.setViewportSize(vp);
      await page.goto('/');

      await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Lock In' })).toBeVisible();

      const mobileDock = page.getByRole('navigation', { name: 'Mobile quick actions' });
      await expect(mobileDock).toBeVisible();

      // Open Tasks Bottom Sheet, then open Sound -> Tasks closes automatically
      await mobileDock.getByRole('button', { name: 'Tasks' }).click();
      await expect(
        page.getByRole('complementary', { name: 'Daily tasks and review schedule' }),
      ).toBeVisible();

      await mobileDock.getByRole('button', { name: 'Sound' }).click();
      await expect(
        page.getByRole('complementary', { name: 'Daily tasks and review schedule' }),
      ).toBeHidden();
      await expect(
        page.getByRole('complementary', { name: 'Ambient sound mixer and Spotify player' }),
      ).toBeVisible();

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasOverflow, `No horizontal overflow at ${vp.width}x${vp.height}`).toBe(false);
    }
  });

  test('6. Sound mixer switches cleanly between Ambience and Spotify tabs without external load', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Sound and battery' }).click();

    const mixer = page.getByRole('complementary', {
      name: 'Ambient sound mixer and Spotify player',
    });
    await expect(mixer).toBeVisible();
    await expect(mixer.getByRole('tab', { name: 'Ambience' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(mixer.locator('iframe')).toHaveCount(0);

    await mixer.getByRole('tab', { name: 'Spotify' }).click();
    await expect(mixer.getByRole('tab', { name: 'Spotify' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(mixer.getByText('Focus Playlists')).toBeVisible();
    await expect(mixer.getByRole('button', { name: 'Lo-Fi Beats' })).toBeVisible();
    await expect(mixer.locator('iframe')).toHaveCount(0);

    await mixer.getByLabel('Spotify playlist or track link').fill('https://evil.example/bad');
    await mixer.getByRole('button', { name: 'Load' }).click();
    await expect(mixer.getByRole('alert')).toBeVisible();
    await expect(mixer.locator('iframe')).toHaveCount(0);

    await mixer.getByRole('tab', { name: 'Ambience' }).click();
    await expect(mixer.getByText('Cozy Lofi Chords')).toBeVisible();
  });

  test('7. Custom Pomodoro, Daily Focus Goal, and Privacy & Credits modal work cleanly', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    // Custom Pomodoro inside Study Method Selector
    await page.getByRole('button', { name: 'Pomodoro' }).first().click();
    const selector = page.getByRole('dialog', { name: 'Study Method Selector' });
    await selector.getByRole('button', { name: 'Custom' }).click();
    await expect(selector.getByLabel('Durasi fokus kustom')).toBeVisible();
    await expect(selector.getByLabel('Durasi istirahat kustom')).toBeVisible();
    await selector.getByRole('button', { name: 'Tutup pemilih metode' }).click();

    // Daily Focus Goal inside Study Profile
    await page.getByRole('button', { name: 'Account and study profile' }).click();
    await page.getByRole('button', { name: 'Study Profile', exact: true }).click();
    const profile = page.getByRole('dialog', { name: 'Study Profile analytics' });
    await expect(profile.getByText('Daily Focus Goal')).toBeVisible();
    await profile.getByRole('button', { name: '90m' }).click();
    await expect(profile.getByText('/ 90m')).toBeVisible();
    await profile.getByRole('button', { name: 'Close study profile' }).click();

    // Privacy & Credits modal
    await page.getByRole('button', { name: 'Account and study profile' }).click();
    await page.getByRole('button', { name: 'Privacy & Credits' }).click();
    const legal = page.getByRole('dialog', { name: 'Privacy Policy and Credits' });
    await expect(legal).toBeVisible();
    await legal.getByRole('tab', { name: 'Credits' }).click();
    await expect(legal.getByText('Poly Haven (CC0 Public Domain)')).toBeVisible();
    await legal.getByRole('button', { name: 'Close privacy and credits' }).click();
    await expect(legal).toBeHidden();
  });
});
