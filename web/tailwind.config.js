/** @type {import('tailwindcss').Config} */

// Tokenii sunt canale RGB în globals.css (aceeași schemă ca în Teralis).
const token = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: token("bg"),
        panel: token("panel"),
        raised: token("raised"),
        line: token("line"),
        "line-strong": token("line-strong"),
        fg: token("fg"),
        "fg-muted": token("fg-muted"),
        primary: token("primary"),
        "primary-fg": token("primary-fg"),
        "primary-hover": token("primary-hover"),
        "tint-soft": token("tint-soft"),
        "primary-line": token("primary-line"),
        focus: token("focus"),
        ok: token("ok"),
        warn: token("warn"),
        danger: token("danger"),
        unknown: token("unknown"),
      },
      fontFamily: {
        sans: ["-apple-system", "BlinkMacSystemFont", "SF Pro Text", "Inter", "system-ui", "sans-serif"],
      },
      // Raze pe ierarhie: câmp 14, card 20, foaie 28; butoanele și etichetele sunt capsule (rounded-full).
      borderRadius: { control: "14px", card: "20px", panel: "28px" },
      boxShadow: { float: "var(--shadow-float)" },
      // Zona minimă de atins (INTERFATA.md §7; HIG cere 44).
      spacing: { touch: "48px" },
    },
  },
  plugins: [],
};
