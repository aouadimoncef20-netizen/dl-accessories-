// The photographs the home page's Instagram strip has always shown.
//
// They used to be six URLs compiled into Home.jsx, which meant the shop could
// only change them by asking for a rebuild. The strip is now edited from
// Admin → Instagram and saved in `store_settings`, and this list is what it
// falls back to: on the first paint, on a project that has not run
// SUPABASE_UPGRADE.sql yet, and if the shop removes every photo it chose.
//
// Keeping it here (rather than inside Home.jsx) also lets the admin screen
// show the owner exactly what is live before they change anything.
import { isSafeImageUrl, parsePhotoList } from "./photoList";

export const INSTAGRAM_SETTING_KEY = "instagram_images";

const BUILT_IN_URLS = [
  // This slot used to point at a Google-hosted photo that has since been
  // deleted — it answered 400, so the strip showed a broken image on the
  // live site. A photograph that ships with the site can't expire.
  "/images/ring%20of%20heart.jfif",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuDaZIlJMXOmGrMgmLG_kwc2Ouj8H5kaOK2HKCFLmrmpRWOFzozUhUMyZPzoFGizvh9AB7BjVkR9peVjaHtj3uxcO2cspVmXSLoDJuK9kLRDrkznKRCt2rPXnM4hDBrcTGnxU-GtEMLwfO-lqbqd5HcbzpGq1fmbgBjrYi1M9pn5nKHC23XmR44-iTcM-eTZMxep10mBlekrgsNToKJsw2uh7xnN8Ud5WzBd8d1F0WrpamS9ukB6ZaAm",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuBO63obDnF7ABtksR8TEjzkMg4WuaFSxm74gc2reNG3HVXfn_O2Aari920MQT67cAaihswPKRL_cFR7mPWBq932EYpfdZ00uvpcNGXJfjNA4x5v6Boqv_G3wt_f7O3NrwJL8ZsfAAyR04OKuFc4WautIMbG5hy8fQYW9SKX0OpTk_-3T4ScfVmaiXuMuw9GiU6bEtM6vjOvUihLPnRGDa5uvg0ZluA4FpfVZ-YaA-BUImFYFayh-uJp",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuCgUxzrMmDAayPLb2292dgn0W1TBYzTxham5VF5kJEhMgSAivcwcq_04oSJCH6tr1SNDLcY_KDz16OLHHcK36oxHpRUEdBpwFOeSXMbOd0gn25NXl_ahCtilbPWowA8DDFiCaxyFccL6tIGtJ1Y6ZQzrpR89gmsGj_wDn4ScQpuW9cNGujj07Qg0Miwt1lLYvJqAgw9BCPtESwfNeT7J6cBVA27BTjDC4q0uA5sXLNLgnkVz42wRlMc",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuBQdV7K5F4yFOsNPXlOTALu_vUk-4nml9rsfLuanneL8Kc9nSg0KPjhUQgWKg3VJSTdGuZPTsPDg3cHqmRVKYROWCM4M3sczygYYV5eN14zV5-Oj5sk0rgTizJtjsipE9V9K4bIq9KEHOkVm8AiSHVYdOy4lVw4wqBxszRCf0u7SSRAlJm9hvHtSJ4kls3nzXBl8xvpz6wL53IPc8LMcsNT8r0Fgh7_kH0p6cCTWHL8FNbdern90iEf",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuC9Cp-y6zWcR_fv_MkxmacL76-0lCv5o8TZwF9uD5E9_xuEIzqKWVUVdtaXeDMszd5k3MThfymnoByIlytpea5vSKHPcfvroo14kf6HKKEVTfHLHq0fzAiiMCaaAa0Wg_jPxUg8NSgvbAOkGQvuzBgnHJM5_L0QgfpSmBGvDh93jsQjKHwjky9sB3SsSkyYp8RW_cllu5v409xRn69Un7uV71zrYUJnCueomsQRTDTPbi3VYkJIDfL6",
];

export const BUILT_IN_INSTAGRAM_PHOTOS = BUILT_IN_URLS.map((url, index) => ({
  url,
  alt: `Instagram photo ${index + 1}`,
}));

// The URL rule lives in ./photoList so the Mood Board checks it the same way.
export { isSafeImageUrl };

/** Read the saved strip — `null` means the shop has never chosen photos. */
export function parseInstagramPhotos(value) {
  return parsePhotoList(value, (index) => `Instagram photo ${index + 1}`);
}
