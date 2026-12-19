import {
  pointerWithin,
  type CollisionDetection,
  type Modifier,
} from "@dnd-kit/core";
import { removeSongFromPlaylist } from "@/core/playlists";

/**
 * Keeps the drag ghost centred on the pointer.
 *
 * Without it the overlay keeps the dragged row's own position, so the ghost is
 * centred on the row rather than the cursor until the pointer moves, and stays
 * offset by however far from the row's centre it was grabbed.
 */
export const centerOnCursor: Modifier = ({
  activatorEvent,
  draggingNodeRect,
  transform,
}) => {
  if (!(activatorEvent instanceof PointerEvent) || draggingNodeRect === null) {
    return transform;
  }

  const offsetX =
    activatorEvent.clientX - draggingNodeRect.left - draggingNodeRect.width / 2;
  const offsetY =
    activatorEvent.clientY - draggingNodeRect.top - draggingNodeRect.height / 2;

  return { ...transform, x: transform.x + offsetX, y: transform.y + offsetY };
};

/**
 * Only a target the pointer is actually inside counts.
 *
 * `closestCenter` returns the nearest droppable wherever the pointer is, so a
 * sidebar row lit up while the pointer was still out in the library. Returning
 * nothing when the pointer is outside every zone also keeps the drop-outside
 * gesture (dragging a track out of a playlist) working, since `over` is null.
 */
export const pointerOnlyCollision: CollisionDetection = (args) =>
  pointerWithin(args);

/** Take each song out of the playlist, one write per song. */
export async function removeFromPlaylist(
  playlistId: string,
  songIds: string[]
): Promise<void> {
  for (const songId of songIds) {
    try {
      await removeSongFromPlaylist(playlistId, songId);
    } catch (error) {
      console.warn("Could not remove the track from the playlist", error);
    }
  }
}
