'use client';

import { useLanguage } from '@/lib/language-context';

import { useState, useEffect } from 'react';
import { MessageSquare, X, Send, Bot, User, Maximize2, Minimize2 } from 'lucide-react';

import { API_ROOT_URL, getAuthHeaders } from '@/lib/api';

interface Message {
  id: string;
  text: string;
  isAi: boolean;
}

export function ChatWidget() {
  const { copy } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [hasDragged, setHasDragged] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: "Salom! Davlat xaridlari bo'yicha savolingizni yozing.",
      isAi: true,
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleDragStart = (e: React.MouseEvent | React.TouchEvent) => {
    const target = e.target as HTMLElement;
    // Only allow dragging via the header or the floating button itself (don't drag if clicking close/resize buttons inside)
    if (isOpen && target.closest('button')) return;
    
    setIsDragging(true);
    setHasDragged(false);
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;

    setDragOffset({
      x: clientX - position.x,
      y: clientY - position.y
    });
  };

  useEffect(() => {
    const handleDragMove = (e: MouseEvent | TouchEvent) => {
      if (!isDragging) return;
      setHasDragged(true);
      const width = window.innerWidth < 640 ? 320 : (isMaximized ? 750 : 384);
      const height = isMaximized ? 700 : 500;
      const leftInitial = window.innerWidth - width - 24;
      const topInitial = window.innerHeight - height - 24;
      
      const clientX = 'touches' in e ? e.touches[0].clientX : (e as MouseEvent).clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : (e as MouseEvent).clientY;

      let newX = clientX - dragOffset.x;
      let newY = clientY - dragOffset.y;
      
      newX = Math.max(-leftInitial, Math.min(newX, 24));
      newY = Math.max(-topInitial, Math.min(newY, 24));
      
      setPosition({ x: newX, y: newY });
    };

    const handleDragEnd = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleDragMove, { passive: false });
      document.addEventListener('mouseup', handleDragEnd);
      document.addEventListener('touchmove', handleDragMove, { passive: false });
      document.addEventListener('touchend', handleDragEnd);
    }

    return () => {
      document.removeEventListener('mousemove', handleDragMove);
      document.removeEventListener('mouseup', handleDragEnd);
      document.removeEventListener('touchmove', handleDragMove);
      document.removeEventListener('touchend', handleDragEnd);
    };
  }, [isDragging, dragOffset, isMaximized]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userText = input.trim();
    const userMsg: Message = { id: Date.now().toString(), text: userText, isAi: false };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const memory = messages.slice(-6).map(m => ({
        role: m.isAi ? 'assistant' : 'user',
        content: m.text
      }));

      const res = await fetch(`${API_ROOT_URL}/api/agent/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ question: userText, memory })
      });

      if (!res.ok) throw new Error('API xatosi');
      const data = await res.json();

      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        text: data.answer || "Kechirasiz, javob topilmadi.",
        isAi: true,
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (error) {
      console.error(error);
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        text: "Xatolik yuz berdi. Iltimos, qaytadan urinib ko'ring.",
        isAi: true,
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => !hasDragged && setIsOpen(true)}
        onMouseDown={handleDragStart}
        onTouchStart={handleDragStart}
        className={`fixed bottom-6 right-6 w-14 h-14 bg-primary hover:bg-primary/90 text-primary-foreground rounded-full flex items-center justify-center shadow-lg z-40 cursor-move ${
          isOpen ? 'scale-0 opacity-0 pointer-events-none' : 'scale-100 opacity-100'
        }`}
        style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
      >
        <MessageSquare size={24} />
      </button>

      {/* Chat Window */}
      <div
        className={`fixed bottom-6 right-6 bg-white dark:bg-[#0a0a0a] border border-black/10 dark:border-white/10 rounded-2xl shadow-2xl flex flex-col origin-bottom-right z-50 ${
          isOpen ? 'scale-100 opacity-100' : 'scale-0 opacity-0 pointer-events-none'
        } ${isDragging ? '' : 'transition-all duration-300'}`}
        style={{
          transform: `translate(${position.x}px, ${position.y}px)`,
          width: isMaximized ? '750px' : '384px',
          height: isMaximized ? '700px' : '500px',
          minWidth: '320px',
          minHeight: '400px',
          maxWidth: '1200px',
          maxHeight: '900px',
          resize: 'both',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div 
          onMouseDown={handleDragStart}
          onTouchStart={handleDragStart}
          className="flex items-center justify-between p-4 border-b border-black/10 dark:border-white/10 bg-primary rounded-t-2xl cursor-move select-none touch-none"
        >
          <div className="flex items-center gap-3 text-primary-foreground">
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
              <Bot size={18} />
            </div>
            <div>
              <h3 className="font-semibold text-sm">{copy("AI Yordamchi", "AI assistant", "ИИ-помощник")}</h3>
              <p className="text-xs text-white/80">Online</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsMaximized(!isMaximized)}
              className="text-primary-foreground/80 hover:text-white transition-colors p-1"
              title={isMaximized ? "Kichiklashtirish" : "Kattalashtirish"}
            >
              {isMaximized ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
            <button
              onClick={() => setIsOpen(false)}
              className="text-primary-foreground/80 hover:text-white transition-colors p-1"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.isAi ? 'flex-row' : 'flex-row-reverse'}`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                  msg.isAi ? 'bg-primary/20 text-primary' : 'bg-secondary text-secondary-foreground'
                }`}
              >
                {msg.isAi ? <Bot size={16} /> : <User size={16} />}
              </div>
              <div
                className={`max-w-[80%] rounded-2xl p-3 text-sm ${
                  msg.isAi
                    ? 'bg-black/5 dark:bg-white/5 text-foreground rounded-tl-none'
                    : 'bg-primary text-primary-foreground rounded-tr-none'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex gap-3 flex-row">
              <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-primary/20 text-primary">
                <Bot size={16} />
              </div>
              <div className="max-w-[80%] rounded-2xl p-3 text-sm bg-black/5 dark:bg-white/5 text-foreground rounded-tl-none animate-pulse">
                Ma'lumot qidirilmoqda...
              </div>
            </div>
          )}
        </div>

        {/* Input */}
        <div className="p-4 border-t border-black/10 dark:border-white/10 bg-white dark:bg-[#0a0a0a] rounded-b-2xl">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={copy("Xabar yozing...", "Type a message…", "Введите сообщение…")}
              className="flex-1 bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-full px-4 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim()}
              className="w-10 h-10 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
