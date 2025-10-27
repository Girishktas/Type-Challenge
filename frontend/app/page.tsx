"use client";

import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";
import { useTypeChallenge } from "@/hooks/useTypeChallenge";
import { ErrorNotDeployed } from "@/components/ErrorNotDeployed";
import { TypingChallenge } from "@/components/TypingChallenge";

function AppContent() {
  const { storage } = useInMemoryStorage();
  const {
    provider,
    chainId,
    accounts,
    isConnected,
    connect,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
    initialMockChains,
  } = useMetaMaskEthersSigner();

  const { instance } = useFhevm({
    provider,
    chainId,
    initialMockChains,
    enabled: true,
  });

  const tc = useTypeChallenge({
    instance,
    fhevmDecryptionSignatureStorage: storage,
    eip1193Provider: provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  });

  const jsonSafe = (value: any) =>
    JSON.stringify(
      value,
      (_key, v) => (typeof v === "bigint" ? v.toString() : v),
      2
    );

  if (!isConnected) {
    return (
      <div style={{ 
        display: "flex", 
        flexDirection: "column",
        justifyContent: "center", 
        alignItems: "center",
        minHeight: "100vh",
        padding: 20,
        gap: 24
      }}>
        <div style={{
          fontSize: 48,
          fontWeight: 700,
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          marginBottom: 16
        }}>
          TypeChallenge FHEVM
        </div>
        <div style={{
          fontSize: 18,
          color: '#a0aec0',
          marginBottom: 32,
          textAlign: 'center',
          maxWidth: 600
        }}>
          Test your typing speed with encrypted scores on blockchain
        </div>
        <button 
          onClick={connect} 
          style={{ 
            padding: '16px 48px',
            fontSize: 18,
            fontWeight: 600,
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            border: 'none',
            borderRadius: 12,
            cursor: 'pointer',
            boxShadow: '0 8px 24px rgba(102, 126, 234, 0.4)',
            transition: 'all 0.3s ease',
            fontFamily: "'Inter', sans-serif"
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 12px 32px rgba(102, 126, 234, 0.6)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 8px 24px rgba(102, 126, 234, 0.4)';
          }}
        >
          Connect MetaMask
        </button>
      </div>
    );
  }

  if (chainId !== undefined && tc.isDeployed === false) {
    return <ErrorNotDeployed chainId={chainId} />;
  }

  const buttonStyle = {
    padding: '10px 20px',
    fontSize: 14,
    fontWeight: 600,
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
    boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)',
    transition: 'all 0.3s ease',
    fontFamily: "'Inter', sans-serif",
  };

  const disabledButtonStyle = {
    ...buttonStyle,
    background: '#2d3748',
    cursor: 'not-allowed',
    opacity: 0.5,
    boxShadow: 'none',
  };

  return (
    <div style={{ 
      padding: '24px',
      maxWidth: 1400,
      margin: '0 auto',
    }}>
      {/* Header */}
      <div style={{
        background: 'rgba(26, 32, 53, 0.8)',
        backdropFilter: 'blur(10px)',
        borderRadius: 16,
        padding: '24px 32px',
        marginBottom: 24,
        border: '1px solid rgba(102, 126, 234, 0.2)',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
      }}>
        <h1 style={{ 
          margin: 0,
          fontSize: 36,
          fontWeight: 700,
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
        }}>
          TypeChallenge - FHEVM
        </h1>
        <p style={{ 
          margin: '8px 0 0 0',
          color: '#a0aec0',
          fontSize: 14
        }}>
          Encrypted typing competition on blockchain
        </p>
        <div style={{ marginTop: 16, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button 
            onClick={() => tc.fetchRecords(0, 20)} 
            disabled={!tc.isDeployed || tc.busy}
            style={!tc.isDeployed || tc.busy ? disabledButtonStyle : buttonStyle}
            onMouseEnter={(e) => {
              if (!tc.busy && tc.isDeployed) {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 16px rgba(102, 126, 234, 0.5)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.3)';
            }}
          >
            🔄 Refresh Leaderboard
          </button>
          <button 
            onClick={() => tc.decryptAll()} 
            disabled={!tc.canDecrypt}
            style={!tc.canDecrypt ? disabledButtonStyle : buttonStyle}
            onMouseEnter={(e) => {
              if (tc.canDecrypt) {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 16px rgba(102, 126, 234, 0.5)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.3)';
            }}
          >
            🔓 Decrypt My Stats
          </button>
        </div>
      </div>

      {/* Main Content Grid */}
      <div style={{ 
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr)',
        gap: 24,
      }}>
        {/* Typing Challenge */}
        <div style={{
          background: 'rgba(26, 32, 53, 0.8)',
          backdropFilter: 'blur(10px)',
          borderRadius: 16,
          padding: 32,
          border: '1px solid rgba(102, 126, 234, 0.2)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
        }}>
          <h3 style={{ 
            margin: '0 0 24px 0',
            fontSize: 24,
            fontWeight: 600,
            color: '#e0e6ed'
          }}>
            ⌨️ Typing Challenge
          </h3>
        <TypingChallenge onSubmit={(data) => tc.submitResult(data)} disabled={!tc.canSubmit} busy={tc.busy} />
      </div>

        {/* Leaderboard */}
        <div style={{
          background: 'rgba(26, 32, 53, 0.8)',
          backdropFilter: 'blur(10px)',
          borderRadius: 16,
          padding: 32,
          border: '1px solid rgba(102, 126, 234, 0.2)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
            <h3 style={{ margin: 0, fontSize: 24, fontWeight: 600, color: '#e0e6ed' }}>
              🏆 Leaderboard
            </h3>
            <button 
              onClick={() => tc.fetchRecords(0, 20)} 
              disabled={!tc.isDeployed || tc.busy}
              style={!tc.isDeployed || tc.busy ? {...disabledButtonStyle, padding: '8px 16px', fontSize: 13} : {...buttonStyle, padding: '8px 16px', fontSize: 13}}
              onMouseEnter={(e) => {
                if (!tc.busy && tc.isDeployed) {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              Refresh
            </button>
          </div>
          <div style={{ display: "grid", gap: 12 }}>
            {(tc.records ?? []).length === 0 ? (
              <div style={{ 
                padding: 32, 
                textAlign: 'center',
                color: '#718096',
                fontSize: 14
              }}>
                No records yet. Be the first to submit your score!
        </div>
            ) : (
              (tc.records ?? []).map((r: any, idx: number) => {
            const player = r.player as string;
            const ts = Number(r.timestamp);
            const enc = tc.recordEncryptedScoreByPlayer?.[player?.toLowerCase?.() ?? ""];
            const mine = (accounts?.[0]?.toLowerCase?.() ?? "") === (player?.toLowerCase?.() ?? "");
            const dec = tc.recordDecryptedScoreByRecord?.[
              `${(player?.toLowerCase?.() ?? "")}#${ts}#${Number(r.scoreClear)}#${Number(r.difficulty)}`
            ];
            return (
                  <div 
                    key={idx} 
                    style={{ 
                      padding: 20,
                      background: mine ? 'rgba(102, 126, 234, 0.1)' : 'rgba(45, 55, 72, 0.6)',
                      border: mine ? '1px solid rgba(102, 126, 234, 0.4)' : '1px solid rgba(74, 85, 104, 0.4)',
                      borderRadius: 12,
                      transition: 'all 0.3s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.4)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <div style={{ 
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      marginBottom: 12,
                      flexWrap: 'wrap',
                      gap: 12
                    }}>
                      <div style={{ flex: 1, minWidth: 200 }}>
                        <div style={{ 
                          fontSize: 12,
                          color: '#a0aec0',
                          marginBottom: 4,
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px'
                        }}>
                          {mine ? '👤 You' : '👤 Player'}
                        </div>
                        <div style={{ 
                          fontSize: 13,
                          color: '#e0e6ed',
                          fontFamily: "'JetBrains Mono', monospace",
                          wordBreak: 'break-all'
                        }}>
                          {player}
                        </div>
                      </div>
                      <div style={{ 
                        background: 'rgba(102, 126, 234, 0.2)',
                        padding: '8px 16px',
                        borderRadius: 8,
                        border: '1px solid rgba(102, 126, 234, 0.3)'
                      }}>
                        <div style={{ 
                          fontSize: 11,
                          color: '#a0aec0',
                          marginBottom: 2,
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px'
                        }}>
                          Rank
                        </div>
                        <div style={{ 
                          fontSize: 18,
                          fontWeight: 700,
                          color: '#667eea'
                        }}>
                          #{idx + 1}
                        </div>
                      </div>
                    </div>
                    <div style={{ 
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                      gap: 12,
                      marginBottom: 12
                    }}>
                <div>
                        <div style={{ 
                          fontSize: 11,
                          color: '#a0aec0',
                          marginBottom: 4,
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px'
                        }}>
                          Score
                        </div>
                  {dec ? (
                          <div style={{ 
                            fontSize: 20,
                            fontWeight: 700,
                            color: '#48bb78'
                          }}>
                            {dec}
                          </div>
                        ) : (
                          <div style={{ 
                            fontSize: 12,
                            color: '#718096',
                            fontFamily: "'JetBrains Mono', monospace"
                          }}>
                            🔒 Encrypted: {enc ? enc.slice(0, 20) + '...' : 'N/A'}
                          </div>
                  )}
                </div>
                      <div>
                        <div style={{ 
                          fontSize: 11,
                          color: '#a0aec0',
                          marginBottom: 4,
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px'
                        }}>
                          Submitted At
                        </div>
                        <div style={{ 
                          fontSize: 13,
                          color: '#e0e6ed'
                        }}>
                          {ts ? new Date(ts * 1000).toLocaleString() : '-'}
                        </div>
                      </div>
                    </div>
                    <div style={{ marginTop: 12 }}>
                  {mine ? (
                    dec ? (
                          <div style={{ 
                            fontSize: 13,
                            color: '#48bb78',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8
                          }}>
                            ✅ Decrypted Score: <strong>{dec}</strong>
                          </div>
                        ) : (
                          <button 
                            onClick={() => tc.decryptRecordScoreForRecord(player, ts, Number(r.scoreClear), Number(r.difficulty))} 
                            disabled={!enc || tc.busy}
                            style={!enc || tc.busy ? {...disabledButtonStyle, padding: '8px 16px', fontSize: 13} : {...buttonStyle, padding: '8px 16px', fontSize: 13}}
                            onMouseEnter={(e) => {
                              if (enc && !tc.busy) {
                                e.currentTarget.style.transform = 'translateY(-2px)';
                              }
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.transform = 'translateY(0)';
                            }}
                          >
                            🔓 Decrypt My Score
                      </button>
                    )
                  ) : (
                        <div style={{ 
                          fontSize: 12,
                          color: '#718096',
                          fontStyle: 'italic'
                        }}>
                          🔒 Only owner can decrypt their score
                        </div>
                  )}
                </div>
              </div>
            );
              })
            )}
          </div>
      </div>

        {/* Footer Info */}
        <div style={{
          background: 'rgba(26, 32, 53, 0.6)',
          backdropFilter: 'blur(10px)',
          borderRadius: 12,
          padding: 20,
          border: '1px solid rgba(74, 85, 104, 0.3)',
        }}>
          <div style={{ 
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: 16,
            fontSize: 13
          }}>
            <div>
              <span style={{ color: '#a0aec0', fontWeight: 600 }}>Status:</span>{' '}
              <span style={{ 
                color: tc.message.includes('error') || tc.message.includes('Error') ? '#fc8181' : '#48bb78'
              }}>
                {tc.message || 'Ready'}
              </span>
            </div>
            <div>
              <span style={{ color: '#a0aec0', fontWeight: 600 }}>Contract:</span>{' '}
              <span style={{ 
                color: '#e0e6ed',
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: 12
              }}>
                {tc.contractAddress || 'Not deployed'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Removed the manual input SubmitForm to enforce real typing challenge submission.

export default function Page() {
  return <AppContent />;
}


