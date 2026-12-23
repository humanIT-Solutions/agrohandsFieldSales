/**
 * Current language for modules that aren't React components (format.js,
 * schemes-text.js). The I18n provider keeps this in step with its state, and
 * screens re-render on a language change because they read the I18n context,
 * so these helpers are always read during an up-to-date render.
 */
let _locale = "en";
let _dict = {};
let _en = {};

export const setI18nRuntime = (locale, dict, en) => { _locale = locale; _dict = dict || {}; _en = en || {}; };
export const curLocale = () => _locale;

export const tr = (key, vars) => {
  let str = _dict[key] ?? _en[key] ?? key;
  if (vars) for (const k in vars) str = String(str).replaceAll(`{{${k}}}`, vars[k]);
  return str;
};
