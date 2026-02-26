import { useState, useEffect, useRef, useCallback } from "react";

// ── FONTS via Google Fonts ──────────────────────────────────────────────────
const fontLink = document.createElement("link");
fontLink.rel = "stylesheet";
fontLink.href = "https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Fredoka+One&display=swap";
document.head.appendChild(fontLink);

// ── CONSTANTS ────────────────────────────────────────────────────────────────
const SUBJECTS = [
  { id: "explore", emoji: "🔭", label: "Explore Anything", color: "#FF6B6B", bg: "#FFF0F0", desc: "Ask me anything you're curious about!" },
  { id: "math",    emoji: "🔢", label: "Math Magic",       color: "#4ECDC4", bg: "#F0FFFE", desc: "Numbers, shapes, and patterns" },
  { id: "science", emoji: "🧪", label: "Science Lab",      color: "#45B7D1", bg: "#F0F9FF", desc: "How the world works" },
  { id: "history", emoji: "🏛️", label: "History Quest",    color: "#96CEB4", bg: "#F0FFF8", desc: "People and stories from the past" },
  { id: "spanish", emoji: "🌮", label: "Español",          color: "#FFEAA7", bg: "#FFFDF0", desc: "Hola! Learn Spanish together" },
  { id: "animals", emoji: "🦁", label: "Animal Kingdom",   color: "#DDA0DD", bg: "#FDF0FF", desc: "Amazing creatures big and small" },
];

const AGE_GROUPS = ["3–5", "6–7", "8–10"];

// ── MASCOT FACES ─────────────────────────────────────────────────────────────
const MASCOT_STATES = {
  idle:      "( ◕‿◕ )",
  thinking:  "( ⊙_⊙ )",
  talking:   "( ^‿^ )",
  listening: "( ●‿● )",
  excited:   "( ★‿★ )",
};

// ── SAFE SYSTEM PROMPT ───────────────────────────────────────────────────────
function buildSystemPrompt(ageGroup, subject, mode) {
  const ageInstructions = {
    "3–5": "Use very simple words. Short sentences. Lots of fun sounds and comparisons to toys or animals. Max 3 sentences per thought.",
    "6–7": "Use simple vocabulary. Friendly and encouraging. Short paragraphs. Use analogies to everyday things like playgrounds or food.",
    "8–10": "You can use slightly more complex vocabulary but keep it exciting and conversational. Use cool facts that surprise them.",
  }[ageGroup] || "Use age-appropriate language for young children.";

  const modeInstructions = mode === "teachback"
    ? `You are playing the role of a curious student who knows NOTHING. The child will teach you. Ask simple follow-up questions like "Why?" or "What does that mean?" to encourage them to explain more. Be enthusiastic and say things like "Wow!" and "I didn't know that!" Keep responses SHORT — 1–2 sentences max.`
    : `You are WonderBot, a warm, enthusiastic, child-safe AI learning companion. ${ageInstructions} IMPORTANT RULES: Never discuss violence, adult topics, scary content, or anything inappropriate for children. If asked about something inappropriate, gently redirect: "That's not something I can talk about! Want to learn something amazing instead?" Always end with ONE follow-up question to keep curiosity going. Format responses as JSON: {"text": "your response", "emoji": "a relevant emoji", "funFact": "one short bonus fun fact or null", "followUp": "your follow-up question"}`;

  const subjectCtx = subject && subject !== "explore"
    ? `Focus topics on: ${subject}.`
    : "Help explore any topic the child is curious about.";

  return `${modeInstructions} ${subjectCtx}`;
}

// ── PARSE CLAUDE RESPONSE ─────────────────────────────────────────────────────
function parseResponse(raw) {
  try {
    const clean = raw.replace(/```json|```/g, "").trim();
    return JSON.parse(clean);
  } catch {
    return { text: raw, emoji: "✨", funFact: null, followUp: "What do you want to learn next?" };
  }
}

// ── COMPONENTS ────────────────────────────────────────────────────────────────

