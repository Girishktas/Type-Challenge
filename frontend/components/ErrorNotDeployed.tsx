export function ErrorNotDeployed({ chainId }: { chainId?: number }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
      padding: 24
    }}>
      <div style={{ 
        maxWidth: 600,
        width: '100%',
        padding: 32,
        background: 'rgba(26, 32, 53, 0.9)',
        backdropFilter: 'blur(10px)',
        border: '2px solid rgba(252, 129, 129, 0.4)',
        borderRadius: 16,
        boxShadow: '0 8px 32px rgba(252, 129, 129, 0.2)'
      }}>
        <div style={{
          fontSize: 48,
          marginBottom: 16,
          textAlign: 'center'
        }}>
          ⚠️
        </div>
        <h2 style={{
          margin: '0 0 16px 0',
          fontSize: 24,
          fontWeight: 700,
          color: '#fc8181',
          textAlign: 'center'
        }}>
          Contract Not Deployed
        </h2>
        <div style={{
          fontSize: 14,
          color: '#e0e6ed',
          lineHeight: 1.6,
          marginBottom: 16
        }}>
          <p style={{ margin: '0 0 12px 0' }}>
            TypeChallenge is not deployed for <strong>chainId={String(chainId)}</strong>.
          </p>
          <p style={{ margin: '0 0 12px 0' }}>
            Please follow these steps:
          </p>
          <ol style={{
            margin: 0,
            paddingLeft: 24,
            color: '#a0aec0'
          }}>
            <li style={{ marginBottom: 8 }}>
              Deploy the contract in the backend directory
            </li>
            <li style={{ marginBottom: 8 }}>
              Run <code style={{
                background: 'rgba(102, 126, 234, 0.2)',
                padding: '2px 8px',
                borderRadius: 4,
                fontFamily: "'JetBrains Mono', monospace",
                color: '#667eea'
              }}>npm run export</code> to update frontend addresses
            </li>
            <li>
              Refresh this page
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
}


