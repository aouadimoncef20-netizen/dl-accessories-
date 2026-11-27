// The "Inspiration / Mood Board" wall on the home page.
//
// The wall reads its photographs from three places, in this order:
//
//   1. `store_settings` key `mood_board_images` — the list the shop builds in
//      Admin → Mood Board. This is the direct control.
//   2. The active rows of `gallery_images` — the same list the public /gallery
//      page shows. A shop that never opens the Mood Board tab still gets a wall
//      that follows its gallery, so a photo is uploaded once.
//   3. The photographs below — what the site shipped with. Always complete, so
//      an empty database or an outage never leaves the section blank.
import { images } from "./images";
import { parsePhotoList } from "./photoList";

export const MOOD_BOARD_SETTING_KEY = "mood_board_images";

export const BUILT_IN_MOOD_PHOTOS = [
  { url: images.moodBoard[0], alt: "Mood 1" },
  { url: images.moodBoard[1], alt: "Mood 2" },
  { url: images.moodBoard[2], alt: "Mood 3" },
  { url: images.moodBoard[3], alt: "Mood 4" },
  { url: images.moodBoard[4], alt: "Mood 5" },
  {
    url: "https://lh3.googleusercontent.com/aida-public/AB6AXuAcAzyR2yUyGXTxJZggTqVy4ItYcG4xePwu4SorJn9tE7XZpWNXAMMG8kG2TAkkKxGlmO0F8zjBWh-ebN_mb0FdDBAQf8t6BBB5iBSYHjmJCHZnJQ8K14yBmHkagGN6sfHUySI-L-m2RpaH4Kj_BfyJRjLa1cgKmonuUlNLcJiUd84HSHJGSgPcHLAbpaRfOzkq15t_wIyH5fMrBWbCOIJKznt44x6SQi07LDXOEZSzdt2c_cNJANlF",
    alt: "Mood 6",
  },
];

// The tiles are a collage: some are two rows tall, one runs three rows, one is
// double width. The pattern repeats, so a shop with four photographs or with
// twenty still gets a deliberate wall rather than a flat grid.
export const MOOD_LAYOUT = ["md:row-span-2", "", "md:row-span-3", "", "md:col-span-2", ""];

/** Read the saved wall — `null` means the shop has never chosen photographs. */
export function parseMoodBoardPhotos(value) {
  return parsePhotoList(value, (index) => `Mood ${index + 1}`);
}
