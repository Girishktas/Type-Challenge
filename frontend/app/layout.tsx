import { Providers } from "./providers";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{
        margin: 0,
        padding: 0,
        background: 'linear-gradient(135deg, #0a0e27 0%, #1a1d3a 50%, #0f1629 100%)',
        minHeight: '100vh',
        color: '#e0e6ed',
        overflowX: 'hidden'
      }}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}


