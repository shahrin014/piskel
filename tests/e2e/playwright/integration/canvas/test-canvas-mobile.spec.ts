import test, { expect } from '@playwright/test';
import {
  assertColorRows,
  clickTool,
  getLayerItems,
  getPixelScreenPosition,
  getSpritePixelSize,
  gridFromRows,
  openEditor,
  setPrimaryColor,
  setPiskelFromGrid,
  tapPixel,
  testId,
} from '../../testutils';

/** An empty 10x10 frame */
const EMPTY = [
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
];

test.describe('Mobile layout', () => {
  test.use({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });

  test('the canvas, tools and frames fit on a phone screen and a tap draws', { tag: ['@canvas.mobile-layout', '@canvas.touch'] }, async ({ page }) => {
    await openEditor(page);
    await setPiskelFromGrid(page, gridFromRows(EMPTY));

    // The drawing canvas sits entirely inside the phone viewport.
    const canvasBox = await testId(page, 'drawing-canvas').boundingBox();
    expect(canvasBox).not.toBeNull();
    expect(canvasBox!.x).toBeGreaterThanOrEqual(0);
    expect(canvasBox!.y).toBeGreaterThanOrEqual(0);
    expect(canvasBox!.x + canvasBox!.width).toBeLessThanOrEqual(390);
    expect(canvasBox!.y + canvasBox!.height).toBeLessThanOrEqual(844);

    // The pen tool (in the bottom bar) and the frames strip are on screen too.
    const penBox = await page.locator('[data-tool-id="tool-pen"]').boundingBox();
    expect(penBox).not.toBeNull();
    expect(penBox!.x).toBeGreaterThanOrEqual(0);
    expect(penBox!.x + penBox!.width).toBeLessThanOrEqual(390);
    const framesBox = await testId(page, 'frame-list').boundingBox();
    expect(framesBox).not.toBeNull();
    expect(framesBox!.x + framesBox!.width).toBeLessThanOrEqual(390);

    // Tap a pixel with the pen: only this pixel is drawn.
    await clickTool(page, 'tool-pen');
    await setPrimaryColor(page, '#FF0000');
    await tapPixel(page, 1, 1);
    await assertColorRows(page, [
      '..........',
      '.R........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
    ]);
  });

  test('the layers panel toggles from the Panels button and touches on it do not draw', { tag: ['@canvas.mobile-layout', '@canvas.touch'] }, async ({ page }) => {
    await openEditor(page);
    await setPiskelFromGrid(page, gridFromRows(EMPTY));
    await clickTool(page, 'tool-pen');
    await setPrimaryColor(page, '#FF0000');
    await tapPixel(page, 1, 1);

    // The layers live in the side panel, hidden until toggled.
    await expect(getLayerItems(page).first()).toBeHidden();

    // Open the panel with the Panels button next to the canvas.
    await testId(page, 'mobile-panels-button').tap();
    await expect(getLayerItems(page).first()).toBeVisible();

    // Tap where a sprite pixel would be under the open panel: the touch
    // lands on the panel, so nothing is drawn there.
    const underPanel = await getPixelScreenPosition(page, 8, 9);
    await page.touchscreen.tap(underPanel.x, underPanel.y);
    await assertColorRows(page, [
      '..........',
      '.R........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
    ]);

    // Close the panel again.
    await testId(page, 'mobile-panels-button').tap();
    await expect(getLayerItems(page).first()).toBeHidden();
  });

  test('the + and - buttons next to the canvas zoom in and out', { tag: ['@canvas.mobile-zoom-controls'] }, async ({ page }) => {
    await openEditor(page);

    // The default 32x32 sprite is zoomed to fit: one sprite pixel is a
    // few screen pixels wide, with room to zoom in further.
    const fitSize = await getSpritePixelSize(page);

    // Zoom in with the + button.
    await testId(page, 'mobile-zoom-in').tap();
    const zoomedInSize = await getSpritePixelSize(page);
    expect(zoomedInSize).toBeGreaterThan(fitSize);

    // Zoom back out with the - button.
    await testId(page, 'mobile-zoom-out').tap();
    expect(await getSpritePixelSize(page)).toBeLessThan(zoomedInSize);
  });
});

test.describe('Small desktop window', () => {
  test.use({ viewport: { width: 800, height: 600 } });

  test('keeps the desktop layout', { tag: ['@canvas.mobile-layout'] }, async ({ page }) => {
    await openEditor(page);

    // The mobile controls are hidden and the layers stay in the right column.
    await expect(testId(page, 'mobile-panels-button')).toBeHidden();
    await expect(getLayerItems(page).first()).toBeVisible();

    // The tools stay in the left column, not in a bottom bar.
    const toolSectionBox = await page.locator('#tool-section').boundingBox();
    expect(toolSectionBox!.y).toBe(0);
  });
});
