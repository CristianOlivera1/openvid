export type Theme = "light" | "dark" | "system";

export const THEMES: Theme[] = ["light", "dark", "system"];
export const DARK_MQ = "(prefers-color-scheme: dark)";

const THEME_COOKIE = "openvid_theme";
const THEME_PREF_COOKIE = "openvid_theme_pref";
const THEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export const THEME_INLINE_SCRIPT = `
(function () {
  try {
    var get = function (name) {
      var match = document.cookie.match(new RegExp("(?:^|;\\\\s*)" + name + "=([^;]*)"));
      return match ? decodeURIComponent(match[1]) : null;
    };
    var preference = get("${THEME_PREF_COOKIE}") || get("${THEME_COOKIE}") || "system";
    var isDark = preference === "system"
      ? window.matchMedia("${DARK_MQ}").matches
      : preference === "dark";
    document.documentElement.classList.toggle("dark", isDark);
  } catch {}
})();
`;

function readCookie(name: string): string | undefined {
  return document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

export function readStoredTheme(): Theme {
  if (typeof document === "undefined") return "system";
  const stored = readCookie(THEME_PREF_COOKIE) ?? readCookie(THEME_COOKIE);
  return THEMES.find((theme) => theme === stored) ?? "system";
}

export function isDarkTheme(theme: Theme): boolean {
  return theme === "dark" || (theme === "system" && window.matchMedia(DARK_MQ).matches);
}

export function writeThemeCookie(theme: Theme): void {
  const attributes = `path=/; max-age=${THEME_COOKIE_MAX_AGE}; samesite=lax`;
  document.cookie = `${THEME_COOKIE}=${isDarkTheme(theme) ? "dark" : "light"}; ${attributes}`;
  document.cookie = `${THEME_PREF_COOKIE}=${theme}; ${attributes}`;
}
