import React, { useState, useRef, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import axios from 'axios';
import { 
  Send, 
  Bot, 
  User, 
  ArrowRight,
  MessageSquare,
  Sparkles,
  HelpCircle,
  AlertCircle
} from 'lucide-react';

const API_BASE = `${import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:4000" : "https://expense-tracker-online-k6kc.onrender.com")}/api`;

const getAuthHeader = () => {
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const SUGGESTED_PROMPTS = [
  "What did I spend most on this month?",
  "How much did I save this month?",
  "Compare this month with last month.",
  "Where can I reduce my spending?",
  "How much did I spend on food?",
  "Give me a summary of my finances."
];

const AIChat = () => {
  const { transactions = [] } = useOutletContext();
  const [messages, setMessages] = useState([
    { 
      role: 'assistant', 
      text: "Hello! I am your AI Finance Assistant. I have analyzed your actual transactions data. Ask me questions like 'What did I spend most on?' or 'Compare this month with last month' to start!" 
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const chatEndRef = useRef(null);

  // Automatically scroll chat to bottom when messages change
  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSendMessage = async (textToSend) => {
    const msgText = textToSend || inputValue;
    if (!msgText.trim() || loading) return;

    // Add user message to history
    const newMessages = [...messages, { role: 'user', text: msgText }];
    setMessages(newMessages);
    setInputValue('');
    setLoading(true);
    setError(null);

    try {
      const headers = getAuthHeader();
      // Format history into structure expected by backend
      const historyPayload = messages.map(msg => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        text: msg.text
      }));

      const res = await axios.post(`${API_BASE}/ai/chat`, {
        message: msgText,
        history: historyPayload
      }, { headers });

      if (res.data.success) {
        setMessages(prev => [...prev, { role: 'assistant', text: res.data.data }]);
      } else {
        setError("Failed to fetch response. Try again.");
      }
    } catch (err) {
      console.error("AI Chat Error:", err);
      setError(err?.response?.data?.message || "Failed to fetch response. Please verify backend connection.");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex flex-col h-[75vh] max-w-5xl mx-auto p-4 md:p-6">
      
      {/* Header */}
      <div className="bg-gradient-to-r from-teal-500/10 to-cyan-500/10 border border-white/30 rounded-t-3xl p-5 flex items-center justify-between shadow-sm backdrop-blur-lg">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-teal-500 text-white rounded-2xl shadow-md">
            <Bot className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-gray-800 flex items-center gap-1.5">
              AI Finance Assistant
            </h1>
            <p className="text-xs text-gray-500 font-medium">Analyzing {transactions.length} active transactions</p>
          </div>
        </div>
      </div>

      {/* Message Container */}
      <div className="flex-1 bg-white border border-t-0 border-b-0 border-gray-100 p-4 md:p-6 overflow-y-auto space-y-4 custom-scrollbar">
        {messages.map((msg, index) => {
          const isAssistant = msg.role === 'assistant';
          return (
            <div 
              key={index} 
              className={`flex items-start gap-3 max-w-[85%] ${isAssistant ? '' : 'ml-auto flex-row-reverse'}`}
            >
              {/* Avatar */}
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm border ${
                isAssistant ? 'bg-teal-50 border-teal-100 text-teal-600' : 'bg-gray-100 border-gray-200 text-gray-700'
              }`}>
                {isAssistant ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
              </div>

              {/* Message bubble */}
              <div className={`p-4 rounded-3xl text-sm leading-relaxed ${
                isAssistant 
                  ? 'bg-gray-50 text-gray-800 border border-gray-100 font-medium whitespace-pre-line' 
                  : 'bg-teal-500 text-white font-semibold'
              }`}>
                {msg.text}
              </div>
            </div>
          );
        })}

        {/* Loading Bubble */}
        {loading && (
          <div className="flex items-start gap-3 max-w-[80%]">
            <div className="w-8 h-8 rounded-full bg-teal-50 border border-teal-100 text-teal-600 flex items-center justify-center flex-shrink-0 shadow-sm">
              <Bot className="w-4 h-4 animate-spin" />
            </div>
            <div className="bg-gray-50 border border-gray-100 text-gray-500 text-sm p-4 rounded-3xl flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></span>
              <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0.2s]"></span>
              <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0.4s]"></span>
            </div>
          </div>
        )}

        {/* Error Flag */}
        {error && (
          <div className="bg-red-50 border border-red-100 text-red-700 rounded-2xl p-4 flex gap-3 items-center max-w-md mx-auto shadow-sm">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
            <p className="text-xs font-semibold">{error}</p>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Suggested prompts list (Only show when input is empty and not loading) */}
      {!loading && inputValue.trim() === "" && (
        <div className="bg-white border-l border-r border-gray-100 px-4 py-2 flex flex-wrap gap-2">
          {SUGGESTED_PROMPTS.map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(prompt)}
              className="text-xs bg-gray-50 hover:bg-teal-50 text-gray-600 hover:text-teal-700 font-semibold border border-gray-200 hover:border-teal-200 px-3.5 py-1.5 rounded-full transition-all shadow-sm flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3 text-teal-500" />
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Input box */}
      <div className="bg-white border border-t-0 border-gray-100 rounded-b-3xl p-4 flex gap-3 shadow-sm">
        <textarea
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyPress}
          placeholder="Ask a question about your savings, highest expense category, or MoM comparisons..."
          className="flex-1 resize-none border border-gray-200 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 rounded-2xl px-4 py-3 text-sm min-h-[50px] max-h-[100px] custom-scrollbar font-medium"
          disabled={loading}
        />
        <button
          onClick={() => handleSendMessage()}
          className="w-12 h-12 bg-teal-500 hover:bg-teal-600 text-white rounded-2xl flex items-center justify-center transition-all shadow shadow-teal-500/20 active:scale-95 disabled:bg-gray-300 disabled:shadow-none self-end flex-shrink-0"
          disabled={loading || !inputValue.trim()}
        >
          <Send className="w-5 h-5" />
        </button>
      </div>

    </div>
  );
};

export default AIChat;
