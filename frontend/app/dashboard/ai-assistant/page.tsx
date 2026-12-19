'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Send, Loader2, Bot, User, Database, Search, MessageSquarePlus, Trash2, Code } from 'lucide-react';

import { API_ROOT_URL, getAuthHeaders } from '@/lib/api';

interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isLoading?: boolean;
  plan?: any;
  sql_results?: any;
  semantic_results?: any[];
}

interface ChatSession {
  id: string;
  title: string;
  updatedAt: number;
  messages: Message[];
}

export default function AIAssistantPage() {
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedChats = localStorage.getItem('tenderai_agent_chats');
    if (savedChats) {
      try {
        const parsed = JSON.parse(savedChats);
        setChats(parsed);
        if (parsed.length > 0) {
          setCurrentChatId(parsed[0].id);
        } else {
          startNewChat();
        }
      } catch (e) {
        startNewChat();
      }
    } else {
      startNewChat();
    }
  }, []);

  const saveChats = (updatedChats: ChatSession[]) => {
    setChats(updatedChats);
    localStorage.setItem('tenderai_agent_chats', JSON.stringify(updatedChats));
  };

  const currentChat = chats.find(c => c.id === currentChatId);

  const startNewChat = () => {
    const newChat: ChatSession = {
      id: Date.now().toString(),
      title: 'Yangi Chat',
      updatedAt: Date.now(),
      messages: [{
        id: '1',
        role: 'assistant',
        content: "Assalomu alaykum! Men AI Analitik yordamchiman. Menga davlat xaridlari bazasidan istalgan murakkab savollarni berishingiz mumkin (Masalan, 'Eng qimmat printerlar qaysi?', 'Toshkentdagi noutbuklar narxi qancha?')."
      }]
    };
    saveChats([newChat, ...chats]);
    setCurrentChatId(newChat.id);
  };

  const deleteChat = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = chats.filter(c => c.id !== id);
    saveChats(updated);
    if (currentChatId === id) {
      if (updated.length > 0) {
        setCurrentChatId(updated[0].id);
      } else {
        startNewChat();
      }
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [currentChat?.messages]);

  const updateCurrentChatMessages = (newMessages: Message[], newTitle?: string) => {
    const updatedChats = chats.map(chat => {
      if (chat.id === currentChatId) {
        return {
          ...chat,
          messages: newMessages,
          title: newTitle || chat.title,
          updatedAt: Date.now()
        };
      }
      return chat;
    });
    // Sort by updatedAt desc
    updatedChats.sort((a, b) => b.updatedAt - a.updatedAt);
    saveChats(updatedChats);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isGenerating || !currentChat) return;

    const userMessage = input.trim();
    setInput('');
    setIsGenerating(true);

    const newUserMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: userMessage
    };

    const newTitle = currentChat.messages.length <= 1 
      ? (userMessage.length > 30 ? userMessage.substring(0, 30) + '...' : userMessage)
      : currentChat.title;

    const assistantId = (Date.now() + 1).toString();
    const loadingMsg: Message = {
      id: assistantId,
      role: 'assistant',
      content: 'Tahlil qilinmoqda...',
      isLoading: true
    };

    const updatedMessages = [...currentChat.messages, newUserMsg, loadingMsg];
    updateCurrentChatMessages(updatedMessages, newTitle);

    try {
      const memory: ChatTurn[] = currentChat.messages
        .filter(m => !m.isLoading && m.content)
        .slice(-6)
        .map(m => ({ role: m.role, content: m.content }));

      const res = await fetch(`${API_ROOT_URL}/api/agent/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ question: userMessage, memory })
      });

      if (!res.ok) throw new Error('API xatosi');
      
      const data = await res.json();
      
      const finalMsg: Message = {
        id: assistantId,
        role: 'assistant',
        content: data.answer || "Kechirasiz, javob topilmadi.",
        plan: data.plan,
        sql_results: data.sql_results,
        semantic_results: data.semantic_results,
        isLoading: false
      };

      updateCurrentChatMessages([...currentChat.messages, newUserMsg, finalMsg], newTitle);
    } catch (error) {
      console.error(error);
      const errorMsg: Message = {
        id: assistantId,
        role: 'assistant',
        content: 'Xatolik yuz berdi. Iltimos, qaytadan urinib ko`ring.',
        isLoading: false
      };
      updateCurrentChatMessages([...currentChat.messages, newUserMsg, errorMsg], newTitle);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-6rem)] bg-gray-50/50 dark:bg-black">
      {/* Sidebar - History */}
      <div className="w-64 border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-black/50 flex flex-col hidden md:flex">
        <div className="p-4 border-b border-gray-200 dark:border-gray-800">
          <button
            onClick={startNewChat}
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white py-2 px-4 rounded-xl font-medium transition-all shadow-sm shadow-emerald-500/20"
          >
            <MessageSquarePlus className="w-4 h-4" />
            Yangi Chat
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {chats.map(chat => (
            <div
              key={chat.id}
              onClick={() => setCurrentChatId(chat.id)}
              className={`group flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all ${
                currentChatId === chat.id 
                  ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-medium' 
                  : 'hover:bg-gray-100 dark:hover:bg-gray-900 text-gray-700 dark:text-gray-400'
              }`}
            >
              <div className="truncate text-sm pr-2">
                {chat.title}
              </div>
              <button
                onClick={(e) => deleteChat(chat.id, e)}
                className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition-opacity"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {currentChat?.messages.map((msg) => (
            <div key={msg.id} className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : ''}`}>
              {msg.role === 'assistant' && (
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center flex-shrink-0 shadow-lg shadow-emerald-500/20">
                  <Bot className="w-6 h-6 text-white" />
                </div>
              )}
              
              <div className={`max-w-[85%] ${msg.role === 'user' ? 'order-1' : 'order-2'}`}>
                {msg.role === 'user' ? (
                  <div className="bg-emerald-600 text-white rounded-2xl rounded-tr-sm px-6 py-4 shadow-sm">
                    <p className="text-sm md:text-base leading-relaxed">{msg.content}</p>
                  </div>
                ) : (
                  <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl rounded-tl-sm px-6 py-4 shadow-sm space-y-4">
                    {msg.isLoading ? (
                      <div className="flex items-center gap-3 text-emerald-600 dark:text-emerald-400">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span className="font-medium animate-pulse">Ma'lumotlar bazasi tahlil qilinmoqda...</span>
                      </div>
                    ) : (
                      <>
                        <div className="prose dark:prose-invert prose-emerald max-w-none">
                          <p className="text-sm md:text-base leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                        </div>
                        
                        {/* Thinking Process / Tools used block removed as per user request */}
                      </>
                    )}
                  </div>
                )}
              </div>
              
              {msg.role === 'user' && (
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-800 flex items-center justify-center flex-shrink-0 order-2">
                  <User className="w-6 h-6 text-gray-500 dark:text-gray-400" />
                </div>
              )}
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-white dark:bg-black border-t border-gray-200 dark:border-gray-800">
          <form onSubmit={handleSubmit} className="max-w-4xl mx-auto relative">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Davlat xaridlari bazasidan istalgan ma'lumotni so'rang..."
              disabled={isGenerating}
              className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl pl-6 pr-14 py-4 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 disabled:opacity-50 transition-all shadow-sm"
            />
            <button
              type="submit"
              disabled={!input.trim() || isGenerating}
              className="absolute right-2 top-2 bottom-2 aspect-square flex items-center justify-center bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl disabled:opacity-50 disabled:hover:bg-emerald-500 transition-all shadow-sm"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
