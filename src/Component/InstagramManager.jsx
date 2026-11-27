import PhotoListManager from "./PhotoListManager";
import useSettingsStore from "../stores/settingsStore";
import {
  BUILT_IN_INSTAGRAM_PHOTOS,
  INSTAGRAM_SETTING_KEY,
  parseInstagramPhotos,
} from "../Data/instagram";

/*
 * Admin → Instagram. The behaviour lives in PhotoListManager; this file only
 * says which saved list it edits and how it introduces itself.
 */

const COPY = {
  title: "Instagram",
  intro:
    "The photographs under “@DL.ACCESSORIES” on the home page. They appear in the order below.",
  loadingText: "Loading Instagram photos…",
  emptyText: "No photos — the Instagram strip will be hidden on the home page.",
  builtInNotice:
    "The strip is showing the photos the site was built with. Add, remove or reorder them and press Save photos to use your own.",
  storageFolder: "instagram",
};

export default function InstagramManager() {
  const refresh = useSettingsStore((s) => s.fetchInstagram);

  return (
    <PhotoListManager
      settingKey={INSTAGRAM_SETTING_KEY}
      builtInPhotos={BUILT_IN_INSTAGRAM_PHOTOS}
      parse={parseInstagramPhotos}
      refresh={refresh}
      copy={COPY}
    />
  );
}
