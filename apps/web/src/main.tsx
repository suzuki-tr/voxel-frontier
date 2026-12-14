import { createRoot } from 'react-dom/client'
import { REVISION } from 'three'
import { protocolVersion } from '../../../packages/protocol/index.ts'

createRoot(document.getElementById('root')!).render(
  <main style={{display:'grid', placeItems:'center', minHeight:'100dvh', background:'#102f35', color:'#ecffd9', fontFamily:'system-ui'}}>
    <section>
      <small style={{color:'#a4e18d'}}>開発用プレビュー</small>
      <h1>Voxel Frontier</h1>
      <p>Three.js r{REVISION} · Protocol v{protocolVersion}</p>
    </section>
  </main>
)
