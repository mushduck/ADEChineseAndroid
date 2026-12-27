export const DEV = import.meta.env.VITE_DEV === "true" || process.env.VUE_APP_DEV === "true";
export const STEAM = import.meta.env.VITE_STEAM === "true" || process.env.VUE_APP_STEAM === "true";
export const MAC = window.navigator.platform === "MacIntel";
