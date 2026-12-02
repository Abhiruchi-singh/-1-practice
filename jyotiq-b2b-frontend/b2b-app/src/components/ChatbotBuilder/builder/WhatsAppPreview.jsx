import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, Battery, Wifi, Signal, Send, ChevronRight } from 'lucide-react';

// Helper to render a WA-style message bubble
const WaBubble = ({ message, onButtonClick }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  
  // From customer's mobile perspective:
  // - Inbound (user typed text) displays on the right side in green
  // - Outbound (bot automated response) displays on the left side in white
  const isUserMsg = message.direction === 'inbound';
  const content = message.message_content || {};

  return (
    <div className={`flex ${isUserMsg ? 'justify-end' : 'justify-start'} mb-2.5 animate-fade-in`}>
      <div
        className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 shadow-sm border ${
          !isUserMsg
            ? 'bg-white border-slate-200 rounded-tl-sm'
            : 'text-white border-emerald-800 rounded-tr-sm'
        }`}
        style={{
          background: !isUserMsg ? '#fff' : '#075E54',
        }}
      >
        {/* Image response */}
        {message.message_type === 'image' && content.image_url && (
          <div className="mb-2 rounded-lg overflow-hidden border border-slate-100">
            <img
              src={content.image_url}
              alt="Attachment"
              className="w-full h-auto object-cover max-h-[160px]"
              onError={(e) => {
                e.target.src = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400';
              }}
            />
          </div>
        )}

        {/* Text / Caption */}
        {(content.body || content.caption) && (
          <p
            className="text-[12px] leading-relaxed whitespace-pre-wrap font-500"
            style={{ color: !isUserMsg ? '#111b21' : '#e7ffdb' }}
            dangerouslySetInnerHTML={{
              __html: (content.body || content.caption || '')
                .replace(/\*(.+?)\*/g, '<strong>$1</strong>')
                .replace(/\n/g, '<br/>'),
            }}
          />
        )}

        {/* Interactive Buttons */}
        {content.buttons && content.buttons.length > 0 && (
          <div className="mt-2.5 space-y-1.5">
            {content.buttons.map((btn, idx) => (
              <button
                key={btn.id || idx}
                onClick={() => onButtonClick && onButtonClick(btn.title || btn.text, btn.id)}
                className="w-full text-center text-[12px] font-600 py-2 px-3 rounded-xl border transition-all hover:bg-emerald-50 active:scale-95 cursor-pointer block"
                style={{ color: '#00a884', background: '#f0f9f7', borderColor: '#b2dfdb' }}
              >
                {btn.title || btn.text}
              </button>
            ))}
          </div>
        )}

        {/* List Button */}
        {content.button_text && (
          <div className="relative mt-2.5">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="w-full flex items-center justify-between py-2 px-3.5 rounded-xl border text-[12px] font-600 transition-all hover:bg-emerald-50 cursor-pointer block text-left"
              style={{ color: '#00a884', background: '#f0f9f7', borderColor: '#b2dfdb' }}
            >
              <span className="truncate">{content.button_text}</span>
              <ChevronRight size={12} className={`transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`} />
            </button>
            
            {isExpanded && content.sections && content.sections.length > 0 && (
              <div className="mt-2 bg-slate-50 border border-slate-200 rounded-xl overflow-hidden shadow-inner divide-y divide-slate-100 animate-fade-in">
                {content.sections.map((section, sIdx) => (
                  <div key={sIdx} className="p-1.5">
                    {section.title && (
                      <p className="text-[9px] font-700 text-slate-400 uppercase tracking-wider px-2 py-1">
                        {section.title}
                      </p>
                    )}
                    <div className="space-y-1">
                      {section.rows && section.rows.map((row, rIdx) => (
                        <button
                          key={row.id || rIdx}
                          onClick={() => {
                            setIsExpanded(false);
                            onButtonClick && onButtonClick(row.title, row.id);
                          }}
                          className="w-full text-left p-2 rounded-lg hover:bg-white transition-colors duration-150 block group active:scale-[0.99]"
                        >
                          <p className="text-[11px] font-600 text-slate-800 group-hover:text-emerald-600 transition-colors">
                            {row.title}
                          </p>
                          {row.description && (
                            <p className="text-[9px] text-slate-400 mt-0.5 leading-snug">
                              {row.description}
                            </p>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Timestamp */}
        <p className="text-[9px] mt-1.5 text-right font-500" style={{ color: !isUserMsg ? '#8696a0' : '#b2dfdb' }}>
          {new Date(message.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          {isUserMsg && <span className="ml-1 text-[9px] font-600">✓✓</span>}
        </p>
      </div>
    </div>
  );
};

const WhatsAppPreview = ({ flowName, flow, nodes, edges, onClose }) => {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [currentNodeId, setCurrentNodeId] = useState(null);
  
  const chatEndRef = useRef(null);
  const activeQueueIdRef = useRef(0);

  const isInteractiveNode = useCallback((node) => {
    if (!node) return false;
    const resps = node.data?.responses || [];
    return resps.some(r => r.response_type === 'interactive_buttons' || r.response_type === 'interactive_list');
  }, []);

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Recursively collect outbound messages for passive/unconditional flow steps
  const getOutboundMessagesForNode = useCallback((node) => {
    if (!node) return [];
    
    const initialText = flow?.welcome_message || 'Welcome!';
    const resps = node.data?.responses || [];
    let currentMsgs = [];
    
    const nodeType = node.type || node.data?.node_type || 'text';
    
    if (resps.length > 0) {
      currentMsgs = resps.map((resp, idx) => ({
        id: `msg-${node.id}-${idx}-${Date.now()}`,
        direction: 'outbound',
        message_type: resp.response_type || 'text',
        message_content: resp.response_config || { body: initialText },
        created_at: new Date().toISOString()
      }));
    } else {
      // Dynamic rendering based on Node Type!
      if (nodeType === 'condition') {
        currentMsgs = [{
          id: `msg-${node.id}-cond-${Date.now()}`,
          direction: 'outbound',
          message_type: 'text',
          message_content: { body: `⚙️ **[Logic: Condition Evaluated]**\n\nVariable: \`${node.data?.condition_variable || '{{contact_zodiac}}'}\`\nOperator: \`${node.data?.condition_operator || 'equals'}\`\nValue: \`${node.data?.condition_value || 'aries'}\`\n\n*Condition matched! Routing to True Branch...*` },
          created_at: new Date().toISOString()
        }];
      } else if (nodeType === 'ai') {
        currentMsgs = [{
          id: `msg-${node.id}-ai-${Date.now()}`,
          direction: 'outbound',
          message_type: 'text',
          message_content: { body: `🤖 **[AI Model: ${node.data?.ai_model || 'Gemini 1.5 Pro'}]**\n\n*Prompt Instructions:* "${node.data?.ai_prompt || 'Act as a professional Astroraag astrologer.'}"\n\n✨ **AI Generated Response:**\n"Your stars are highly aligned for professional abundance this season. Keep your focus sharp!"` },
          created_at: new Date().toISOString()
        }];
      } else if (nodeType === 'catalog') {
        currentMsgs = [{
          id: `msg-${node.id}-catalog-${Date.now()}`,
          direction: 'outbound',
          message_type: 'text',
          message_content: { body: `🛍️ **[WhatsApp Product Catalog]**\n\nCatalog ID: \`${node.data?.catalog_id || '102948572019'}\`\nCategory: \`${node.data?.catalog_category || 'gems_and_stones'}\`\n\n📦 *Recommended items:* \n1. **Natural Energized Yellow Sapphire**\n2. **Aries Rudraksha Pendant**\n\n*Tap View Catalog in WhatsApp to purchase.*` },
          created_at: new Date().toISOString()
        }];
      } else if (nodeType === 'delay') {
        currentMsgs = [{
          id: `msg-${node.id}-delay-${Date.now()}`,
          direction: 'outbound',
          message_type: 'text',
          message_content: { body: `⏳ *Waiting ${node.data?.delay_seconds || 3} seconds to simulate typing...*` },
          created_at: new Date().toISOString()
        }];
      } else {
        currentMsgs = [{
          id: `msg-${node.id}-default-${Date.now()}`,
          direction: 'outbound',
          message_type: 'text',
          message_content: { body: `Reached node: *${node.data?.label || node.data?.node_key || 'Node'}*` },
          created_at: new Date().toISOString()
        }];
      }
    }
    
    // Auto-traverse to the next node if the current node is passive and the child is unconditional (no keywords/button triggers)
    const passiveTypes = ['root', 'text', 'image', 'delay', 'payment', 'condition', 'ai', 'catalog'];
    const currentNodeType = node.type || node.data?.node_type || 'text';
    
    if (passiveTypes.includes(currentNodeType) && !isInteractiveNode(node)) {
      const childEdges = edges.filter(e => String(e.source) === String(node.id));
      const childNodes = childEdges.map(edge => nodes.find(n => String(n.id) === String(edge.target))).filter(Boolean);
      
      const unconditionalChild = childNodes.find(child => {
        const keywords = child.data?.trigger_keywords || [];
        const buttonIds = child.data?.trigger_button_ids || [];
        return keywords.length === 0 && buttonIds.length === 0;
      });
      
      if (unconditionalChild) {
        const nextMsgs = getOutboundMessagesForNode(unconditionalChild);
        return [...currentMsgs, ...nextMsgs];
      }
    }
    
    return currentMsgs;
  }, [flow, nodes, edges]);
 
  // Helper to enqueue and dispatch outbound bot messages sequentially with a realistic typing delay
  const enqueueOutboundMessages = useCallback(async (msgsList) => {
    if (!msgsList || msgsList.length === 0) return;

    const queueId = ++activeQueueIdRef.current;

    for (let i = 0; i < msgsList.length; i++) {
      const msg = msgsList[i];
      
      // 1. Show typing simulation
      setIsTyping(true);
      
      // Calculate typing delay based on body text length (approx 12ms per char, min 500ms, max 1200ms)
      const text = msg.message_content?.body || msg.message_content?.caption || '';
      const typingDelay = Math.min(Math.max(text.length * 12, 500), 1200);
      
      await new Promise(resolve => setTimeout(resolve, typingDelay));
      
      // Safety check: if a newer queue was started, abort this dispatch sequence
      if (queueId !== activeQueueIdRef.current) {
        return;
      }
      
      // 2. Add message to the feed & turn off typing
      setIsTyping(false);
      setMessages(prev => [...prev, msg]);
      
      // 3. Small gap between successive message bubbles
      if (i < msgsList.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 300));
        
        // Safety check after the inner delay
        if (queueId !== activeQueueIdRef.current) {
          return;
        }
      }
    }
  }, []);
 
  // Load initial welcome flow and perform unconditional auto-traversal
  useEffect(() => {
    setMessages([]);
    const rootNode = nodes.find(n => n.data?.is_root === 1 || n.data?.is_root === true || n.type === 'root');
    
    if (rootNode) {
      let finalNode = rootNode;
      const passiveTypes = ['root', 'text', 'image', 'delay', 'payment', 'condition', 'ai', 'catalog'];
      
      const traverse = (node) => {
        const currentNodeType = node.type || node.data?.node_type || 'text';
        if (passiveTypes.includes(currentNodeType) && !isInteractiveNode(node)) {
          const childEdges = edges.filter(e => String(e.source) === String(node.id));
          const childNodes = childEdges.map(edge => nodes.find(n => String(n.id) === String(edge.target))).filter(Boolean);
          
          const unconditionalChild = childNodes.find(child => {
            const keywords = child.data?.trigger_keywords || [];
            const buttonIds = child.data?.trigger_button_ids || [];
            return keywords.length === 0 && buttonIds.length === 0;
          });
          
          if (unconditionalChild) {
            finalNode = unconditionalChild;
            traverse(unconditionalChild);
          }
        }
      };
      
      traverse(rootNode);
      setCurrentNodeId(finalNode.id);
      
      const msgs = getOutboundMessagesForNode(rootNode);
      enqueueOutboundMessages(msgs);
    } else {
      const initialText = flow?.welcome_message || 'Welcome!';
      enqueueOutboundMessages([
        {
          id: 'initial-' + Date.now(),
          direction: 'outbound',
          message_type: 'text',
          message_content: { body: initialText },
          created_at: new Date().toISOString()
        }
      ]);
    }
  }, [flow, nodes, edges, getOutboundMessagesForNode, enqueueOutboundMessages]);
 
  // Process message parsing & traverse nodes
  const handleBotResponse = (userInput, clickedBtnId = null) => {
    setIsTyping(true);
 
    setTimeout(() => {
      setIsTyping(false);
      const cleanInput = userInput.trim().toLowerCase();
 
      // 1. Find child edges of the current node
      const childEdges = edges.filter(e => String(e.source) === String(currentNodeId));
      const childNodes = childEdges.map(edge => nodes.find(n => String(n.id) === String(edge.target))).filter(Boolean);
 
      let matchedNode = null;
 
      // 2. Try to match child nodes based on button ID first, then keywords, label, or node key
      for (const node of childNodes) {
        // A. Match trigger_button_ids if clicking an interactive button
        const triggerButtonIds = (node.data?.trigger_button_ids || []).map(id => String(id).trim().toLowerCase());
        if (clickedBtnId && triggerButtonIds.includes(String(clickedBtnId).trim().toLowerCase())) {
          matchedNode = node;
          break;
        }
 
        const nodeLabel = String(node.data?.label || '').trim().toLowerCase();
        const nodeKey = String(node.data?.node_key || '').trim().toLowerCase();
        const keywords = (node.data?.trigger_keywords || []).map(k => String(k).trim().toLowerCase());
 
        // B. Direct Label Match (e.g. Button click text "Daily Horoscope" matches child node label "Daily Horoscope")
        if (nodeLabel === cleanInput || cleanInput.includes(nodeLabel) || nodeLabel.includes(cleanInput)) {
          matchedNode = node;
          break;
        }
 
        // C. Node Key Match (e.g. Button ID/text matches key "daily_horoscope" or "janam_kundli")
        if (nodeKey === cleanInput || cleanInput.includes(nodeKey) || nodeKey.includes(cleanInput)) {
          matchedNode = node;
          break;
        }
 
        // D. Trigger Keywords Match
        if (keywords.length > 0 && keywords.some(k => cleanInput.includes(k) || k.includes(cleanInput))) {
          matchedNode = node;
          break;
        }
      }
 
      // 2.5. Fallback: Global Keyword Scan (scan all nodes in the flow if no child matched)
      if (!matchedNode) {
        for (const node of nodes) {
          if (node.data?.is_root || node.data?.is_fallback) continue;
          
          const keywords = (node.data?.trigger_keywords || []).map(k => String(k).trim().toLowerCase());
          const nodeKey = String(node.data?.node_key || '').trim().toLowerCase();
          const nodeLabel = String(node.data?.label || '').trim().toLowerCase();
          
          if (keywords.length > 0 && keywords.some(k => cleanInput.includes(k) || k.includes(cleanInput))) {
            matchedNode = node;
            break;
          }
          if (nodeKey === cleanInput || nodeLabel === cleanInput) {
            matchedNode = node;
            break;
          }
        }
      }
 
      // 3. Fallback: Check global triggers / greetings to restart back to root welcome menu
      if (!matchedNode) {
        const isRestartGreeting = ['hi', 'hello', 'start', 'menu', 'namaste'].some(k => cleanInput.includes(k));
        if (isRestartGreeting) {
          const rootNode = nodes.find(n => n.data?.is_root === 1 || n.data?.is_root === true || n.type === 'root');
          if (rootNode) {
            matchedNode = rootNode;
          }
        }
      }
 
      // 4. Fallback: Find fallback node if no match is found
      if (!matchedNode) {
        matchedNode = nodes.find(n => n.data?.is_fallback === 1 || n.data?.is_fallback === true || n.type === 'fallback');
      }
 
      if (matchedNode) {
        let finalNode = matchedNode;
        const passiveTypes = ['root', 'text', 'image', 'delay', 'payment', 'condition', 'ai', 'catalog'];
        
        const traverse = (node) => {
          const currentNodeType = node.type || node.data?.node_type || 'text';
          if (passiveTypes.includes(currentNodeType) && !isInteractiveNode(node)) {
            const childEdges = edges.filter(e => String(e.source) === String(node.id));
            const childNodes = childEdges.map(edge => nodes.find(n => String(n.id) === String(edge.target))).filter(Boolean);
            
            const unconditionalChild = childNodes.find(child => {
              const keywords = child.data?.trigger_keywords || [];
              const buttonIds = child.data?.trigger_button_ids || [];
              return keywords.length === 0 && buttonIds.length === 0;
            });
            
            if (unconditionalChild) {
              finalNode = unconditionalChild;
              traverse(unconditionalChild);
            }
          }
        };
        
        traverse(matchedNode);
        setCurrentNodeId(finalNode.id);
        
        const botMsgs = getOutboundMessagesForNode(matchedNode);
        enqueueOutboundMessages(botMsgs);
      } else {
        // Global default fallback message
        enqueueOutboundMessages([{
          id: 'bot-fallback-' + Date.now(),
          direction: 'outbound',
          message_type: 'text',
          message_content: { body: flow?.fallback_message || 'Sorry, I did not understand. Please try typing Hi or Menu.' },
          created_at: new Date().toISOString()
        }]);
      }
    }, 450);
  };

  const handleSendText = (text) => {
    if (!text.trim()) return;

    const newMsg = {
      id: 'user-' + Date.now(),
      direction: 'inbound',
      message_type: 'text',
      message_content: { body: text },
      created_at: new Date().toISOString()
    };

    setMessages(prev => [...prev, newMsg]);
    setInputText('');
    handleBotResponse(text);
  };

  const handleSendButton = (btnText, btnId) => {
    const newMsg = {
      id: 'user-btn-' + Date.now(),
      direction: 'inbound',
      message_type: 'text',
      message_content: { body: btnText },
      created_at: new Date().toISOString()
    };

    setMessages(prev => [...prev, newMsg]);
    handleBotResponse(btnText, btnId);
  };

  return (
    <div
      className="flex flex-col h-full bg-white border-l border-slate-200 overflow-hidden flex-shrink-0 animate-slide-in"
      style={{ width: 320, fontFamily: 'Plus Jakarta Sans, sans-serif' }}
    >
      {/* Phone frame top bar */}
      <div
        className="flex items-center justify-between px-3 py-1.5 text-white flex-shrink-0"
        style={{ background: '#075E54' }}
      >
        <div className="flex items-center gap-1 text-[10px] font-600">
          <Signal size={10} />
          <Wifi size={10} />
          <Battery size={11} />
        </div>
        <span className="text-[10px] font-600 text-green-200">10:00 AM</span>
      </div>

      {/* WA header */}
      <div
        className="flex items-center gap-2.5 px-3 py-2.5 border-b flex-shrink-0"
        style={{ background: '#075E54' }}
      >
        <div className="w-8.5 h-8.5 rounded-full bg-emerald-400 flex items-center justify-center flex-shrink-0 text-white font-700 text-[13px] border border-white/20">
          {(flowName || 'B')[0].toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-700 text-white leading-none truncate">{flowName || 'Bot Simulator'}</p>
          <p className="text-[10px] text-green-200 mt-1">Online</p>
        </div>
        <button onClick={onClose} className="text-green-200 hover:text-white p-1 rounded-full hover:bg-white/10 transition-colors cursor-pointer">
          <X size={16} />
        </button>
      </div>

      {/* Chat area */}
      <div
        className="flex-1 overflow-y-auto px-3.5 py-4 custom-scrollbar flex flex-col"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23128C7E' fill-opacity='0.04'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          backgroundColor: '#efeae2',
        }}
      >
        <div className="flex-1">
          {messages.map((msg) => (
            <WaBubble key={msg.id} message={msg} onButtonClick={handleSendButton} />
          ))}
          {isTyping && (
            <div className="flex justify-start mb-2.5 animate-pulse">
              <div className="bg-white rounded-2xl rounded-tl-sm px-4 py-2.5 shadow-sm text-[12px] font-600 text-slate-400 flex items-center gap-1">
                <span>typing</span>
                <span className="animate-bounce">.</span>
                <span className="animate-bounce delay-75">.</span>
                <span className="animate-bounce delay-150">.</span>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>
      </div>

      {/* Input bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendText(inputText);
        }}
        className="flex items-center gap-2 px-3 py-2.5 border-t flex-shrink-0"
        style={{ background: '#f0f2f5' }}
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          className="flex-1 bg-white rounded-full px-4 py-2 text-[12px] text-slate-800 border border-slate-200 outline-none focus:border-emerald-500 transition-colors"
          placeholder="Type a message..."
        />
        <button
          type="submit"
          className="w-8.5 h-8.5 rounded-full flex items-center justify-center flex-shrink-0 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
          style={{ background: '#075E54' }}
        >
          <Send size={13} color="#fff" />
        </button>
      </form>

      {/* Preview label */}
      <div className="px-3 py-2 border-t border-slate-200 bg-emerald-50">
        <p className="text-[10px] text-emerald-700 font-700 text-center uppercase tracking-wider flex items-center justify-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
          Live Interactive Simulator
        </p>
      </div>
    </div>
  );
};

export default WhatsAppPreview;
