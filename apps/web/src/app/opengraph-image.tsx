import { ImageResponse } from 'next/og';
export const alt = 'InternPath — Your next chapter';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export default function Image() {
  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        width: '100%',
        height: '100%',
        background: '#ecf3ef',
        padding: 80,
        flexDirection: 'column',
        justifyContent: 'space-between',
        color: '#163d31',
      }}
    >
      <div
        style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 38, fontWeight: 800 }}
      >
        <span style={{ color: '#0f242c' }}>Intern</span>
        <span style={{ color: '#0f5d4e', marginLeft: -14 }}>path</span>
      </div>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          fontSize: 75,
          fontWeight: 700,
          letterSpacing: -3,
        }}
      >
        <span>Your first opportunity.</span>
        <span style={{ color: '#0f5d4e' }}>Your next chapter.</span>
      </div>
      <div style={{ fontSize: 24 }}>Internships · Skills · Possibilities</div>
    </div>,
    size,
  );
}
