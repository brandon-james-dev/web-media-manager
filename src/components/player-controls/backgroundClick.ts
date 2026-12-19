/**
 * Elements that own their own click. A tap that lands on one of these must not
 * also toggle the playback chrome, or pressing play would hide the controls.
 *
 * `data-no-bg-click` is the escape hatch for a control surface that is not a
 * button, link, list item or slider: the compact seek row (track plus its time
 * labels) and the queue and up-next panels. Without it, tapping their padding
 * would read as a tap on empty space.
 */
const INTERACTIVE_SELECTOR =
  "button, a, li, [role='slider'], [data-no-bg-click]";

/**
 * Whether a click on `target` counts as a tap on empty space.
 *
 * The now-playing overlay and the player bar are separate portals stacked on
 * top of each other, so both need this check to make a tap anywhere on a phone
 * toggle the controls.
 *
 * The check is against `Element`, not `HTMLElement`: a tap on a button lands on
 * the icon inside it, which is an `SVGElement`. Treating that as empty space
 * made pressing play hide the controls it was meant to operate.
 */
export function isBackgroundClick(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return true;
  return target.closest(INTERACTIVE_SELECTOR) === null;
}
