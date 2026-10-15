/** App icon artwork for ImageResponse (Satori): flat flower on a cream tile. */
export function AppIconArt({ size, padded = false, rounded = false }: { size: number; padded?: boolean; rounded?: boolean }) {
  const scale = padded ? 0.62 : 0.78;
  const flower = Math.round(size * scale);
  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(160deg, #fdf3f1 0%, #f6e3ea 100%)",
        borderRadius: rounded ? size * 0.22 : 0,
      }}
    >
      <svg width={flower} height={flower} viewBox="0 0 64 64">
        {[0, 72, 144, 216, 288].map((r) => (
          <ellipse key={r} cx="32" cy="18" rx="9" ry="12" fill="#F7B3C6" stroke="#4a3f5c" strokeWidth="2" transform={`rotate(${r} 32 32)`} />
        ))}
        <circle cx="32" cy="32" r="7.5" fill="#FFE08A" stroke="#4a3f5c" strokeWidth="2" />
      </svg>
    </div>
  );
}
