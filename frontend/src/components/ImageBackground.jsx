export default function ImageBackground() {
  return (
    <div className="fixed inset-0 pointer-events-none select-none" style={{ zIndex: -10 }}>
      <picture>
        {/* Drop bg.avif here if you ever convert — smaller, same quality */}
        <source srcSet="/bg.avif" type="image/avif" />
        <source srcSet="/bg.webp" type="image/webp" />
        <img
          src="/bg.jpg"
          alt=""
          className="w-full h-full object-cover object-center"
          fetchPriority="high"
          decoding="async"
          draggable="false"
          style={{ opacity: 0.55 }}
        />
      </picture>
      {/* Dark overlay so text stays readable */}
      <div className="absolute inset-0 bg-slate-900/50" />
    </div>
  )
}