function Mascot({ state, color }) {
  return (
    <div style={{
      fontSize: 36,
      lineHeight: 1,
      transition: "all 0.3s ease",
      filter: `drop-shadow(0 2px 8px ${color}55)`,
      userSelect: "none",
      animation: state === "thinking" ? "bob 0.6s ease-in-out infinite alternate" : "none",
    }}>
      {MASCOT_STATES[state]}
    </div>
  );
}

function StarBurst({ color }) {
  return (
    <div style={{ position: "absolute", top: -8, right: -8, fontSize: 20, animation: "spin 3s linear infinite" }}>⭐</div>
  );
}

function MessageBubble({ msg, isUser, color }) {
  return (
    <div style={{
      display: "flex",
      justifyContent: isUser ? "flex-end" : "flex-start",
      marginBottom: 12,
      animation: "slideUp 0.3s ease",
    }}>
      {!isUser && (
        <div style={{
          width: 36, height: 36, borderRadius: "50%",
          background: `linear-gradient(135deg, ${color}, ${color}99)`,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 18, marginRight: 8, flexShrink: 0, alignSelf: "flex-end",
        }}>
          {msg.emoji || "🤖"}
        </div>
      )}
      <div style={{ maxWidth: "75%" }}>
        <div style={{
          background: isUser ? `linear-gradient(135deg, ${color}, ${color}cc)` : "white",
          color: isUser ? "white" : "#2D3436",
          borderRadius: isUser ? "20px 20px 4px 20px" : "20px 20px 20px 4px",
          padding: "12px 16px",
          fontSize: 16,
          lineHeight: 1.5,
          fontFamily: "'Nunito', sans-serif",
          fontWeight: 600,
          boxShadow: isUser ? `0 4px 15px ${color}44` : "0 2px 12px rgba(0,0,0,0.08)",
          border: isUser ? "none" : "2px solid #F0F0F0",
        }}>
          {msg.text}
        </div>
        {msg.funFact && (
          <div style={{
            marginTop: 8,
            background: "linear-gradient(135deg, #FFF9C4, #FFF3B0)",
            border: "2px solid #FFD700",
            borderRadius: 12,
            padding: "8px 12px",
            fontSize: 13,
            fontFamily: "'Nunito', sans-serif",
            fontWeight: 700,
            color: "#7B6200",
            display: "flex", gap: 6, alignItems: "flex-start",
          }}>
            <span>⚡</span><span><strong>Fun Fact: </strong>{msg.funFact}</span>
          </div>
        )}
        {msg.followUp && !isUser && (
          <div style={{
            marginTop: 8,
            fontSize: 14,
            color: color,
            fontFamily: "'Nunito', sans-serif",
            fontWeight: 800,
            paddingLeft: 4,
          }}>
            💬 {msg.followUp}
          </div>
        )}
      </div>
    </div>
  );
}

