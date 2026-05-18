"use client";

export function ThemeInjector({
  themeColors,
}: {
  themeColors?: Record<string, string> | null;
}) {
  if (!themeColors?.primary && !themeColors?.accent && !themeColors?.font) return null;

  const fontFamily =
    themeColors.font === "inter"
      ? '"Inter", sans-serif'
      : themeColors.font === "poppins"
        ? '"Poppins", sans-serif'
        : themeColors.font === "playfair"
          ? '"Playfair Display", serif'
          : themeColors.font === "dm-sans"
            ? '"DM Sans", sans-serif'
            : themeColors.font === "jakarta"
              ? '"Plus Jakarta Sans", sans-serif'
              : themeColors.font === "space-grotesk"
                ? '"Space Grotesk", sans-serif'
                : null;

  return (
    <style>{`
      :root {
        ${themeColors.primary ? `--color-primary: ${themeColors.primary};` : ""}
        ${themeColors.accent ? `--color-accent: ${themeColors.accent};` : ""}
        ${fontFamily ? `--font-family-heading: ${fontFamily}; --font-family-base: ${fontFamily};` : ""}
      }
    `}</style>
  );
}
