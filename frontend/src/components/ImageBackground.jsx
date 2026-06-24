import { useState } from 'react'

export default function ImageBackground() {
  const [loaded, setLoaded] = useState(false)

  return (
    <div className="fixed inset-0 pointer-events-none select-none" style={{ zIndex: -10 }}>
      <img
        src="/bg.jpg"
        alt=""
        onLoad={() => setLoaded(true)}
        style={{
          position: 'absolute',
          top: 0, left: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: 'center',
          opacity: loaded ? 0.65 : 0,
          transition: 'opacity 0.8s ease',
        }}
        fetchPriority="high"
        decoding="async"
        draggable="false"
      />
      <div className="absolute inset-0 bg-slate-900/45" />
    </div>
  )
}