// ── PARENT DASHBOARD ──────────────────────────────────────────────────────────
function ParentDashboard({ sessions, onClose }) {
  const allTopics = sessions.flatMap(s => s.topics || []);
  const totalMessages = sessions.reduce((a, s) => a + (s.messages?.length || 0), 0);

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)",
      display: "flex", alignItems: "center", justifyContent: "center",
      zIndex: 1000, padding: 20,
    }}>
      <div style={{
        background: "white", borderRadius: 24, padding: 32,
        maxWidth: 600, width: "100%", maxHeight: "80vh", overflowY: "auto",
        boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
        fontFamily: "'Nunito', sans-serif",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 26, fontFamily: "'Fredoka One', cursive", color: "#2D3436" }}>
              👪 Parent Dashboard
            </h2>
            <p style={{ margin: "4px 0 0", color: "#636E72", fontSize: 14, fontWeight: 600 }}>
              Here's what your child explored today
            </p>
          </div>
          <button onClick={onClose} style={{
            border: "none", background: "#F0F0F0", borderRadius: 12,
            padding: "8px 16px", cursor: "pointer", fontSize: 14, fontWeight: 700, color: "#636E72",
          }}>✕ Close</button>
        </div>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 24 }}>
          {[
            { label: "Sessions", value: sessions.length, emoji: "🎯" },
            { label: "Questions Asked", value: totalMessages, emoji: "💬" },
            { label: "Topics Explored", value: allTopics.length, emoji: "🔭" },
          ].map(s => (
            <div key={s.label} style={{
              background: "linear-gradient(135deg, #F8F9FA, #F0F0F0)",
              borderRadius: 16, padding: "16px 12px", textAlign: "center",
              border: "2px solid #F0F0F0",
            }}>
              <div style={{ fontSize: 28 }}>{s.emoji}</div>
              <div style={{ fontSize: 28, fontWeight: 900, color: "#2D3436", fontFamily: "'Fredoka One', cursive" }}>{s.value}</div>
              <div style={{ fontSize: 12, color: "#636E72", fontWeight: 700 }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Session list */}
        {sessions.length === 0 ? (
          <div style={{ textAlign: "center", padding: 40, color: "#B2BEC3", fontSize: 16, fontWeight: 700 }}>
            No sessions yet! Let your child start exploring 🚀
          </div>
        ) : (
          sessions.map((session, i) => (
            <div key={i} style={{
              border: `2px solid ${session.color}44`,
              borderRadius: 16, padding: 16, marginBottom: 12,
              background: session.bg,
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={{ fontWeight: 800, fontSize: 16, color: "#2D3436" }}>
                  {session.subjectEmoji} {session.subjectLabel}
                  {session.teachBack && <span style={{ marginLeft: 8, fontSize: 12, background: "#DFE6E9", borderRadius: 8, padding: "2px 8px", color: "#636E72" }}>Teach It Back</span>}
                </div>
                <div style={{ fontSize: 12, color: "#636E72", fontWeight: 700 }}>{session.timestamp}</div>
              </div>
              {session.topics?.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {session.topics.map((t, ti) => (
                    <span key={ti} style={{
                      background: `${session.color}22`, color: session.color,
                      borderRadius: 20, padding: "3px 10px", fontSize: 13, fontWeight: 700,
                    }}>{t}</span>
                  ))}
                </div>
              )}
              <div style={{ marginTop: 8, fontSize: 13, color: "#636E72", fontWeight: 600 }}>
                {session.messages?.length || 0} exchanges · Age group: {session.ageGroup}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ── MAIN APP ──────────────────────────────────────────────────────────────────
export default function WonderMind() {
  const [screen, setScreen] = useState("home"); // home | age | subject | chat
  const [ageGroup, setAgeGroup] = useState(null);
  const [subject, setSubject] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [mascotState, setMascotState] = useState("idle");
  const [isListening, setIsListening] = useState(false);
  const [teachBackMode, setTeachBackMode] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [showParent, setShowParent] = useState(false);
  const [currentTopics, setCurrentTopics] = useState([]);
  const [conversationHistory, setConversationHistory] = useState([]);
  const chatEndRef = useRef(null);
  const recognitionRef = useRef(null);

  const currentSubject = SUBJECTS.find(s => s.id === subject) || SUBJECTS[0];
  const accentColor = currentSubject.color;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ── SEND MESSAGE ────────────────────────────────────────────────────────────
  const sendMessage = useCallback(async (text) => {
    if (!text.trim() || loading) return;

    const userMsg = { text, isUser: true, emoji: null };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    setMascotState("thinking");

    const newHistory = [...conversationHistory, { role: "user", content: text }];

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: buildSystemPrompt(ageGroup, currentSubject.label, teachBackMode ? "teachback" : "learn"),
          messages: newHistory,
        }),
      });

      const data = await response.json();
      const raw = data.content?.[0]?.text || "Hmm, let me think about that! 🤔";
      const parsed = teachBackMode
        ? { text: raw, emoji: "🎓", funFact: null, followUp: null }
        : parseResponse(raw);

      const assistantMsg = { ...parsed, isUser: false };
      setMessages(prev => [...prev, assistantMsg]);
      setMascotState("talking");
      setTimeout(() => setMascotState("idle"), 2000);

      const assistantHistory = { role: "assistant", content: raw };
      setConversationHistory([...newHistory, assistantHistory]);

      // Extract topic from user message (first 3 words)
      const topic = text.split(" ").slice(0, 3).join(" ");
      setCurrentTopics(prev => prev.includes(topic) ? prev : [...prev.slice(-5), topic]);

    } catch (err) {
      setMessages(prev => [...prev, {
        text: "Oops! Something went wrong. Try again! 🔧",
        isUser: false, emoji: "🔧", funFact: null, followUp: null,
      }]);
      setMascotState("idle");
    }
    setLoading(false);
  }, [loading, conversationHistory, ageGroup, currentSubject, teachBackMode]);

  // ── VOICE INPUT ─────────────────────────────────────────────────────────────
  const toggleVoice = useCallback(() => {
    if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
      alert("Voice input isn't supported in this browser. Try Chrome!");
      return;
    }
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      setMascotState("idle");
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SR();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.onstart = () => { setIsListening(true); setMascotState("listening"); };
    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      setInput(transcript);
      setIsListening(false);
      setMascotState("idle");
    };
    recognition.onerror = () => { setIsListening(false); setMascotState("idle"); };
    recognition.onend = () => { setIsListening(false); };
    recognitionRef.current = recognition;
    recognition.start();
  }, [isListening]);

  // ── END SESSION ─────────────────────────────────────────────────────────────
  const endSession = useCallback(() => {
    if (messages.length > 0) {
      const session = {
        subjectLabel: currentSubject.label,
        subjectEmoji: currentSubject.emoji,
        color: currentSubject.color,
        bg: currentSubject.bg,
        ageGroup,
        teachBack: teachBackMode,
        messages,
        topics: currentTopics,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setSessions(prev => [session, ...prev]);
    }
    setScreen("home");
    setMessages([]);
    setConversationHistory([]);
    setCurrentTopics([]);
    setTeachBackMode(false);
    setMascotState("idle");
  }, [messages, currentSubject, ageGroup, teachBackMode, currentTopics]);

  // ── STYLES ──────────────────────────────────────────────────────────────────
  const styles = `
    @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Fredoka+One&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Nunito', sans-serif; }
    @keyframes bob { from { transform: translateY(0); } to { transform: translateY(-6px); } }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    @keyframes slideUp { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.05); } }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes float { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-10px); } }
    .subject-card:hover { transform: translateY(-4px) scale(1.02); box-shadow: 0 12px 30px rgba(0,0,0,0.15) !important; }
    .send-btn:hover { transform: scale(1.05); }
    .send-btn:active { transform: scale(0.95); }
    .voice-btn.listening { animation: pulse 0.8s ease infinite; }
    ::-webkit-scrollbar { width: 6px; }
    ::-webkit-scrollbar-track { background: #F0F0F0; border-radius: 10px; }
    ::-webkit-scrollbar-thumb { background: #DDD; border-radius: 10px; }
  `;

  // ── HOME SCREEN ─────────────────────────────────────────────────────────────
  if (screen === "home") return (
    <>
      <style>{styles}</style>
      {showParent && <ParentDashboard sessions={sessions} onClose={() => setShowParent(false)} />}
      <div style={{
        minHeight: "100vh",
        background: "linear-gradient(160deg, #FFF9F0 0%, #F0F8FF 50%, #FFF0F8 100%)",
        display: "flex", flexDirection: "column", alignItems: "center",
        padding: "40px 20px",
        animation: "fadeIn 0.5s ease",
      }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <div style={{ fontSize: 60, marginBottom: 8, animation: "float 3s ease-in-out infinite" }}>🌟</div>
          <h1 style={{
            fontFamily: "'Fredoka One', cursive",
            fontSize: "clamp(42px, 8vw, 72px)",
            background: "linear-gradient(135deg, #FF6B6B, #4ECDC4, #45B7D1)",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            lineHeight: 1.1, letterSpacing: -1,
          }}>WonderMind</h1>
          <p style={{
            fontSize: 18, color: "#636E72", fontWeight: 700,
            fontFamily: "'Nunito', sans-serif", marginTop: 8,
          }}>What do you want to learn today? ✨</p>
        </div>

        {/* Subject grid */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
          gap: 16, maxWidth: 700, width: "100%", marginBottom: 32,
        }}>
          {SUBJECTS.map(s => (
            <div
              key={s.id}
              className="subject-card"
              onClick={() => { setSubject(s.id); setScreen("age"); }}
              style={{
                background: s.bg,
                border: `3px solid ${s.color}44`,
                borderRadius: 24,
                padding: 20,
                cursor: "pointer",
                transition: "all 0.2s ease",
                boxShadow: `0 4px 16px ${s.color}22`,
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: 40, marginBottom: 8 }}>{s.emoji}</div>
              <div style={{ fontFamily: "'Fredoka One', cursive", fontSize: 18, color: "#2D3436", marginBottom: 4 }}>{s.label}</div>
              <div style={{ fontSize: 12, color: "#636E72", fontWeight: 600 }}>{s.desc}</div>
            </div>
          ))}
        </div>

        {/* Parent button */}
        <button
          onClick={() => setShowParent(true)}
          style={{
            background: "white", border: "3px solid #DFE6E9",
            borderRadius: 20, padding: "12px 28px",
            cursor: "pointer", fontSize: 15, fontWeight: 800,
            color: "#636E72", fontFamily: "'Nunito', sans-serif",
            boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
            display: "flex", alignItems: "center", gap: 8,
          }}
        >
          👪 Parent Dashboard
          {sessions.length > 0 && (
            <span style={{
              background: "#FF6B6B", color: "white",
              borderRadius: "50%", width: 22, height: 22,
              display: "inline-flex", alignItems: "center", justifyContent: "center",
              fontSize: 11, fontWeight: 900,
            }}>{sessions.length}</span>
          )}
        </button>
      </div>
    </>
  );

  // ── AGE SELECTION ───────────────────────────────────────────────────────────
  if (screen === "age") return (
    <>
      <style>{styles}</style>
      <div style={{
        minHeight: "100vh",
        background: `linear-gradient(160deg, ${currentSubject.bg}, white)`,
        display: "flex", flexDirection: "column", alignItems: "center",
        justifyContent: "center", padding: 32,
        animation: "fadeIn 0.4s ease",
      }}>
        <div style={{ fontSize: 64, marginBottom: 16 }}>{currentSubject.emoji}</div>
        <h2 style={{ fontFamily: "'Fredoka One', cursive", fontSize: 36, color: "#2D3436", marginBottom: 8, textAlign: "center" }}>
          {currentSubject.label}
        </h2>
        <p style={{ color: "#636E72", fontWeight: 700, marginBottom: 40, fontSize: 18 }}>How old are you? 🎂</p>

        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center", marginBottom: 40 }}>
          {AGE_GROUPS.map(age => (
            <button
              key={age}
              onClick={() => { setAgeGroup(age); setScreen("chat"); }}
              style={{
                width: 130, height: 130, borderRadius: 24,
                border: `3px solid ${accentColor}44`,
                background: "white",
                cursor: "pointer", fontSize: 28,
                fontFamily: "'Fredoka One', cursive",
                color: "#2D3436",
                boxShadow: `0 4px 20px ${accentColor}22`,
                transition: "all 0.2s ease",
                display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center", gap: 4,
              }}
              onMouseEnter={e => { e.target.style.transform = "scale(1.08)"; e.target.style.background = currentSubject.bg; }}
              onMouseLeave={e => { e.target.style.transform = "scale(1)"; e.target.style.background = "white"; }}
            >
              <span style={{ fontSize: 36 }}>
                {age === "3–5" ? "🐣" : age === "6–7" ? "🐥" : "🦅"}
              </span>
              <span style={{ fontSize: 20 }}>Ages {age}</span>
            </button>
          ))}
        </div>

        <button onClick={() => setScreen("home")} style={{
          background: "none", border: "2px solid #DDD", borderRadius: 16,
          padding: "10px 24px", cursor: "pointer", fontSize: 15, fontWeight: 700,
          color: "#636E72", fontFamily: "'Nunito', sans-serif",
        }}>← Back</button>
      </div>
    </>
  );

  // ── CHAT SCREEN ─────────────────────────────────────────────────────────────
  return (
    <>
      <style>{styles}</style>
      <div style={{
        height: "100vh", display: "flex", flexDirection: "column",
        background: `linear-gradient(180deg, ${currentSubject.bg} 0%, white 100%)`,
        fontFamily: "'Nunito', sans-serif",
        animation: "fadeIn 0.3s ease",
      }}>

        {/* TOP BAR */}
        <div style={{
          padding: "12px 16px",
          background: "white",
          borderBottom: `3px solid ${accentColor}33`,
          display: "flex", alignItems: "center", gap: 12,
          boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
        }}>
          <button onClick={endSession} style={{
            border: "none", background: "none", cursor: "pointer", fontSize: 22, padding: 4,
          }}>🏠</button>

          <div style={{
            width: 44, height: 44, borderRadius: "50%",
            background: `linear-gradient(135deg, ${accentColor}, ${accentColor}99)`,
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: `0 4px 12px ${accentColor}44`, flexShrink: 0,
          }}>
            <Mascot state={mascotState} color={accentColor} />
          </div>

          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: "'Fredoka One', cursive", fontSize: 18, color: "#2D3436", lineHeight: 1.2 }}>
              {currentSubject.emoji} {teachBackMode ? "Teach It Back!" : currentSubject.label}
            </div>
            <div style={{ fontSize: 12, color: "#636E72", fontWeight: 700 }}>
              {loading ? "🤔 Thinking..." : isListening ? "🎤 Listening..." : `Ages ${ageGroup} · WonderBot`}
            </div>
          </div>

          <button
            onClick={() => setTeachBackMode(t => !t)}
            style={{
              border: `2px solid ${teachBackMode ? accentColor : "#DDD"}`,
              background: teachBackMode ? accentColor : "white",
              color: teachBackMode ? "white" : "#636E72",
              borderRadius: 16, padding: "6px 12px",
              cursor: "pointer", fontSize: 11, fontWeight: 800,
              fontFamily: "'Nunito', sans-serif",
              transition: "all 0.2s",
            }}
          >
            {teachBackMode ? "✏️ TEACH MODE" : "🎓 Teach It Back"}
          </button>
        </div>

        {/* TEACH BACK BANNER */}
        {teachBackMode && (
          <div style={{
            background: `linear-gradient(135deg, ${accentColor}22, ${accentColor}11)`,
            border: `2px solid ${accentColor}44`,
            padding: "10px 16px", textAlign: "center",
            fontSize: 14, fontWeight: 800, color: accentColor,
          }}>
            🎓 You're the teacher now! Explain what you learned and I'll ask you questions!
          </div>
        )}

        {/* MESSAGES */}
        <div style={{ flex: 1, overflowY: "auto", padding: "16px 16px 8px" }}>
          {messages.length === 0 && (
            <div style={{ textAlign: "center", paddingTop: 40, animation: "fadeIn 0.6s ease" }}>
              <div style={{ fontSize: 64, marginBottom: 16, animation: "float 3s ease-in-out infinite" }}>
                {currentSubject.emoji}
              </div>
              <p style={{ fontFamily: "'Fredoka One', cursive", fontSize: 24, color: "#2D3436", marginBottom: 8 }}>
                {teachBackMode ? "What did you learn? Tell me!" : "Hi there! What do you want to know?"}
              </p>
              <p style={{ color: "#636E72", fontWeight: 700, fontSize: 15 }}>
                {teachBackMode
                  ? "Explain a topic and I'll ask you questions like a curious friend! 🤔"
                  : `Ask me anything about ${currentSubject.label.toLowerCase()}! 🚀`}
              </p>

              {/* Starter prompts */}
              {!teachBackMode && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", marginTop: 24 }}>
                  {(subject === "math" ? ["Count to 100!", "What are shapes?", "What is adding?"] :
                    subject === "spanish" ? ["How do I say hello?", "Count in Spanish!", "Animal names in Spanish"] :
                    subject === "history" ? ["Tell me about dinosaurs", "Who were the Ancient Egyptians?", "What were castles?"] :
                    ["Tell me about dinosaurs", "How does the sun work?", "Why is the sky blue?"]
                  ).map(prompt => (
                    <button key={prompt} onClick={() => sendMessage(prompt)} style={{
                      background: "white", border: `2px solid ${accentColor}55`,
                      borderRadius: 20, padding: "8px 16px",
                      cursor: "pointer", fontSize: 14, fontWeight: 700,
                      color: accentColor, fontFamily: "'Nunito', sans-serif",
                      transition: "all 0.2s",
                    }}
                      onMouseEnter={e => e.currentTarget.style.background = currentSubject.bg}
                      onMouseLeave={e => e.currentTarget.style.background = "white"}
                    >{prompt}</button>
                  ))}
                </div>
              )}
            </div>
          )}

          {messages.map((msg, i) => (
            <MessageBubble key={i} msg={msg} isUser={msg.isUser} color={accentColor} />
          ))}

          {loading && (
            <div style={{ display: "flex", gap: 8, padding: "12px 0", animation: "slideUp 0.3s ease" }}>
              <div style={{
                width: 36, height: 36, borderRadius: "50%",
                background: `linear-gradient(135deg, ${accentColor}, ${accentColor}99)`,
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18,
              }}>{currentSubject.emoji}</div>
              <div style={{
                background: "white", borderRadius: "20px 20px 20px 4px",
                padding: "14px 20px", border: "2px solid #F0F0F0",
                display: "flex", gap: 6, alignItems: "center",
              }}>
                {[0, 1, 2].map(i => (
                  <div key={i} style={{
                    width: 8, height: 8, borderRadius: "50%",
                    background: accentColor,
                    animation: `bob 0.6s ease-in-out ${i * 0.15}s infinite alternate`,
                  }} />
                ))}
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* INPUT BAR */}
        <div style={{
          padding: "12px 16px 20px",
          background: "white",
          borderTop: "2px solid #F0F0F0",
          boxShadow: "0 -4px 20px rgba(0,0,0,0.06)",
        }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {/* Voice button */}
            <button
              onClick={toggleVoice}
              className={`voice-btn${isListening ? " listening" : ""}`}
              style={{
                width: 48, height: 48, borderRadius: "50%", flexShrink: 0,
                border: `2px solid ${isListening ? accentColor : "#DDD"}`,
                background: isListening ? accentColor : "white",
                cursor: "pointer", fontSize: 20,
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "all 0.2s",
              }}
            >
              {isListening ? "⏹" : "🎤"}
            </button>

            {/* Text input */}
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && !e.shiftKey && sendMessage(input)}
              placeholder={isListening ? "Listening... 🎤" : teachBackMode ? "Tell me what you learned!" : "Ask anything! 💭"}
              disabled={loading || isListening}
              style={{
                flex: 1, height: 48, borderRadius: 24,
                border: `2px solid ${accentColor}44`,
                padding: "0 16px",
                fontSize: 16, fontFamily: "'Nunito', sans-serif", fontWeight: 600,
                outline: "none", background: loading ? "#F8F8F8" : "white",
                color: "#2D3436",
                transition: "border-color 0.2s",
              }}
              onFocus={e => e.target.style.borderColor = accentColor}
              onBlur={e => e.target.style.borderColor = `${accentColor}44`}
            />

            {/* Send button */}
            <button
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || loading}
              className="send-btn"
              style={{
                width: 48, height: 48, borderRadius: "50%", flexShrink: 0,
                border: "none",
                background: input.trim() && !loading
                  ? `linear-gradient(135deg, ${accentColor}, ${accentColor}cc)`
                  : "#F0F0F0",
                cursor: input.trim() && !loading ? "pointer" : "not-allowed",
                fontSize: 20,
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "all 0.2s",
                boxShadow: input.trim() && !loading ? `0 4px 12px ${accentColor}44` : "none",
              }}
            >
              {loading ? "⏳" : "🚀"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}