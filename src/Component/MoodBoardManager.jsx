import PhotoListManager from "./PhotoListManager";
import useSettingsStore from "../stores/settingsStore";
import {
  BUILT_IN_MOOD_PHOTOS,
  MOOD_BOARD_SETTING_KEY,
  parseMoodBoardPhotos,
} from "../Data/moodBoard";

/*
 * Admin → Mood Board. This is the direct control for the "Inspiration" wall on
 * the home page: whatever is saved here is what the wall shows, in this order,
 * laid out as the collage.
 *
 * Until the shop saves a list here the wall follows the Gallery photographs,
 * so nobody has to upload the same picture twice — see the notice the manager
 * shows while that is still true.
 */

const COPY = {
  title: "Mood Board",
  intro:
    "The photographs in the “Inspiration” wall on the home page. Save a list here and the wall shows exactly that, in this order.",
  addHeading: "Add a photograph",
  loadingText: "Loading Mood Board photos…",
  emptyText: "No photographs — the wall keeps showing your Gallery photos.",
  builtInLabel: "Reset to the Gallery photos",
  builtInSavedMessage: "The wall is back to your Gallery photos",
  builtInNotice:
    "The wall is showing your Gallery photos. Add or reorder photographs here and press Save photos to give the Mood Board its own set.",
  dirtyText:
    "You have unsaved changes — the home page still shows the wall as it was.",
  storageFolder: "mood-board",
  savedMessage: (count) =>
    `${count} photograph${count === 1 ? "" : "s"} saved`,
};

export default function MoodBoardManager() {
  const refresh = useSettingsStore((s) => s.fetchMoodBoard);

  return (
    <PhotoListManager
      settingKey={MOOD_BOARD_SETTING_KEY}
      builtInPhotos={BUILT_IN_MOOD_PHOTOS}
      parse={parseMoodBoardPhotos}
      refresh={refresh}
      copy={COPY}
    />
  );
}
