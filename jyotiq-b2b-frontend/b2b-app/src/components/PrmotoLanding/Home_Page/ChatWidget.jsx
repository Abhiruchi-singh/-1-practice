import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FaTimes, FaPaperPlane, FaRobot, FaUserCircle } from 'react-icons/fa';

const initialMessages = [
  { id: 1, sender: 'bot', text: 'Hi there! 👋 Welcome to GrovIT.' },
  { id: 2, sender: 'bot', text: 'How can we help you today?' }
];

const quickReplies = [
  { id: 'demo', label: 'Book a Demo' },
  { id: 'pricing', label: 'Pricing Info' },
  { id: 'support', label: 'Support' }
];

const ChatWidget = ({ onClose }) => {
  const navigate = useNavigate();
  const [messages, setMessages] = useState(initialMessages);
  const [inputValue, setInputValue] = useState('');
  const [step, setStep] = useState('GREETING'); // GREETING -> ASK_NAME -> ASK_EMAIL -> DONE
  const [userData, setUserData] = useState({ intent: '', name: '', email: '' });
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const addBotMessage = (text, delay = 600) => {
    setIsTyping(true);
    setTimeout(() => {
      setMessages(prev => [...prev, { id: Date.now(), sender: 'bot', text }]);
      setIsTyping(false);
    }, delay);
  };

  const handleQuickReply = (reply) => {
    if (reply.id === 'pricing') {
      onClose();
      navigate('/pricing');
      return;
    }

    setMessages(prev => [...prev, { id: Date.now(), sender: 'user', text: reply.label }]);
    setStep('ASK_NAME');
    addBotMessage('Great! Could you please provide your name?');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    const userText = inputValue.trim();
    setMessages(prev => [...prev, { id: Date.now(), sender: 'user', text: userText }]);
    setInputValue('');

    if (step === 'ASK_NAME') {
      setUserData(prev => ({ ...prev, name: userText }));
      setStep('ASK_EMAIL');
      addBotMessage(`Thanks ${userText}! And what's your best email address so our team can reach out?`);
    } else if (step === 'ASK_EMAIL') {
      setUserData(prev => ({ ...prev, email: userText }));
      setStep('DONE');
      addBotMessage("Perfect! We've received your request. Our team will contact you very soon! 🚀");
    } else if (step === 'DONE') {
      // Just echo back or simple response if they keep typing
      addBotMessage("We've got your info! Feel free to explore the site while you wait.");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.95 }}
      transition={{ duration: 0.2 }}
      className="absolute bottom-16 left-0 w-64 sm:w-72 bg-white rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.15)] border border-gray-100 flex flex-col overflow-hidden origin-bottom-left"
    >
      {/* Header */}
      <div 
        className="p-4 text-white flex justify-between items-center"
        style={{ background: 'linear-gradient(135deg, #6366f1 0%, #0076c0 100%)' }}
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
            <FaRobot size={16} />
          </div>
          <div>
            <h3 className="font-semibold text-[15px]">GrovIT Assistant</h3>
            <p className="text-xs text-blue-100">Typically replies instantly</p>
          </div>
        </div>
        <button 
          onClick={onClose}
          className="text-white/80 hover:text-white transition-colors p-1"
        >
          <FaTimes size={16} />
        </button>
      </div>

      {/* Messages Area */}
      <div className="h-56 overflow-y-auto p-4 bg-gray-50 flex flex-col gap-3">
        {messages.map((msg) => (
          <div 
            key={msg.id} 
            className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} items-end gap-2`}
          >
            {msg.sender === 'bot' && (
              <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 flex-shrink-0 mb-1">
                <FaRobot size={12} />
              </div>
            )}
            
            <div 
              className={`px-4 py-2 text-sm max-w-[80%] ${
                msg.sender === 'user' 
                  ? 'bg-blue-600 text-white rounded-2xl rounded-br-sm' 
                  : 'bg-white text-gray-800 rounded-2xl rounded-bl-sm border border-gray-100 shadow-sm'
              }`}
            >
              {msg.text}
            </div>

            {msg.sender === 'user' && (
              <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 flex-shrink-0 mb-1">
                <FaUserCircle size={14} />
              </div>
            )}
          </div>
        ))}

        {/* Quick Replies */}
        {step === 'GREETING' && !isTyping && (
          <div className="flex flex-wrap gap-2 mt-2 ml-8">
            {quickReplies.map(reply => (
              <button
                key={reply.id}
                onClick={() => handleQuickReply(reply)}
                className="px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-full hover:bg-blue-100 transition-colors"
              >
                {reply.label}
              </button>
            ))}
          </div>
        )}

        {/* Typing Indicator */}
        {isTyping && (
          <div className="flex justify-start items-end gap-2">
            <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 flex-shrink-0 mb-1">
              <FaRobot size={12} />
            </div>
            <div className="px-4 py-3 bg-white rounded-2xl rounded-bl-sm border border-gray-100 shadow-sm flex gap-1">
              <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
              <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
              <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <form onSubmit={handleSubmit} className="p-3 bg-white border-t border-gray-100 flex items-center gap-2">
        <input
          type={step === 'ASK_EMAIL' ? 'email' : 'text'}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          disabled={step === 'GREETING' || isTyping}
          placeholder={
            step === 'GREETING' ? "Select an option above..." : 
            step === 'ASK_NAME' ? "Type your name..." :
            step === 'ASK_EMAIL' ? "Type your email..." : "Type a message..."
          }
          className="flex-1 min-w-0 bg-gray-50 border border-gray-200 text-sm rounded-full px-4 h-9 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition-all disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!inputValue.trim() || step === 'GREETING' || isTyping}
          className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center disabled:opacity-50 disabled:bg-gray-300 hover:bg-blue-700 transition-colors flex-shrink-0"
        >
          <FaPaperPlane size={12} className="-ml-0.5" />
        </button>
      </form>
    </motion.div>
  );
};

export default ChatWidget;
