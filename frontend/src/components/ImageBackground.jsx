export default function ImageBackground() {
  return (
    <div className="fixed inset-0 pointer-events-none select-none" style={{ zIndex: -10 }}>
      <img
        src="/bg.jpg"
        alt=""
        style={{
          position: 'absolute',
          top: 0, left: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: 'center',
          opacity: 0.65,
        }}
        fetchPriority="high"
        decoding="async"
        draggable="false"
      />
      <div className="absolute inset-0 bg-slate-900/45" />
    </div>
  )
}
