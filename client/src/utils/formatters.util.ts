const numbers = new Map<string, Intl.NumberFormat>();
const dates = new Map<string, Intl.DateTimeFormat>();

function cached<T>(cache: Map<string, T>, key: string, create: () => T): T {
  const previous = cache.get(key);
  if (previous) return previous;
  if (cache.size >= 32) cache.delete(cache.keys().next().value!);
  const formatter = create();
  cache.set(key, formatter);
  return formatter;
}

export const numberFormatter = (locale: string, options: Intl.NumberFormatOptions = {}) =>
  cached(numbers, JSON.stringify([locale, options]), () => new Intl.NumberFormat(locale, options));
/** Month names always start with a capital ("25 Dicembre"), also where Intl keeps them lower. */
function capitalMonths(formatter: Intl.DateTimeFormat, locale: string) {
  const format = (date?: Date | number) =>
    formatter
      .formatToParts(date)
      .map(({ type, value }) =>
        type === "month" ? value.charAt(0).toLocaleUpperCase(locale) + value.slice(1) : value,
      )
      .join("");
  return Object.defineProperty(formatter, "format", { value: format });
}
export const dateFormatter = (locale: string, options: Intl.DateTimeFormatOptions = {}) =>
  cached(dates, JSON.stringify([locale, options]), () =>
    capitalMonths(new Intl.DateTimeFormat(locale, options), locale),
  );
