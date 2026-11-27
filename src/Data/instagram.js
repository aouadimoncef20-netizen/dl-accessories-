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
export const INSTAGRAM_SETTING_KEY = "instagram_images";

const BUILT_IN_URLS = [
  "https://lh3.googleusercontent.com/aida-public/AB6AXuCOQTU1ESJhF1jmypkLJSVAzG9VMZo02a5J2HhOLyypxfvrbwxtFQVmesyw7TsNuwiB2HMYuAi7PYZ9QWnrCobP66WadqF4vsuoERZ97Z_vaOA2yjDDrMeisl1gAZ80vuhLjJE1JAY3ZhvSfFWo-Fs5edcn82EYhILwUM0bpMZQY-O12v0ruDU0B-q0-Z4ZKHceS1RWJdbKz6ErjNju-n7cwWriax0B3fQGicLtjbnWlvAOBEaxstUf",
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

/**
 * A photo URL is only ever shown in an <img src>. Anything that is not a web
 * address, a path on this site, or an embedded picture is dropped rather than
 * written into the page — `javascript:` and friends have no business in a
 * value that round-trips through the database.
 */
export function isSafeImageUrl(url) {
  return (
    typeof url === "string" &&
    /^(https?:\/\/|\/|data:image\/)/i.test(url.trim())
  );
}

/**
 * Read the saved strip. Returns `null` when the shop has never chosen photos
 * (so the built-in six show), and an array — possibly empty — when it has.
 * Accepts both `{ url, alt }` objects and the bare strings an older row might
 * hold.
 */
export function parseInstagramPhotos(value) {
  if (value === null || value === undefined || value === "") return null;

  let parsed = value;
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (!Array.isArray(parsed)) return null;

  return parsed
    .map((photo, index) => {
      const url = typeof photo === "string" ? photo : String(photo?.url || "");
      const alt =
        typeof photo === "object" && photo?.alt
          ? String(photo.alt)
          : `Instagram photo ${index + 1}`;
      return { url: url.trim(), alt: alt.trim() };
    })
    .filter((photo) => isSafeImageUrl(photo.url));
}
