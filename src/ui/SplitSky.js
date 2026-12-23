import * as THREE from 'three';

/**
 * The 1000 Mimi Games sky: half red, half white. It starts red on the left and white on the right; then the whole background
 * fades to black, and comes back the other way round (white, then red), and so on for as long as the menu is open.
 */
export const RED = '#d01224';
export const WHITE = '#f4f4f6';
export const HOLD = 6;      // seconds each arrangement stays up
export const FADE = 0.8;    // seconds to fade out, and to fade back in
export const DARK = 0.4;    // seconds of full black in between
const CYCLE = HOLD + FADE * 2 + DARK;

/** What the sky looks like `t` seconds in: which side is red, and how black the screen is (0 clear, 1 black). */
export function splitAt(t) {
  const n = Math.floor(t / CYCLE);
  const u = t - n * CYCLE;
  const swapAt = HOLD + FADE + DARK / 2;          // the sides change places while nobody can see
  const redLeft = (n + (u >= swapAt ? 1 : 0)) % 2 === 0;
  let black = 0;
  if (u > HOLD) black = u < HOLD + FADE ? (u - HOLD) / FADE : u < HOLD + FADE + DARK ? 1 : 1 - (u - HOLD - FADE - DARK) / FADE;
  return { redLeft, black: Math.min(1, Math.max(0, black)) };
}

/** Paints the two halves onto a 2-pixel-wide canvas (one pixel per side). */
export function paintSplit(ctx, height, redLeft) {
  ctx.fillStyle = redLeft ? RED : WHITE;
  ctx.fillRect(0, 0, 1, height);
  ctx.fillStyle = redLeft ? WHITE : RED;
  ctx.fillRect(1, 0, 1, height);
}

/** A black sheet right in front of the camera; set its opacity to fade the whole background out. */
export function makeVeil(scene, camera) {
  if (!camera.parent) scene.add(camera);
  const veil = new THREE.Mesh(
    new THREE.PlaneGeometry(4, 4),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false }),
  );
  veil.position.z = -0.5;
  veil.renderOrder = 999;
  veil.visible = false;
  camera.add(veil);
  return (k) => { veil.material.opacity = k; veil.visible = k > 0.001; };
}
