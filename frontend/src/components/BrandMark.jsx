import { useState } from "react";

export function BrandMark({ size = 32, variant = "dark" }) {
  const isLightBg = variant === "light";
  const bg = isLightBg ? "#111315" : "#D2FF4C";
  const fg = isLightBg ? "#D2FF4C" : "#111315";

  return (
    <span
      className="brand-mark"
      style={{ width: size, height: size, backgroundColor: bg, color: fg }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" fill="none">
        <path
          d="M8.5 21.5a10 10 0 0 1 13.8-13.8"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M12.5 21.5a6 6 0 0 1 8.8-8.8"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <circle cx="19.5" cy="19.5" r="3.4" fill="currentColor" />
      </svg>
    </span>
  );
}

const AVATAR_PALETTES = [
  { bg: "#EEF2FF", fg: "#1E40AF" },
  { bg: "#EEFACB", fg: "#1D2F04" },
  { bg: "#FFF0EB", fg: "#9A3412" },
  { bg: "#F3E8FF", fg: "#5B21B6" },
  { bg: "#E0F2FE", fg: "#075985" },
];

function pickPalette(name) {
  let hash = 0;
  for (let i = 0; i < (name || "").length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) % AVATAR_PALETTES.length;
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
}

export function CompanyAvatar({ company, domain, size = 40 }) {
  const [imgFailed, setImgFailed] = useState(false);
  const initial = (company || "?").trim().charAt(0).toUpperCase();
  const palette = pickPalette(company);
  const faviconUrl = domain
    ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`
    : "";

  return (
    <span
      className="company-avatar"
      style={{
        width: size,
        height: size,
        backgroundColor: !faviconUrl || imgFailed ? palette.bg : "#FFFFFF",
        color: palette.fg,
      }}
    >
      {faviconUrl && !imgFailed ? (
        <img
          src={faviconUrl}
          alt=""
          width={Math.round(size * 0.62)}
          height={Math.round(size * 0.62)}
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <span className="company-avatar-fallback" aria-hidden="true">
          {initial}
        </span>
      )}
    </span>
  );
}
