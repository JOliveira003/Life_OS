import type { ThemePreference } from "@/types/database";

/**
 * O tema é salvo no perfil (banco) e espelhado num cookie legível pelo
 * navegador, para o script em <head> aplicá-lo antes da primeira pintura.
 */
export const THEME_COOKIE = "lifeos-theme";
export const THEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function isTheme(v: unknown): v is ThemePreference {
  return v === "system" || v === "light" || v === "dark";
}

/** Script inline: lê o cookie e marca <html data-theme>. Sem cookie = segue o sistema. */
export const THEME_BOOT_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|; )${THEME_COOKIE}=(light|dark)/);if(m)document.documentElement.dataset.theme=m[1];}catch(e){}})();`;
