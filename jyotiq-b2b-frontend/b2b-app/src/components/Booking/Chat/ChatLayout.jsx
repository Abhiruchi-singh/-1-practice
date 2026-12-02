import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  MoreVertical, 
  Phone, 
  Video as VideoIcon, 
  Info,
  Circle,
  MessageSquare,
  ChevronLeft,
  X,
  Filter,
  Plus,
  Loader2
} from 'lucide-react';
import chatService from '../../../services/chatService';
import MessageBubble from './MessageBubble';
import ChatInput from './ChatInput';
import { getAuthItem } from '../../../utils/authSessionStorage.js';

const ChatLayout = () => {
  // State
  const [contacts, setContacts] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [contactPageIndex, setContactPageIndex] = useState(1);
  const [hasMoreContacts, setHasMoreContacts] = useState(true);
  const [showContactInfo, setShowContactInfo] = useState(false);
  
  // Message Pagination & Cache
  const [messagePageIndex, setMessagePageIndex] = useState(1);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);
  const messageCache = useRef(new Map()); // id -> { messages, pageIndex, hasMore }
  
  // Refs for scroll management
  const messagesEndRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const contactsContainerRef = useRef(null);
  const previousScrollHeightRef = useRef(0);

  // Initial Contacts Load
  useEffect(() => {
    const userStr = getAuthItem("user");
    if (!userStr) {
      console.error("❌ ChatLayout: No user data found in session storage. Authentication will fail.");
    } else {
      const user = JSON.parse(userStr);
      if (!user.prmoto_access_token || !user.prmoto_id) {
         console.warn("⚠️ ChatLayout: Missing prmoto_access_token or prmoto_id in user object.", user);
      }
    }
    loadContacts(1);
  }, []);

  // WebSocket Setup (Placeholder for socket.io-client)
  useEffect(() => {
    // This is where you'd connect to your socket server
    // const socket = io(SOCKET_URL);
    // socket.emit('join', 'new_conversation');
    
    // socket.on('global_message', (data) => {
    //   handleGlobalMessage(data);
    // });

    // socket.on('active_message', (data) => {
    //   handleActiveMessage(data);
    // });

    // return () => socket.disconnect();
    
    // Mocking real-time behavior for demonstration if needed
  }, [activeChat]);

  const handleGlobalMessage = (data) => {
    const cid = data.contact_id || data.contactId;
    if (!cid) return;

    setContacts(prev => {
      const idx = prev.findIndex(c => c.id === cid);
      if (idx > -1) {
        const updated = [...prev];
        const [contact] = updated.splice(idx, 1);
        contact.last_conversation = data.message || data.content || "";
        contact.timestamp = data.timestamp || new Date().toISOString();
        if (!activeChat || activeChat.id !== contact.id) {
          contact.unread_count = (contact.unread_count || 0) + 1;
        }
        return [contact, ...updated];
      } else {
        loadContacts(1);
        return prev;
      }
    });

    if (activeChat && cid === activeChat.id) {
       setMessages(prev => [...prev, normalizeMessage(data)]);
       scrollToBottom();
    }
  };

  const getSnippetContent = (text) => {
    if (!text) return 'No entries found';
    if (typeof text !== 'string') return text;
    if (text.startsWith('http')) {
       const urlPart = text.split('?')[0];
       const extension = urlPart.split('.').pop().toLowerCase();
       if (['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(extension)) return '📷 Image';
       if (['pdf', 'doc', 'docx', 'xls', 'xlsx', 'txt'].includes(extension)) return '📄 Document';
       if (['mp4', 'mov', 'avi', 'mkv'].includes(extension)) return '🎥 Video';
       if (['mp3', 'wav', 'ogg'].includes(extension)) return '🎵 Audio';
       return '🔗 Attachment';
    }
    return text;
  };

  const normalizeContact = (contact) => ({
    ...contact,
    id: contact?.contact_id || contact?.contactId || contact?.id || contact?.mobile,
    name: contact?.contact_name || contact?.name || "Unnamed",
    mobile: contact?.contact_number || contact?.mobile || "",
    email: contact?.contact_email || contact?.email || "Not provided",
    gender: contact?.gender || "Not specified",
    tags: Array.isArray(contact?.tags) ? contact.tags : (typeof contact?.tags === 'string' ? (contact.tags.startsWith('[') ? JSON.parse(contact.tags) : contact.tags.split(',').map(t => t.trim())) : []),
    last_conversation: contact?.last_conversation || contact?.last_message || contact?.message || "",
    unread_count: parseInt(contact?.unread_count || contact?.unreadCount || 0),
    timestamp: contact?.timestamp || contact?.datetime || contact?.created_at || contact?.updated_at || null
  });

  const loadContacts = async (page = 1) => {
    try {
      if (page === 1) setLoading(true);
      const data = await chatService.fetchContacts(page);
      
      const success = data?.success === true || data?.responseCode === '00' || Array.isArray(data?.contacts);
      if (success) {
        let newContactsRaw = data?.contacts || data?.data || data?.response?.data || [];
        if (!Array.isArray(newContactsRaw) && typeof newContactsRaw === 'object') {
           newContactsRaw = newContactsRaw.contacts || newContactsRaw.data || [];
        }

        const normalized = newContactsRaw.map(normalizeContact);
        setContacts(prev => page === 1 ? normalized : [...prev, ...normalized]);
        setHasMoreContacts(normalized.length >= 20); 
        setContactPageIndex(page);
      }
    } catch (error) {
      console.error("❌ ChatLayout: Contacts load error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleContactScroll = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.target;
    if (scrollHeight - scrollTop <= clientHeight + 50 && !loading && hasMoreContacts) {
      loadContacts(contactPageIndex + 1);
    }
  };

  // Switch Chat Logic
  const handleSelectContact = async (contact) => {
    if (activeChat) {
      messageCache.current.set(activeChat.id, {
        messages,
        pageIndex: messagePageIndex,
        hasMore: hasMoreMessages
      });
    }

    // Locally reset unread count
    setContacts(prev => prev.map(c => 
      c.id === contact.id ? { ...c, unread_count: 0 } : c
    ));

    setMessages([]);
    setActiveChat(contact);
    setShowContactInfo(false);
    
    if (messageCache.current.has(contact.id)) {
      const cached = messageCache.current.get(contact.id);
      setMessages(cached.messages);
      setMessagePageIndex(cached.pageIndex);
      setHasMoreMessages(cached.hasMore);
      scrollToBottom();
    } else {
      // Use mobile number as primary identifier for WhatsApp history API
      loadMessages(contact.mobile || contact.id, 1, true);
    }
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    try {
      const date = new Date(timestamp);
      return isNaN(date.getTime()) ? '' : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '';
    }
  };

  // Trigger server-side search if contact isn't found in current state
  useEffect(() => {
    const handler = setTimeout(() => {
      if (searchQuery) {
        const foundLocally = contacts.some(c => 
          c.name?.toLowerCase().includes(searchQuery.toLowerCase())
        );
        if (!foundLocally && hasMoreContacts) {
          console.log("Triggering server-side search for:", searchQuery);
        }
      }
    }, 500);
    return () => clearTimeout(handler);
  }, [searchQuery, contacts, hasMoreContacts]);

  const normalizeMessage = (msg) => {
    let rawContent = msg?.content || msg?.message || msg?.text || msg?.msg || msg?.last_conversation || msg?.body || "";
    
    // If content is an object (e.g. Template Object), extract readable string
    let content = rawContent;
    let buttons = [];

    const decodeHtmlEntities = (text) => {
      if (typeof text !== 'string') return text;
      return text.replace(/&#(\d+);/g, (match, dec) => String.fromCharCode(dec));
    };

    if (typeof rawContent === 'object' && rawContent !== null) {
      const bodyComp = rawContent.components?.find(c => c.type === 'BODY');
      let bodyText = bodyComp?.text || rawContent.name || rawContent.text || "";
      
      // Inject variables into {{1}}, {{2}}...
      if (bodyComp?.parameters) {
        bodyComp.parameters.forEach((param, idx) => {
          const val = param.text || param.payload || "";
          bodyText = bodyText.replace(`{{${idx + 1}}}`, val);
        });
      }
      
      content = decodeHtmlEntities(bodyText);

      // Extract Buttons
      const buttonComp = rawContent.components?.find(c => c.type === 'BUTTONS');
      if (buttonComp?.buttons) {
        buttons = buttonComp.buttons.map(b => b.text || b.url || "Action");
      }

      // Extract Header Assets (Images/Videos in Templates)
      const headerComp = rawContent.components?.find(c => c.type === 'HEADER');
      if (headerComp?.format === 'IMAGE' || headerComp?.format === 'VIDEO') {
        const param = headerComp.parameters?.[0];
        const assetUrl = param?.image?.link || param?.video?.link || param?.file?.link || param?.document?.link;
        if (assetUrl) {
           msg.url = assetUrl; // Inject for MessageBubble rendering
        }
      }
    } else if (typeof rawContent === 'string') {
      content = decodeHtmlEntities(rawContent);
    }
    
    // Technical Protocol: sender === "1" is Outgoing
    const fromMe = String(msg?.sender) === "1" || 
                   msg?.fromMe === true || 
                   msg?.sent_by_me === true || 
                   msg?.is_mine === true ||
                   msg?.direction === 'outbound' || 
                   msg?.direction === 'out' ||
                   msg?.is_sent === true;
                   
    const type = msg?.message_type || msg?.media_type || msg?.msg_type || msg?.type || (content?.startsWith('http') ? 'media' : 'text');
    
    return {
      ...msg,
      id: msg?.id || msg?.message_id || msg?.messageId || Math.random(),
      content,
      fromMe,
      url: msg?.url || (['image', 'video', 'media', 'audio', 'voice'].includes(type) ? content : null),
      timestamp: msg?.datetime || msg?.timestamp || msg?.created_at || new Date().toISOString(),
      type,
      buttons,
      reply_to: msg?.reply_to || null,
      order_id: msg?.order_id || msg?.orderId || null,
      status: msg?.status || 'delivered'
    };
  };

  const loadMessages = async (contactId, page = 1, scrollToBottomAfter = false) => {
    try {
      setLoadingMessages(true);
      if (scrollContainerRef.current && page > 1) {
        previousScrollHeightRef.current = scrollContainerRef.current.scrollHeight;
      }

      console.log(`🚀 ChatLayout: Fetching messages for ${contactId}, Page ${page}`);
      const data = await chatService.fetchMessages(contactId, page);
      console.log('📥 Raw Messages Response:', data);
      
      const success = data?.success === true || 
                      data?.responseCode === '00' || 
                      Array.isArray(data?.messages) || 
                      Array.isArray(data?.data) ||
                      Array.isArray(data?.response) ||
                      (data?.response?.data && Array.isArray(data.response.data));
      
      if (success) {
        let newMessagesRaw = data?.messages || data?.data || data?.response?.data || data?.response || data?.conversations || [];
        
        if (!Array.isArray(newMessagesRaw) && typeof newMessagesRaw === 'object') {
          newMessagesRaw = newMessagesRaw.messages || newMessagesRaw.data || newMessagesRaw.response || newMessagesRaw.conversations || [];
        }

        if (!Array.isArray(newMessagesRaw)) {
          console.error("❌ Failed to find message array in response", data);
          setHasMoreMessages(false);
          return;
        }

        const normalized = [...newMessagesRaw].reverse().map(normalizeMessage);
        
        console.log(`✅ Success: Processed ${normalized.length} messages`);
        if (normalized.length > 0) console.log('👤 First Message Sample:', normalized[0]);

        setMessages(prev => page === 1 ? normalized : [...normalized, ...prev]);
        setHasMoreMessages(normalized.length > 0); 
        setMessagePageIndex(page);

        if (page > 1 && scrollContainerRef.current) {
          setTimeout(() => {
            const newHeight = scrollContainerRef.current.scrollHeight;
            scrollContainerRef.current.scrollTop = newHeight - previousScrollHeightRef.current;
          }, 0);
        } else if (scrollToBottomAfter) {
          scrollToBottom();
        }
      } else {
        console.warn('⚠️ API reported failure or unexpected structure', data);
        setHasMoreMessages(false);
      }
    } catch (error) {
      console.error("❌ ChatLayout: Critical Message Load Error:", error);
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleMessageScroll = (e) => {
    const { scrollTop } = e.target;
    if (scrollTop === 0 && !loadingMessages && hasMoreMessages && activeChat) {
      loadMessages(activeChat.id, messagePageIndex + 1);
    }
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const onSendMessage = async (text) => {
    if (!activeChat) return;

    const tempMessage = {
      id: Date.now(),
      content: text,
      type: 'text',
      fromMe: true,
      timestamp: new Date().toISOString(),
      status: 'sending'
    };
    setMessages(prev => [...prev, tempMessage]);
    scrollToBottom();

    try {
      const res = await chatService.sendTextMessage(activeChat.id, text);
      if (res.success) {
        // Move contact to top and update snippet
        setContacts(prev => {
           const updated = [...prev];
           const idx = updated.findIndex(c => c.id === activeChat.id);
           if (idx > -1) {
             const [contact] = updated.splice(idx, 1);
             contact.last_conversation = text;
             contact.timestamp = new Date().toISOString();
             return [contact, ...updated];
           }
           return prev;
        });
      }
    } catch (error) {
      console.error("Send failed:", error);
    }
  };

  const [mediaPreview, setMediaPreview] = useState(null);

  const onSendMedia = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      setMediaPreview({
        file,
        url: reader.result,
        type: file.type.startsWith('image') ? 'image' : 'document'
      });
    };
    reader.readAsDataURL(file);
  };

  const handleConfirmMedia = async () => {
    if (!mediaPreview) return;
    const { url, type } = mediaPreview;
    
    const localMsg = normalizeMessage({
      sender: "1",
      message_type: type,
      content: url,
      timestamp: new Date().toISOString()
    });
    
    setMessages(prev => [...prev, localMsg]);
    setMediaPreview(null);
    scrollToBottom();
  };

  const filteredContacts = useMemo(() => {
    return contacts.filter(c => 
      c.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
      c.mobile?.includes(searchQuery)
    );
  }, [contacts, searchQuery]);

  return (
    <div className="flex h-full overflow-hidden bg-white font-sans">
      {/* Sidebar - Inbox */}
      <div className="w-80 bg-white border-r border-slate-50 flex flex-col relative z-20 shadow-sm">
        {/* Header */}
        <div className="p-6 pb-2">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight leading-none mb-1">Inbox</h1>
              <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">Secure Channels</p>
            </div>
            <div className="flex gap-1.5">
              <button className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all">
                <Plus size={16} strokeWidth={2.5} />
              </button>
              <button className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all">
                <Filter size={16} strokeWidth={2.5} />
              </button>
            </div>
          </div>
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-500 transition-colors" size={14} />
            <input 
              type="text" 
              placeholder="Search conversations..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-50/50 border border-slate-100 rounded-2xl text-[11px] font-bold focus:bg-white focus:ring-4 ring-blue-500/5 focus:border-blue-500 transition-all outline-none placeholder:text-slate-300"
            />
          </div>
        </div>

        {/* Contacts List */}
        <div 
          ref={contactsContainerRef}
          onScroll={handleContactScroll}
          className="flex-1 overflow-y-auto custom-scrollbar px-3 pt-4"
        >
          {filteredContacts.length > 0 ? (
            filteredContacts.map(contact => (
              <div 
                key={contact.id}
                onClick={() => handleSelectContact(contact)}
                className={`flex items-center gap-3 p-3 mb-1 cursor-pointer transition-all rounded-2xl group relative ${
                  activeChat?.id === contact.id 
                    ? 'bg-slate-50 shadow-sm' 
                    : 'hover:bg-slate-50/50'
                }`}
              >
                {activeChat?.id === contact.id && (
                  <motion.div 
                    layoutId="active-pill"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-8 bg-blue-600 rounded-r-full z-10"
                  />
                )}
                <div className="relative flex-shrink-0 ml-1">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs transition-all ${
                    activeChat?.id === contact.id 
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-200' 
                      : 'bg-blue-50 text-blue-600 border border-blue-100/50'
                  }`}>
                    {contact.name?.charAt(0) || <Circle size={14} />}
                  </div>
                  {contact.unread_count > 0 && (
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 border-2 border-white rounded-full flex items-center justify-center z-20">
                       <span className="text-[8px] font-black text-white">{contact.unread_count}</span>
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start mb-0.5">
                    <h3 className={`text-[13.5px] truncate transition-colors ${activeChat?.id === contact.id ? 'font-semibold text-slate-900' : 'font-medium text-slate-700'}`}>
                      {contact.name}
                    </h3>
                    <span className={`text-[9px] uppercase tracking-tight whitespace-nowrap opacity-60 font-black ${activeChat?.id === contact.id ? 'text-blue-600' : 'text-slate-400'}`}>
                      {formatTime(contact.timestamp)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <p className={`text-[11px] truncate mr-2 font-medium ${activeChat?.id === contact.id ? 'text-slate-500' : 'text-slate-400'}`}>
                      {getSnippetContent(contact.last_conversation)}
                    </p>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center h-full p-8 text-center opacity-40">
              <div className="w-16 h-16 bg-slate-50 rounded-[2rem] flex items-center justify-center text-slate-300 mb-4">
                <MessageSquare size={32} />
              </div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-relaxed">No secure exchanges discovered</p>
            </div>
          )}
          {loading && (
            <div className="p-6 text-center">
              <Loader2 size={24} className="animate-spin text-blue-600 mx-auto opacity-30" />
            </div>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-white relative overflow-hidden h-full">
        {activeChat ? (
          <div className="flex-1 flex h-full">
            <div className="flex-1 flex flex-col min-w-0 bg-slate-50/30 relative">
              {/* Media Preview Overlay */}
              <AnimatePresence>
                {mediaPreview && (
                  <motion.div 
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 50 }}
                    className="absolute inset-x-0 bottom-[110px] z-40 px-8"
                  >
                    <div className="bg-white/80 backdrop-blur-xl border border-slate-100 rounded-[2rem] p-6 shadow-2xl flex items-center gap-6">
                       {mediaPreview.type === 'image' ? (
                         <img src={mediaPreview.url} className="w-24 h-24 object-cover rounded-2xl shadow-lg border-2 border-white" />
                       ) : (
                         <div className="w-24 h-24 bg-blue-50 rounded-2xl flex items-center justify-center text-[#2D5BFF]">
                            <FileText size={32} />
                         </div>
                       )}
                       <div className="flex-1">
                          <h4 className="text-sm font-black text-slate-900 mb-1 uppercase tracking-tight">System Attachment</h4>
                          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest leading-none mb-3">Confirm resource node deployment</p>
                          <div className="flex gap-2">
                             <button onClick={handleConfirmMedia} className="bg-[#2D5BFF] text-white px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-blue-500/20">Send Node</button>
                             <button onClick={() => setMediaPreview(null)} className="px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:bg-slate-50">Discard</button>
                          </div>
                       </div>
                       <button onClick={() => setMediaPreview(null)} className="p-2 text-slate-300 hover:text-red-500 transition-all"><X size={20} /></button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Chat Header */}
              <div className="h-[60px] px-6 bg-white/80 backdrop-blur-md border-b border-slate-100 flex items-center justify-between sticky top-0 z-20">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-[#2D5BFF] font-black text-sm border border-blue-100 shadow-sm shadow-blue-500/5">
                    {activeChat.name?.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-[14px] font-black text-slate-900 leading-tight tracking-tight">{activeChat.name}</h3>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button className="p-2.5 text-slate-400 hover:text-[#2D5BFF] hover:bg-blue-50 rounded-xl transition-all">
                    <Phone size={16} strokeWidth={2.5}/>
                  </button>
                  <button className="p-2.5 text-slate-400 hover:text-[#2D5BFF] hover:bg-blue-50 rounded-xl transition-all">
                    <VideoIcon size={18} strokeWidth={2.5}/>
                  </button>
                  <div className="w-[1.5px] h-6 bg-slate-100 mx-2"></div>
                  <button 
                    onClick={() => setShowContactInfo(!showContactInfo)}
                    className={`p-2.5 rounded-xl transition-all ${showContactInfo ? 'bg-[#2D5BFF] text-white shadow-xl shadow-blue-500/30' : 'text-slate-400 hover:text-[#2D5BFF] hover:bg-blue-50'}`}
                  >
                    <MoreVertical size={16} strokeWidth={2.5}/>
                  </button>
                </div>
              </div>

              {/* Messages Area */}
              <div 
                ref={scrollContainerRef}
                onScroll={handleMessageScroll}
                className="flex-1 overflow-y-auto p-8 flex flex-col custom-scrollbar relative"
                style={{ height: 'calc(100vh - 40px)' }}
              >
                {loadingMessages && messagePageIndex === 1 ? (
                  <div className="flex-1 flex items-center justify-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Synchronizing secure history...</p>
                    </div>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center">
                    <div className="max-w-[280px] text-center bg-white p-8 rounded-[2rem] shadow-2xl shadow-blue-500/5 border border-slate-50">
                       <div className="w-16 h-16 bg-blue-50 text-[#2D5BFF] rounded-2xl flex items-center justify-center mx-auto mb-6">
                         <MessageSquare size={32} />
                       </div>
                       <h3 className="text-base font-black text-slate-900 mb-2">No history</h3>
                       <p className="text-[11px] text-slate-500 font-medium leading-relaxed mb-6">Send a secure message or deploy a template to start this exchange.</p>
                       <button className="bg-[#2D5BFF] text-white px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-blue-500/20 hover:scale-105 transition-all">
                          Start Conversation
                       </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {loadingMessages && messagePageIndex > 1 && (
                      <div className="py-4 text-center">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest animate-pulse">Loading previous chats...</span>
                      </div>
                    )}
                    
                    <AnimatePresence initial={false}>
                      {messages.map((msg, index) => (
                        <motion.div
                          key={msg.id || index}
                          initial={{ opacity: 0, y: 10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ duration: 0.2 }}
                        >
                          <MessageBubble message={msg} fromMe={msg.fromMe} />
                        </motion.div>
                      ))}
                    </AnimatePresence>
                    <div ref={messagesEndRef} />
                  </>
                )}
              </div>

              {/* Input Area */}
              <ChatInput onSendMessage={onSendMessage} onSendMedia={onSendMedia} />
            </div>

            {/* Contact Information Sidebar */}
            <AnimatePresence>
              {showContactInfo && (
                <motion.div
                  initial={{ x: 340, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: 340, opacity: 0 }}
                  transition={{ type: 'spring', damping: 25, stiffness: 120 }}
                  className="w-[340px] h-full bg-white border-l border-slate-100 flex flex-col z-30 shadow-2xl"
                >
                   <div className="h-[68px] px-6 border-b border-slate-100 flex items-center justify-between bg-white">
                     <h2 className="text-[14px] font-black text-slate-900 uppercase tracking-[0.05em]">Profile Information</h2>
                     <button 
                      onClick={() => setShowContactInfo(false)}
                      className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                     >
                       <X size={18} strokeWidth={3} />
                     </button>
                   </div>
                   
                   <div className="flex-1 overflow-y-auto custom-scrollbar p-10">
                     <div className="flex flex-col items-center mb-12 text-center">
                        <div className="w-20 h-20 rounded-[2rem] bg-slate-50 flex items-center justify-center text-[#2D5BFF] text-2xl font-black mb-6 border border-slate-100 shadow-sm">
                          {activeChat.name?.charAt(0)}
                        </div>
                        <h3 className="text-[20px] font-black text-slate-900 tracking-tight leading-none mb-2">{activeChat.name}</h3>
                        <span className="px-3 py-1 bg-blue-50 text-[#2D5BFF] rounded-lg text-[9px] font-black uppercase tracking-widest">{activeChat.gender || 'Unknown'}</span>
                     </div>

                     <div className="space-y-10">
                        <section className="space-y-6">
                           <div className="flex items-start gap-4">
                             <div className="p-2.5 bg-slate-50 rounded-xl text-slate-300 mt-1">
                               <Phone size={14} strokeWidth={3} />
                             </div>
                             <div>
                               <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">Mobile Node</label>
                               <p className="text-[13px] font-bold text-slate-800 tracking-tight">{activeChat.mobile || 'Unregistered'}</p>
                             </div>
                           </div>

                           <div className="flex items-start gap-4">
                             <div className="p-2.5 bg-slate-50 rounded-xl text-slate-300 mt-1">
                               <Circle size={14} strokeWidth={3} />
                             </div>
                             <div>
                               <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">Email Endpoint</label>
                               <p className="text-[13px] font-bold text-slate-800 tracking-tight">{activeChat.email || 'Not verified'}</p>
                             </div>
                           </div>
                        </section>

                        <section className="pt-8 border-t border-slate-50 space-y-4">
                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Intelligence Tags</label>
                            <div className="flex flex-wrap gap-2">
                               {activeChat.tags && activeChat.tags.length > 0 ? (
                                 activeChat.tags.map((tag, i) => (
                                   <span 
                                    key={i} 
                                    className="px-3 py-1.5 bg-blue-600/5 text-[#2D5BFF] border border-blue-600/10 rounded-xl text-[10px] font-black uppercase tracking-wider"
                                   >
                                     {tag}
                                   </span>
                                 ))
                               ) : (
                                 <p className="text-[12px] font-bold text-slate-200 uppercase tracking-widest italic">No tagging detected</p>
                               )}
                            </div>
                        </section>

                        <section className="pt-8 border-t border-slate-50 space-y-4">
                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Asset Exchange</label>
                            <div className="grid grid-cols-3 gap-2">
                               {[1,2,3,4,5,6].map(i => (
                                 <div key={i} className="aspect-square bg-slate-50 rounded-xl border border-slate-100 hover:border-blue-100 transition-all cursor-pointer overflow-hidden group">
                                    <div className="w-full h-full bg-slate-100 animate-pulse group-hover:bg-blue-50" />
                                 </div>
                               ))}
                            </div>
                        </section>
                     </div>
                   </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center bg-slate-50/20">
             <motion.div 
               initial={{ scale: 0.9, opacity: 0 }} 
               animate={{ scale: 1, opacity: 1 }}
               className="w-[440px] bg-white rounded-[3rem] shadow-2xl shadow-blue-500/5 flex flex-col items-center justify-center p-16 border border-slate-100"
             >
               <div className="w-20 h-20 bg-[#2D5BFF]/5 rounded-[2rem] flex items-center justify-center text-[#2D5BFF] mb-8 animate-pulse shadow-sm">
                <MessageSquare size={36} strokeWidth={2} />
               </div>
               <h2 className="text-2xl font-black text-slate-900 mb-3 tracking-tight">Intelligence Messaging</h2>
               <p className="text-[13px] text-slate-400 font-medium max-w-xs mb-10 leading-relaxed">
                 Select a namespace record from the sidebar to engage in secure communication and template deployment.
               </p>
               <button 
                onClick={() => setSearchQuery('')}
                className="px-10 py-4 bg-[#2D5BFF] text-white rounded-[2rem] text-[11px] font-black uppercase tracking-[0.2em] shadow-xl shadow-blue-500/20 hover:bg-blue-700 hover:-translate-y-1 transition-all"
               >
                 Activate Console
               </button>
             </motion.div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatLayout;
