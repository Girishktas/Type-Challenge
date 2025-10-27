"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type TypingChallengeSubmit = {
  wpm: number;
  accuracy: number; // 0..100
  score: number;
  difficulty: number; // 0,1,2
  scoreClear: number; // same as score for leaderboard
  title: string;
};

export function TypingChallenge({
  onSubmit,
  disabled,
  busy,
}: {
  onSubmit: (data: TypingChallengeSubmit) => void;
  disabled?: boolean;
  busy?: boolean;
}) {
  const [difficulty, setDifficulty] = useState<number>(1);
  const durationsMs = useMemo(() => ({ 0: 30_000, 1: 60_000, 2: 90_000 }), []);
  const [targetText, setTargetText] = useState<string>("");
  const [typed, setTyped] = useState<string>("");
  const [startedAt, setStartedAt] = useState<number | undefined>(undefined);
  const [deadline, setDeadline] = useState<number | undefined>(undefined);
  const [now, setNow] = useState<number>(Date.now());
  const [finished, setFinished] = useState<boolean>(false);

  const intervalRef = useRef<any>(undefined);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const TEXT_BANK: string[] = useMemo(
    () => [
      "blockchain privacy homomorphic encryption enables confidential dapps",
      "typing speed and accuracy together form a composite score",
      "build once deploy to sepolia verify on etherscan for fun",
      "zama fhevm lets smart contracts work with encrypted data",
      "react hooks manage state effects and memoization cleanly",
      "gas costs depend on calldata complexity and opcode usage",
      "meta mask connects accounts signs transactions in browser",
      "leaderboard shows public scores without revealing private stats",
      "secure coding practices reduce risks and improve maintainability",
      "next js app router simplifies routing data fetching and ssr",
    ],
    []
  );

  const pickText = useCallback((diff: number) => {
    // Longer texts for higher difficulty
    const candidates = TEXT_BANK
      .map((t) => (diff === 0 ? t.slice(0, Math.max(40, Math.floor(t.length * 0.6))) : diff === 1 ? t : t + " " + t))
      .sort(() => Math.random() - 0.5);
    return candidates[0];
  }, [TEXT_BANK]);

  const remainingMs = useMemo(() => {
    if (!deadline) return 0;
    return Math.max(0, deadline - now);
  }, [deadline, now]);

  const elapsedMs = useMemo(() => {
    if (!startedAt) return 0;
    return Math.max(0, (finished ? (deadline ?? now) : now) - startedAt);
  }, [startedAt, now, finished, deadline]);

  const { correctChars, totalChars, wpm, accuracy, score } = useMemo(() => {
    const total = typed.length;
    let correct = 0;
    for (let i = 0; i < typed.length && i < targetText.length; i++) {
      if (typed[i] === targetText[i]) correct++;
    }
    const minutes = Math.max(0.01, elapsedMs / 60000);
    const computedWpm = Math.round((correct / 5) / minutes);
    const computedAccuracy = total === 0 ? 0 : Math.round((correct / total) * 100);
    const computedScore = Math.round((computedWpm * computedAccuracy) / 100);
    return {
      correctChars: correct,
      totalChars: total,
      wpm: computedWpm,
      accuracy: computedAccuracy,
      score: computedScore,
    };
  }, [typed, targetText, elapsedMs]);

  const isRunning = useMemo(() => Boolean(startedAt) && !finished && remainingMs > 0, [startedAt, finished, remainingMs]);

  const startChallenge = useCallback(() => {
    const text = pickText(difficulty);
    setTargetText(text);
    setTyped("");
    const start = Date.now();
    setStartedAt(start);
    setDeadline(start + durationsMs[difficulty as 0 | 1 | 2]);
    setFinished(false);
    // focus input next tick
    setTimeout(() => inputRef.current?.focus(), 0);
  }, [difficulty, durationsMs, pickText]);

  const stopChallenge = useCallback(() => {
    setFinished(true);
    setDeadline((d) => d ?? Date.now());
  }, []);

  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(intervalRef.current);
  }, []);

  useEffect(() => {
    if (!finished && remainingMs === 0 && startedAt) {
      setFinished(true);
    }
  }, [remainingMs, finished, startedAt]);

  const handleChange = useCallback((e: any) => {
    if (!isRunning) return;
    const value: string = e.target.value;
    setTyped(value);
    // auto finish if fully matched
    if (value.length >= targetText.length) {
      stopChallenge();
    }
  }, [isRunning, targetText, stopChallenge]);

  const canSubmit = useMemo(() => finished && score >= 0, [finished, score]);

  const handleSubmitOnChain = useCallback(() => {
    if (!canSubmit || disabled || busy) return;
    onSubmit({
      wpm,
      accuracy,
      score,
      difficulty,
      scoreClear: score,
      title: "TypeChallenge Score",
    });
  }, [canSubmit, disabled, busy, onSubmit, wpm, accuracy, score, difficulty]);

  const renderTarget = useMemo(() => {
    const spans: any[] = [];
    for (let i = 0; i < targetText.length; i++) {
      const ch = targetText[i];
      let bg = "transparent";
      let color = "#a0aec0";
      if (typed.length > i) {
        if (typed[i] === ch) {
          bg = "rgba(72, 187, 120, 0.2)";
          color = "#48bb78";
        } else {
          bg = "rgba(252, 129, 129, 0.2)";
          color = "#fc8181";
        }
      } else if (i === typed.length) {
        color = "#e0e6ed";
      }
      spans.push(
        <span key={i} style={{ 
          background: bg,
          color: color,
          padding: '2px 1px',
          borderRadius: 2,
          transition: 'all 0.1s ease'
        }}>{ch}</span>
      );
    }
    return <div style={{ fontFamily: "'JetBrains Mono', monospace", lineHeight: 1.8, fontSize: 16 }}>{spans}</div>;
  }, [targetText, typed]);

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

  const secondaryButtonStyle = {
    ...buttonStyle,
    background: 'rgba(74, 85, 104, 0.6)',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)',
  };

  return (
    <div style={{ display: "grid", gap: 20, maxWidth: '100%' }}>
      {/* Controls */}
      <div style={{ 
        display: "flex", 
        gap: 12, 
        alignItems: "center",
        flexWrap: 'wrap',
        padding: 16,
        background: 'rgba(45, 55, 72, 0.4)',
        borderRadius: 12,
        border: '1px solid rgba(74, 85, 104, 0.3)'
      }}>
        <label style={{ 
          color: '#e0e6ed',
          fontWeight: 600,
          fontSize: 14
        }}>
          Difficulty:
        </label>
        <select 
          value={difficulty} 
          onChange={(e) => setDifficulty(Number(e.target.value))} 
          disabled={isRunning}
          style={{
            padding: '8px 12px',
            fontSize: 14,
            background: 'rgba(45, 55, 72, 0.8)',
            color: '#e0e6ed',
            border: '1px solid rgba(102, 126, 234, 0.3)',
            borderRadius: 8,
            cursor: isRunning ? 'not-allowed' : 'pointer',
            fontFamily: "'Inter', sans-serif",
            outline: 'none'
          }}
        >
          <option value={0}>Easy (30s)</option>
          <option value={1}>Normal (60s)</option>
          <option value={2}>Hard (90s)</option>
        </select>
        <button 
          onClick={startChallenge} 
          disabled={isRunning || busy}
          style={isRunning || busy ? disabledButtonStyle : buttonStyle}
          onMouseEnter={(e) => {
            if (!isRunning && !busy) {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 6px 16px rgba(102, 126, 234, 0.5)';
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.3)';
          }}
        >
          ▶️ Start Challenge
        </button>
        <button 
          onClick={stopChallenge} 
          disabled={!isRunning}
          style={!isRunning ? disabledButtonStyle : secondaryButtonStyle}
          onMouseEnter={(e) => {
            if (isRunning) {
              e.currentTarget.style.transform = 'translateY(-2px)';
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
          }}
        >
          ⏸️ Stop
        </button>
        <button 
          onClick={startChallenge} 
          disabled={isRunning}
          style={isRunning ? disabledButtonStyle : secondaryButtonStyle}
          onMouseEnter={(e) => {
            if (!isRunning) {
              e.currentTarget.style.transform = 'translateY(-2px)';
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
          }}
        >
          🔄 Restart
        </button>
      </div>

      {/* Stats */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: 12
      }}>
        <div style={{
          padding: 16,
          background: 'rgba(102, 126, 234, 0.1)',
          border: '1px solid rgba(102, 126, 234, 0.3)',
          borderRadius: 12
        }}>
          <div style={{ 
            fontSize: 12, 
            color: '#a0aec0',
            marginBottom: 4,
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            fontWeight: 600
          }}>
            ⏱️ Time Left
          </div>
          <div style={{ 
            fontSize: 28, 
            fontWeight: 700,
            color: remainingMs < 10000 ? '#fc8181' : '#667eea'
          }}>
            {Math.ceil(remainingMs / 1000)}s
          </div>
        </div>

        <div style={{
          padding: 16,
          background: 'rgba(72, 187, 120, 0.1)',
          border: '1px solid rgba(72, 187, 120, 0.3)',
          borderRadius: 12
        }}>
          <div style={{ 
            fontSize: 12, 
            color: '#a0aec0',
            marginBottom: 4,
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            fontWeight: 600
          }}>
            ✅ Progress
          </div>
          <div style={{ 
            fontSize: 20, 
            fontWeight: 600,
            color: '#48bb78'
          }}>
            {correctChars} / {totalChars} chars
          </div>
        </div>

        <div style={{
          padding: 16,
          background: 'rgba(237, 137, 54, 0.1)',
          border: '1px solid rgba(237, 137, 54, 0.3)',
          borderRadius: 12
        }}>
          <div style={{ 
            fontSize: 12, 
            color: '#a0aec0',
            marginBottom: 4,
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            fontWeight: 600
          }}>
            ⚡ WPM
          </div>
          <div style={{ 
            fontSize: 28, 
            fontWeight: 700,
            color: '#ed8936'
          }}>
            {wpm}
          </div>
        </div>

        <div style={{
          padding: 16,
          background: 'rgba(159, 122, 234, 0.1)',
          border: '1px solid rgba(159, 122, 234, 0.3)',
          borderRadius: 12
        }}>
          <div style={{ 
            fontSize: 12, 
            color: '#a0aec0',
            marginBottom: 4,
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            fontWeight: 600
          }}>
            🎯 Accuracy
          </div>
          <div style={{ 
            fontSize: 28, 
            fontWeight: 700,
            color: '#9f7aea'
          }}>
            {accuracy}%
          </div>
        </div>

        <div style={{
          padding: 16,
          background: 'rgba(236, 201, 75, 0.1)',
          border: '1px solid rgba(236, 201, 75, 0.3)',
          borderRadius: 12
        }}>
          <div style={{ 
            fontSize: 12, 
            color: '#a0aec0',
            marginBottom: 4,
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            fontWeight: 600
          }}>
            🏅 Score
          </div>
          <div style={{ 
            fontSize: 28, 
            fontWeight: 700,
            color: '#ecc94b'
          }}>
            {score}
          </div>
        </div>
      </div>

      {/* Text Display */}
      {targetText && (
        <div style={{ 
          padding: 24,
          background: 'rgba(13, 18, 35, 0.8)',
          border: '2px solid rgba(102, 126, 234, 0.3)',
          borderRadius: 12,
          boxShadow: 'inset 0 2px 8px rgba(0, 0, 0, 0.3)'
        }}>
          {renderTarget}
        </div>
      )}

      {/* Input */}
      <input
        ref={inputRef}
        type="text"
        placeholder={startedAt ? "Start typing here..." : "Click Start Challenge first"}
        value={typed}
        onChange={handleChange}
        disabled={!startedAt || finished}
        style={{ 
          padding: 16,
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: 16,
          background: 'rgba(45, 55, 72, 0.8)',
          color: '#e0e6ed',
          border: '2px solid rgba(102, 126, 234, 0.3)',
          borderRadius: 12,
          outline: 'none',
          transition: 'all 0.3s ease'
        }}
        onFocus={(e) => {
          e.currentTarget.style.borderColor = 'rgba(102, 126, 234, 0.6)';
          e.currentTarget.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
        }}
        onBlur={(e) => {
          e.currentTarget.style.borderColor = 'rgba(102, 126, 234, 0.3)';
          e.currentTarget.style.boxShadow = 'none';
        }}
      />

      {/* Submit Button */}
      <div>
        <button 
          onClick={handleSubmitOnChain} 
          disabled={!canSubmit || disabled || busy}
          style={!canSubmit || disabled || busy ? {...disabledButtonStyle, padding: '14px 32px', fontSize: 16} : {...buttonStyle, padding: '14px 32px', fontSize: 16}}
          onMouseEnter={(e) => {
            if (canSubmit && !disabled && !busy) {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 8px 20px rgba(102, 126, 234, 0.6)';
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.3)';
          }}
        >
          🚀 Submit To Chain
        </button>
      </div>
    </div>
  );
}
