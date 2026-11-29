import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  Send,
  X,
  Sparkles,
  RotateCcw,
  User,
  Loader2,
  ChevronDown,
  Mic,
  MicOff,
  Volume2,
  VolumeX
} from 'lucide-react';
import { api } from '../services/api';
import { showToast } from './Toast';

const QUICK_SUGGESTIONS = [
  { label: '📊 How to close skill gaps?', prompt: 'How can I identify and close my critical competency gaps in SkillBridge AI?' },
  { label: '📝 How does AI Quiz work?', prompt: 'How does the SkillBridge AI Quiz Generator work from uploaded materials?' },
  { label: '🐍 Best way to learn Python?', prompt: 'What is the recommended roadmap and best practices to master Python for AI?' },
  { label: '🚀 AI Engineering Career Track?', prompt: 'What skills should I prioritize for the AI Engineering career track?' },
];

const getTime = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export default function AIChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: "👋 Hi! I'm your **SkillBridge AI Learning & Career Assistant**.\n\nAsk me anything about your competency gaps, learning pathways, AI Quiz generation, or career advice! You can also tap the microphone and talk to me.",
      timestamp: getTime()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceMode, setVoiceMode] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      setHasUnread(false);
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen, messages]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      window.speechSynthesis?.cancel();
    };
  }, []);

  const speakReply = (text) => {
    if (!voiceMode || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text.replace(/[*#`]/g, ''));
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    window.speechSynthesis?.cancel();
    setIsSpeaking(false);
  };

  const handleSend = async (textToSend) => {
    const query = (textToSend || input).trim();
    if (!query || isLoading) return;

    const userMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: query,
      timestamp: getTime()
    };

    const historyPayload = messages
      .filter(m => m.id !== 'welcome' && !m.isError)
      .map(m => ({ role: m.role, text: m.text }));

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const res = await api.sendChatMessage(query, historyPayload);
      const replyText = res?.reply || "I'm having trouble connecting to the AI right now. Please try again.";

      const botMessage = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        text: replyText,
        timestamp: getTime()
      };

      setMessages(prev => [...prev, botMessage]);
      speakReply(replyText);
      if (!isOpen) setHasUnread(true);
    } catch (err) {
      const offlineReply = `I can still help you using the built-in SkillBridge tutor. For “${query}”, try the matching Assessment, Skill Gaps, Recommendations, or Learning Hub section. Live AI is unavailable right now, but your learning workflow is still usable.`;
      setMessages(prev => [...prev, {
        id: `bot-fallback-${Date.now()}`,
        role: 'assistant',
        text: offlineReply,
        timestamp: getTime()
      }]);
      speakReply(offlineReply);
    } finally {
      setIsLoading(false);
    }
  };

  const startVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showToast('Voice input is not supported in this browser. Try Chrome or Edge.', 'error');
      return;
    }

    recognitionRef.current?.stop();
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.continuous = false;
    recognitionRef.current = recognition;

    recognition.onstart = () => {
      setIsListening(true);
      showToast('Listening… speak your question now.', 'info');
    };

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      setInput(transcript);
      if (transcript.trim()) handleSend(transcript);
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error !== 'aborted') showToast(`Voice input error: ${event.error}`, 'error');
    };

    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const toggleVoiceInput = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      startVoiceInput();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleReset = () => {
    stopSpeaking();
    setMessages([{
      id: `welcome-${Date.now()}`,
      role: 'assistant',
      text: "Conversation cleared! How else can I assist your learning journey today?",
      timestamp: getTime()
    }]);
  };

  return (
    <>
      <div className="skillbridge-chatbot-fab" style={{ position: 'fixed', bottom: '24px', right: '24px', zIndex: 9999, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        {!isOpen && hasUnread && (
          <div style={{ background: 'var(--grad-primary)', color: 'var(--text-main)', padding: '0.35rem 0.75rem', borderRadius: '9999px', fontSize: '0.8rem', fontWeight: 600, boxShadow: 'var(--shadow-glow)' }}>
            New AI message!
          </div>
        )}
        <button
          id="skillbridge-chat-toggle-btn"
          onClick={() => setIsOpen(!isOpen)}
          aria-label={isOpen ? 'Close AI Assistant' : 'Open SkillBridge AI Assistant'}
          title="SkillBridge AI Assistant"
          style={{ width: 58, height: 58, borderRadius: '50%', background: 'var(--grad-primary)', border: '2px solid rgba(255,255,255,.25)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 8px 30px rgba(139,92,246,.45)', transition: 'all .3s', transform: isOpen ? 'rotate(90deg) scale(.95)' : 'scale(1)' }}
        >
          {isOpen ? <X size={26} /> : <Bot size={28} />}
        </button>
      </div>

      {isOpen && (
        <div id="skillbridge-chatbot-panel" className="glass-card animate-fade-in" style={{ position: 'fixed', bottom: 92, right: 24, width: 420, maxWidth: 'calc(100vw - 32px)', height: 620, maxHeight: 'calc(100vh - 120px)', zIndex: 9998, display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRadius: 20, border: '1px solid rgba(139,92,246,.3)', boxShadow: '0 20px 50px rgba(0,0,0,.65), 0 0 30px rgba(139,92,246,.25)', background: 'rgba(10,15,29,.96)', backdropFilter: 'blur(20px)' }}>
          <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '.75rem' }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--grad-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}><Sparkles size={20} /></div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem' }}>
                  <h4 style={{ fontSize: '.95rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>SkillBridge AI Assistant</h4>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#10B981', boxShadow: '0 0 6px #10B981' }} />
                </div>
                <p style={{ fontSize: '.75rem', color: 'var(--text-muted)', margin: 0 }}>{isListening ? 'Listening to you…' : isSpeaking ? 'Speaking response…' : 'Chat or talk naturally with AI'}</p>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '.35rem' }}>
              <button onClick={() => setVoiceMode(v => !v)} title={voiceMode ? 'Turn AI voice responses off' : 'Turn AI voice responses on'} style={{ padding: '.45rem', borderRadius: 8, color: voiceMode ? '#A78BFA' : 'var(--text-secondary)', background: voiceMode ? 'rgba(139,92,246,.15)' : 'rgba(255,255,255,.05)' }}>
                {voiceMode ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>
              <button onClick={handleReset} title="Reset conversation" style={{ padding: '.45rem', borderRadius: 8, color: 'var(--text-secondary)', background: 'rgba(255,255,255,.05)' }}><RotateCcw size={16} /></button>
              <button onClick={() => setIsOpen(false)} title="Minimize assistant" style={{ padding: '.45rem', borderRadius: 8, color: 'var(--text-secondary)', background: 'rgba(255,255,255,.05)' }}><ChevronDown size={18} /></button>
            </div>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem 1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {messages.map(msg => {
              const isUser = msg.role === 'user';
              return (
                <div key={msg.id} style={{ display: 'flex', flexDirection: isUser ? 'row-reverse' : 'row', alignItems: 'flex-start', gap: '.65rem' }}>
                  <div style={{ width: 30, height: 30, borderRadius: '50%', background: isUser ? 'rgba(255,255,255,.1)' : 'var(--grad-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0 }}>{isUser ? <User size={16} /> : <Bot size={16} />}</div>
                  <div style={{ maxWidth: '82%', display: 'flex', flexDirection: 'column', alignItems: isUser ? 'flex-end' : 'flex-start' }}>
                    <div style={{ padding: '.75rem 1rem', borderRadius: isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px', background: isUser ? 'var(--grad-primary)' : msg.isError ? 'rgba(239,68,68,.15)' : 'rgba(30,41,59,.85)', border: isUser ? 'none' : msg.isError ? '1px solid rgba(239,68,68,.3)' : '1px solid var(--border-subtle)', color: isUser ? '#fff' : 'var(--text-main)', fontSize: '.9rem', lineHeight: 1.5, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                      {msg.text}
                    </div>
                    <span style={{ fontSize: '.7rem', color: 'var(--text-muted)', marginTop: '.25rem', padding: '0 .25rem' }}>{msg.timestamp}</span>
                  </div>
                </div>
              );
            })}
            {isLoading && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '.65rem' }}>
                <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'var(--grad-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /></div>
                <div style={{ padding: '.65rem 1rem', borderRadius: '16px 16px 16px 4px', background: 'rgba(30,41,59,.7)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)', fontSize: '.85rem' }}>Thinking…</div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {messages.length <= 3 && !isLoading && (
            <div style={{ padding: '.5rem .85rem', borderTop: '1px solid var(--border-subtle)', display: 'flex', flexWrap: 'wrap', gap: '.35rem' }}>
              {QUICK_SUGGESTIONS.map((item, idx) => <button key={idx} onClick={() => handleSend(item.prompt)} style={{ fontSize: '.75rem', padding: '.3rem .65rem', borderRadius: '9999px', background: 'rgba(139,92,246,.12)', border: '1px solid rgba(139,92,246,.25)', color: 'var(--primary-light)', cursor: 'pointer' }}>{item.label}</button>)}
            </div>
          )}

          <div style={{ padding: '.75rem 1rem .95rem', borderTop: '1px solid var(--border-subtle)', background: 'rgba(10,15,29,.98)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '.55rem' }}>
              <button onClick={toggleVoiceInput} disabled={isLoading} title={isListening ? 'Stop listening' : 'Talk to SkillBridge AI'} aria-label={isListening ? 'Stop voice input' : 'Start voice input'} style={{ width: 42, height: 42, borderRadius: 12, border: `1px solid ${isListening ? '#EF4444' : 'rgba(139,92,246,.35)'}`, background: isListening ? 'rgba(239,68,68,.16)' : 'rgba(139,92,246,.12)', color: isListening ? '#F87171' : '#C4B5FD', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: isLoading ? 'not-allowed' : 'pointer', flexShrink: 0 }}>
                {isListening ? <MicOff size={19} /> : <Mic size={19} />}
              </button>
              <textarea ref={inputRef} rows={1} value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKeyDown} placeholder={isListening ? 'Listening…' : 'Type or tap the mic to talk…'} aria-label="Chat message input" style={{ flex: 1, padding: '.65rem .85rem', background: 'rgba(30,41,59,.65)', border: '1px solid var(--border-subtle)', borderRadius: 12, color: 'var(--text-main)', fontSize: '.9rem', resize: 'none', outline: 'none', maxHeight: 80, lineHeight: 1.4, fontFamily: 'inherit' }} />
              <button onClick={() => handleSend()} disabled={!input.trim() || isLoading} aria-label="Send chat message" style={{ width: 42, height: 42, borderRadius: 12, background: input.trim() && !isLoading ? 'var(--grad-primary)' : 'rgba(255,255,255,.05)', border: 'none', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: input.trim() && !isLoading ? 'pointer' : 'not-allowed', opacity: input.trim() && !isLoading ? 1 : .45, flexShrink: 0 }}><Send size={18} /></button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '.5rem', fontSize: '.7rem', color: 'var(--text-muted)' }}>
              <span>{isListening ? '🎙️ Voice input active' : 'Voice + text AI assistant'}</span>
              {isSpeaking && <button onClick={stopSpeaking} style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', color: '#A78BFA', background: 'none', border: 0, cursor: 'pointer' }}><VolumeX size={13} /> Stop speaking</button>}
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @media (max-width: 500px) {
          #skillbridge-chatbot-panel { right: 12px !important; bottom: 84px !important; width: calc(100vw - 24px) !important; height: calc(100vh - 100px) !important; max-height: 560px !important; }
          .skillbridge-chatbot-fab { right: 16px !important; bottom: 16px !important; }
        }
      `}</style>
    </>
  );
}
