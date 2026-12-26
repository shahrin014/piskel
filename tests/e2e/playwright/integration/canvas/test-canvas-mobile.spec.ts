import test, { expect } from '@playwright/test';
import {
  assertColorRows,
  clickTool,
  getLayerItems,
  getPixelScreenPosition,
  getSpritePixelSize,
  gridFromRows,
  openEditor,
  pinchOnCanvas,
  setPrimaryColor,
  setPiskelFromGrid,
  tapPixel,
  testId,
  toggleMobileDrawer,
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

  test('the canvas fills the phone screen and tools and frames open from drawers', { tag: ['@canvas.mobile-layout', '@canvas.touch'] }, async ({ page }) => {
    await openEditor(page);
    await setPiskelFromGrid(page, gridFromRows(EMPTY));

    // The desktop header is hidden and the canvas fills the phone screen.
    await expect(testId(page, 'app-header')).toBeHidden();
    await expect(testId(page, 'mobile-new-button')).toBeVisible();
    const canvasBox = await testId(page, 'drawing-canvas').boundingBox();
    expect(canvasBox).not.toBeNull();
    expect(canvasBox!.x).toBeGreaterThanOrEqual(0);
    expect(canvasBox!.y).toBeGreaterThanOrEqual(0);
    expect(canvasBox!.x + canvasBox!.width).toBeLessThanOrEqual(390);
    expect(canvasBox!.y + canvasBox!.height).toBeLessThanOrEqual(844);
    expect(canvasBox!.width).toBeGreaterThan(370);
    expect(canvasBox!.height).toBeGreaterThan(780);

    // The tools and frames live in drawers, hidden until toggled.
    await expect(page.locator('[data-tool-id="tool-pen"]')).toBeHidden();
    await expect(testId(page, 'frame-list')).toBeHidden();

    // Open the tools drawer: the pen tool is on screen.
    await toggleMobileDrawer(page, 'tools');
    const penBox = await page.locator('[data-tool-id="tool-pen"]').boundingBox();
    expect(penBox).not.toBeNull();
    expect(penBox!.x).toBeGreaterThanOrEqual(0);
    expect(penBox!.x + penBox!.width).toBeLessThanOrEqual(390);

    // Open the frames drawer: the frames strip is on screen.
    await toggleMobileDrawer(page, 'frames');
    const framesBox = await testId(page, 'frame-list').boundingBox();
    expect(framesBox).not.toBeNull();
    expect(framesBox!.x).toBeGreaterThanOrEqual(0);
    expect(framesBox!.x + framesBox!.width).toBeLessThanOrEqual(390);

    // Close the frames drawer, pick the pen and red, then close the tools
    // drawer so the canvas is clear.
    await toggleMobileDrawer(page, 'frames');
    await clickTool(page, 'tool-pen');
    await setPrimaryColor(page, '#FF0000');
    await toggleMobileDrawer(page, 'tools');

    // Tap a pixel with the pen: only this pixel is drawn.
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
    await toggleMobileDrawer(page, 'tools');
    await clickTool(page, 'tool-pen');
    await setPrimaryColor(page, '#FF0000');
    await toggleMobileDrawer(page, 'tools');
    await tapPixel(page, 1, 1);

    // The layers live in the side panel, hidden until toggled.
    await expect(getLayerItems(page).first()).toBeHidden();

    // Open the panel with the Panels button next to the canvas.
    await toggleMobileDrawer(page, 'panels');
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
    await toggleMobileDrawer(page, 'panels');
    await expect(getLayerItems(page).first()).toBeHidden();
  });

  test('the settings actions open from the Settings button', { tag: ['@canvas.mobile-layout'] }, async ({ page }) => {
    await openEditor(page);

    // Settings actions are hidden until toggled.
    await expect(page.locator('[data-setting="save"]')).toBeHidden();
    await toggleMobileDrawer(page, 'settings');
    await expect(page.locator('[data-setting="save"]')).toBeVisible();
  });

  test('pinching two fingers on the canvas zooms in and out without drawing', { tag: ['@canvas.pinch-zoom'] }, async ({ page }) => {
    await openEditor(page);
    await setPiskelFromGrid(page, gridFromRows(EMPTY));

    const canvasBox = await testId(page, 'drawing-canvas').boundingBox();
    const center = {
      x: canvasBox!.x + canvasBox!.width / 2,
      y: canvasBox!.y + canvasBox!.height / 2,
    };

    // Bring two fingers together: the sprite pixels get smaller.
    const fitSize = await getSpritePixelSize(page);
    await pinchOnCanvas(page, center, 90, 30);
    const zoomedOutSize = await getSpritePixelSize(page);
    expect(zoomedOutSize).toBeLessThan(fitSize);

    // Spread the fingers: the sprite pixels get bigger again.
    await pinchOnCanvas(page, center, 30, 90);
    expect(await getSpritePixelSize(page)).toBeGreaterThan(zoomedOutSize);

    // The pinch gestures did not draw anything.
    await assertColorRows(page, EMPTY);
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
