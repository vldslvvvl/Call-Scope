export const isEmptyValue = (value: string | undefined | null): boolean => {
  if (!value) return true;
  const trimmed = value.trim();
  return (
    trimmed === "" ||
    trimmed === "-" ||
    trimmed === "–" || // en-dash (U+2013)
    trimmed === "—" || // em-dash (U+2014)
    trimmed === "−" || // minus sign (U+2212)
    trimmed === "‐" || // hyphen (U+2010)
    trimmed === "‑"    // non-breaking hyphen (U+2011)
  );
};
