import React, { useState, useRef, useEffect } from 'react';
import { 
  Sparkles, 
  X, 
  Maximize2, 
  Minimize2, 
  Send, 
  RotateCcw, 
  Bot, 
  User as UserIcon, 
  Flame, 
  ShieldCheck, 
  ArrowRight,
  HeartPulse
} from 'lucide-react';
import { aiService, ChatAdvisorResponse } from '../../services/aiService';
import { DailyDashboardData } from '../../types';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface AIChatWidgetProps {
  dailyData?: DailyDashboardData | null;
}

export const AIChatWidget: React.FC<AIChatWidgetProps> = ({ dailyData }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [telemetry, setTelemetry] = useState<ChatAdvisorResponse['userContextSnapshot'] | null>(null);
  const [followUps, setFollowUps] = useState<string[]>([
    'How do I hit my remaining protein target today?',
    'What is an ideal post-workout meal for my goal?',
    'I feel fatigued in the afternoon — what should I check?',
  ]);

  const [messages, setMessages] = useState<Message[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen, loading]);

  useEffect(() => {
    if (isOpen && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [isOpen]);

  const handleSendMessage = async (textToSend?: string) => {
    const messageText = (textToSend || input).trim();
    if (!messageText || loading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: messageText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      // Build conversation history for API
      const historyPayload = messages
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      const res = await aiService.chatAdvisor(messageText, historyPayload);

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: res.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, assistantMessage]);
      if (res.userContextSnapshot) {
        setTelemetry(res.userContextSnapshot);
      }
      if (res.suggestedFollowUps && res.suggestedFollowUps.length > 0) {
        setFollowUps(res.suggestedFollowUps);
      }
    } catch (err: any) {
      console.error('Chat error:', err);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `I encountered an issue analyzing your request (${err.message || 'Network error'}). Please try again.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleClearChat = () => {
    setMessages([]);
  };

  // Helper to format text with Markdown bold, bullets, tags
  const renderFormattedContent = (content: string) => {
    const lines = content.split('\n');
    return (
      <div className="space-y-1.5 leading-relaxed text-[13px]">
        {lines.map((line, idx) => {
          const trimmed = line.trim();
          if (!trimmed) return <div key={idx} className="h-1" />;

          // Heading 3
          if (trimmed.startsWith('### ')) {
            return (
              <h4 key={idx} className="font-bold text-content-primary text-sm mt-2 mb-1 flex items-center space-x-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-energy"></span>
                <span>{trimmed.replace('### ', '')}</span>
              </h4>
            );
          }

          // Bullet points
          if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
            const bulletText = trimmed.replace(/^[\*\-]\s+/, '');
            return (
              <div key={idx} className="flex items-start space-x-2 pl-1 my-1">
                <span className="text-energy font-bold mt-0.5">•</span>
                <span className="text-content-primary">{parseInlineFormatting(bulletText)}</span>
              </div>
            );
          }

          // Numbered lists
          const numberMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
          if (numberMatch) {
            return (
              <div key={idx} className="flex items-start space-x-2 pl-1 my-1">
                <span className="text-energy font-mono font-semibold text-xs mt-0.5">{numberMatch[1]}.</span>
                <span className="text-content-primary">{parseInlineFormatting(numberMatch[2])}</span>
              </div>
            );
          }

          return (
            <p key={idx} className="text-content-primary">
              {parseInlineFormatting(trimmed)}
            </p>
          );
        })}
      </div>
    );
  };

  // Inline formatting helper for **bold** and `tags`
  const parseInlineFormatting = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={i} className="font-semibold text-content-primary">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code key={i} className="px-1.5 py-0.5 bg-energy/10 text-energy text-[11px] rounded font-mono font-medium">
            {part.slice(1, -1)}
          </code>
        );
      }
      return part;
    });
  };

  // Live telemetry summary data
  const consumedKcal = telemetry ? telemetry.caloriesConsumed : dailyData?.summary.consumedCalories || 0;
  const targetKcal = telemetry ? telemetry.caloriesTarget : dailyData?.summary.targetCalories || 2200;
  const consumedProtein = telemetry ? telemetry.proteinConsumed : dailyData?.macros.protein.current || 0;
  const targetProtein = telemetry ? telemetry.proteinTarget : dailyData?.macros.protein.target || 140;
  const dietBadge = telemetry?.dietType || 'OPTIMIZED';

  return (
    <>
      {/* 1. FLOATING CIRCULAR LAUNCHER BUTTON */}
      {!isOpen && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center group">
          {/* Tooltip on hover */}
          <div className="mr-3 hidden md:flex items-center space-x-2 px-3 py-1.5 rounded-full bg-app-surface/95 border border-border-subtle shadow-elevated text-xs font-medium text-content-primary backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
            <span className="w-2 h-2 rounded-full bg-protein animate-pulse"></span>
            <span>AI Health Advisor</span>
          </div>

          <button
            onClick={() => setIsOpen(true)}
            aria-label="Open AI Health Advisor"
            className="relative w-14 h-14 rounded-full bg-gradient-to-tr from-energy to-protein text-white shadow-elevated flex items-center justify-center hover:scale-105 active:scale-95 transition-all duration-200 group-hover:shadow-[0_0_25px_rgba(59,130,246,0.4)]"
          >
            {/* Outer glowing pulsing ring */}
            <span className="absolute inset-0 rounded-full bg-gradient-to-tr from-energy to-protein opacity-40 animate-ping"></span>
            
            <Sparkles className="w-6 h-6 relative z-10 transition-transform duration-300 group-hover:rotate-12" />
            
            {/* Live active dot indicator */}
            <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-app-surface shadow-sm z-20"></span>
          </button>
        </div>
      )}

      {/* 2. CHATBOT WINDOW (FLOATING OR FULLSCREEN) */}
      {isOpen && (
        <div
          className={`fixed z-50 bg-app-surface border border-border-subtle shadow-2xl flex flex-col transition-all duration-300 overflow-hidden ${
            isFullscreen
              ? 'inset-3 md:inset-6 rounded-2xl backdrop-blur-2xl'
              : 'bottom-6 right-6 w-[420px] max-w-[calc(100vw-32px)] h-[620px] max-h-[calc(100vh-48px)] rounded-2xl backdrop-blur-xl'
          }`}
        >
          {/* HEADER */}
          <div className="flex items-center justify-between px-4 py-3 bg-app-surface-elev border-b border-border-subtle select-none">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-energy to-protein text-white flex items-center justify-center shadow-sm">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center space-x-1.5">
                  <h3 className="text-sm font-bold text-content-primary">NutriFit Health Advisor</h3>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full font-bold bg-energy/10 text-energy border border-energy/20">
                    Gemini 3.8 Flash
                  </span>
                </div>
                <p className="text-[11px] text-content-secondary flex items-center space-x-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-protein inline-block"></span>
                  <span>Evidence-Based Clinical Nutrition</span>
                </p>
              </div>
            </div>

            {/* Header Action Buttons */}
            <div className="flex items-center space-x-1 text-content-secondary">
              {/* Clear History */}
              <button
                onClick={handleClearChat}
                title="Clear conversation"
                className="p-1.5 rounded-lg hover:text-content-primary hover:bg-app-bg transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              {/* Fullscreen Toggle Button */}
              <button
                onClick={() => setIsFullscreen(!isFullscreen)}
                title={isFullscreen ? 'Exit full screen' : 'Expand to full screen'}
                className="p-1.5 rounded-lg hover:text-content-primary hover:bg-app-bg transition-colors"
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>

              {/* Close / Minimize to Circle */}
              <button
                onClick={() => {
                  setIsOpen(false);
                  setIsFullscreen(false);
                }}
                title="Minimize back to circle"
                className="p-1.5 rounded-lg hover:text-content-primary hover:bg-app-bg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* TELEMETRY STATUS RIBBON */}
          <div className="px-4 py-2 bg-app-bg/80 border-b border-border-subtle flex items-center justify-between text-[11px] font-medium text-content-secondary">
            <div className="flex items-center space-x-3">
              <span className="flex items-center space-x-1 text-energy">
                <Flame className="w-3.5 h-3.5" />
                <span className="font-semibold text-content-primary">{consumedKcal}</span>
                <span className="text-content-tertiary">/ {targetKcal} kcal</span>
              </span>
              <span className="text-border-active">•</span>
              <span className="flex items-center space-x-1 text-protein">
                <HeartPulse className="w-3.5 h-3.5" />
                <span className="font-semibold text-content-primary">{consumedProtein}g</span>
                <span className="text-content-tertiary">/ {targetProtein}g P</span>
              </span>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-app-surface border border-border-subtle text-content-secondary uppercase">
              {dietBadge}
            </span>
          </div>

          {/* MAIN CHAT CONTENT AREA */}
          <div className={`flex-1 overflow-y-auto p-4 space-y-4 ${isFullscreen ? 'md:px-8' : ''}`}>
            {messages.length === 0 && (
              <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center p-6 text-content-tertiary">
                <div className="w-10 h-10 rounded-2xl bg-energy/10 text-energy flex items-center justify-center mb-2.5">
                  <Sparkles className="w-5 h-5 text-energy" />
                </div>
                <p className="text-xs font-semibold text-content-secondary">NutriFit Health Advisor</p>
                <p className="text-[11px] text-content-tertiary mt-0.5 max-w-xs">
                  Ask anything about your daily macros, meal ideas, or workout recovery.
                </p>
              </div>
            )}

            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex items-start space-x-2.5 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.role === 'assistant' && (
                  <div className="w-7 h-7 rounded-lg bg-energy/10 text-energy border border-energy/20 flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl p-3.5 text-xs shadow-subtle ${
                    m.role === 'user'
                      ? 'bg-gradient-to-tr from-energy to-energy-dark text-white rounded-br-xs'
                      : 'bg-app-surface-elev border border-border-subtle text-content-primary rounded-bl-xs'
                  }`}
                >
                  {m.role === 'assistant' ? (
                    renderFormattedContent(m.content)
                  ) : (
                    <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                  )}
                  <div
                    className={`mt-1.5 text-[10px] text-right font-mono ${
                      m.role === 'user' ? 'text-blue-100/70' : 'text-content-tertiary'
                    }`}
                  >
                    {m.timestamp}
                  </div>
                </div>

                {m.role === 'user' && (
                  <div className="w-7 h-7 rounded-lg bg-app-surface-elev border border-border-subtle text-content-secondary flex items-center justify-center shrink-0 mt-0.5">
                    <UserIcon className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            ))}

            {/* Loading Indicator */}
            {loading && (
              <div className="flex items-start space-x-2.5 justify-start">
                <div className="w-7 h-7 rounded-lg bg-energy/10 text-energy border border-energy/20 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-3.5 h-3.5" />
                </div>
                <div className="bg-app-surface-elev border border-border-subtle rounded-2xl rounded-bl-xs p-3.5 text-xs flex items-center space-x-2 text-content-secondary shadow-subtle">
                  <div className="flex space-x-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-energy animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="w-1.5 h-1.5 rounded-full bg-protein animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="w-1.5 h-1.5 rounded-full bg-carbs animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </div>
                  <span className="text-[11px] font-medium">Analyzing telemetry & clinical guidelines...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* SUGGESTED FOLLOW-UP CHIPS */}
          {followUps.length > 0 && !loading && (
            <div className="px-4 py-2 bg-app-bg/50 border-t border-border-subtle/50 flex flex-wrap gap-1.5">
              {followUps.map((chip, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(chip)}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-app-surface border border-border-subtle hover:border-energy/40 hover:bg-energy/5 text-content-secondary hover:text-energy transition-colors flex items-center space-x-1"
                >
                  <span>{chip}</span>
                  <ArrowRight className="w-3 h-3 text-content-tertiary" />
                </button>
              ))}
            </div>
          )}

          {/* INPUT AREA */}
          <div className="p-3 bg-app-surface-elev border-t border-border-subtle">
            <div className="relative flex items-end bg-app-bg border border-border-subtle focus-within:border-energy/50 focus-within:ring-1 focus-within:ring-energy/20 rounded-xl overflow-hidden transition-all">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={isFullscreen ? 2 : 1}
                placeholder="Ask about your calories, protein, workout recovery..."
                disabled={loading}
                className="flex-1 bg-transparent px-3 py-2.5 text-xs text-content-primary placeholder:text-content-tertiary focus:outline-none resize-none max-h-24"
              />
              <button
                onClick={() => handleSendMessage()}
                disabled={!input.trim() || loading}
                aria-label="Send message"
                className="m-1.5 p-2 rounded-lg bg-energy text-white hover:bg-energy-dark active:scale-95 disabled:opacity-30 disabled:pointer-events-none transition-all"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="mt-1.5 flex items-center justify-between text-[10px] text-content-tertiary px-1">
              <span className="flex items-center space-x-1">
                <ShieldCheck className="w-3 h-3 text-emerald-500" />
                <span>Evidence-based athletic advice. Not medical diagnosis.</span>
              </span>
              <span className="hidden sm:inline font-mono">Press Enter to send</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
