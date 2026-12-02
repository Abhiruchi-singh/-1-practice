import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  GitBranch,
  MessageCircle,
  Users,
  Zap,
  BarChart3,
  Trash2,
  ArrowRight,
  Wifi,
  Calendar,
  Loader2,
  MessageSquare,
  Sparkles,
  Copy,
  Check,
  XCircle,
} from 'lucide-react';
import * as chatbotService from '../../../services/chatbotService';
import { getWhatsappNumbers } from '../../../services/marketingService';
import PageWrapper from '../../Layout/PageWrapper';
import { SubPageWrapper, StatCard, StatCardRow, Modal } from '../../ui';

// ─── MASTER AI PROMPT FOR IMPORT JSON ─────────────────────────────────────────
export const MASTER_AI_PROMPT = `You are an expert system designer and chatbot architect for the GrovIT/Prmoto WhatsApp Chatbot Builder.
Your task is to generate a valid, importable JSON representation of a visual WhatsApp chatbot flow based on the user's description.

### ⚠️ IMPORTANT ARCHITECTURAL & SCHEMA RULES

1. **How Buttons & Lists Work (CRITICAL)**:
   - **Do NOT** connect a separate "Buttons Node" or "List Node" unconditionally from another node.
   - Instead, **add the buttons or list menu response directly inside the parent node's responses array** (e.g., inside the \`root_node\`'s responses).
   - A node can contain multiple responses inside its \`"responses"\` array (e.g., first a plain text greeting, then a buttons menu).
   - Any child nodes representing the choices of those buttons must connect directly to that parent node, setting their \`parent_node_id\` to the parent's \`id\`, and their \`trigger_button_ids\` to the exact button \`id\` defined in the parent's response.

2. **No Auto-Triggering Next Node (CRITICAL)**:
   - There is no passive "auto-advance" or "auto-trigger" to another node. 
   - **Every single child node** (except the \`root\` welcome node and \`fallback\` node) **MUST have a trigger**!
   - This trigger MUST be defined inside \`trigger_button_ids\` (if matching a parent's interactive button/list item click) and/or \`trigger_keywords\` (if matching user text message inputs).
   - **Do NOT leave both arrays empty for any child node**, or that node will be unreachable and the system will trigger the Fallback Node instead.

3. **Root & Fallback Nodes**:
   - Every chatbot flow MUST have exactly one root node (\`is_root: true\`, \`node_type: "root"\`) with \`parent_node_id: null\`.
   - Every chatbot flow MUST have exactly one fallback node (\`is_fallback: true\`, \`node_type: "fallback"\`) with \`parent_node_id: null\` to handle unrecognized user messages.

4. **Keep Flows Simple & Clean**:
   - Limit flows to **4 to 8 nodes** max. Avoid deep, nested, or overly complex branching to keep the canvas clean and simple.

5. **Node IDs & Parent Linking**:
   - Use simple mock IDs for your nodes (e.g., \`"root"\`, \`"option_career"\`, \`"option_marriage"\`, \`"fallback"\`).
   - Child nodes connect to their parent using \`"parent_node_id"\`.

6. **2D Canvas Layout (\`position\`)**:
   - Every node MUST include a \`"position"\` object: \`{"x": number, "y": number}\`.
   - Start the root node at \`{"x": 300, "y": 80}\` and fallback at \`{"x": 800, "y": 80}\`.
   - Position child nodes lower vertically (add \`240px\` to \`y\` per level).
   - Space sibling nodes horizontally by at least \`320px\` to prevent overlaps on the visual canvas.

---

## 📐 Node Type Specifications & JSON Templates

### 1. Root / Start Node (\`node_type: "root"\`)
The welcome entry point of your flow. Can contain text greeting + interactive elements (buttons or lists) directly in its responses!
\`\`\`json
{
  "id": "root_node",
  "node_type": "root",
  "label": "Welcome Menu",
  "node_key": "welcome_menu",
  "trigger_keywords": ["hi", "hello", "start", "menu"],
  "trigger_button_ids": [],
  "is_root": true,
  "is_fallback": false,
  "parent_node_id": null,
  "position": { "x": 300, "y": 80 },
  "responses": [
    {
      "response_type": "text",
      "sort_order": 1,
      "response_config": {
        "body": "🙏 Welcome! How can we help you today?"
      }
    },
    {
      "response_type": "interactive_buttons",
      "sort_order": 2,
      "response_config": {
        "header": "🌟 Select an Option",
        "body": "Please choose from our services below:",
        "footer": "Tap to select",
        "buttons": [
          { "id": "btn_services", "title": "Our Services" },
          { "id": "btn_support", "title": "Live Support" }
        ]
      }
    }
  ]
}
\`\`\`

### 2. Child Text / Action Nodes (\`node_type: "text"\`)
Nodes that execute when a specific button/keyword is triggered. Sets \`trigger_button_ids\` to match the parent's button ID.
\`\`\`json
{
  "id": "services_node",
  "node_type": "text",
  "label": "Our Services",
  "node_key": "our_services",
  "trigger_keywords": ["services", "what you do"],
  "trigger_button_ids": ["btn_services"],
  "is_root": false,
  "is_fallback": false,
  "parent_node_id": "root_node",
  "position": { "x": 100, "y": 320 },
  "responses": [
    {
      "response_type": "text",
      "sort_order": 1,
      "response_config": {
        "body": "We offer premium Business Consultancy, Marketing Automation, and Astrological Guidance services."
      }
    }
  ]
}
\`\`\`

### 3. Scrollable List Menu (Inside Responses)
If you need more than 3 options, use an \`interactive_list\` response inside a node.
\`\`\`json
{
  "id": "list_menu_node",
  "node_type": "text",
  "label": "Detailed Menu",
  "node_key": "detailed_menu",
  "trigger_keywords": ["list", "more info"],
  "trigger_button_ids": [],
  "is_root": false,
  "is_fallback": false,
  "parent_node_id": "some_parent_id",
  "position": { "x": 300, "y": 320 },
  "responses": [
    {
      "response_type": "interactive_list",
      "sort_order": 1,
      "response_config": {
        "body": "Choose a category to browse:",
        "button_text": "Select Option",
        "sections": [
          {
            "title": "Category A",
            "rows": [
              { "id": "row_item_1", "title": "Option 1", "description": "Short details" },
              { "id": "row_item_2", "title": "Option 2", "description": "Short details" }
            ]
          }
        ]
      }
    }
  ]
}
\`\`\`

### 4. Image Node (\`node_type: "image"\`)
Must be triggered by a button ID or keywords from its parent!
\`\`\`json
{
  "id": "image_node",
  "node_type": "image",
  "label": "Send Brochure",
  "node_key": "send_brochure",
  "trigger_keywords": ["brochure", "image"],
  "trigger_button_ids": ["btn_brochure"],
  "is_root": false,
  "is_fallback": false,
  "parent_node_id": "services_node",
  "position": { "x": 100, "y": 560 },
  "responses": [
    {
      "response_type": "image",
      "sort_order": 1,
      "response_config": {
        "image_url": "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=600",
        "caption": "Here is our latest digital services brochure! 📄"
      }
    }
  ]
}
\`\`\`

### 5. AI Prompt Node (\`node_type: "ai"\`)
AI-powered dynamic responder node utilizing LLMs to resolve queries. Triggered by keyword/button. Note: \`responses\` array is empty.
\`\`\`json
{
  "id": "ai_oracle_node",
  "node_type": "ai",
  "label": "AI Consultant",
  "node_key": "ai_consultant",
  "trigger_keywords": ["ask ai", "question", "ai help"],
  "trigger_button_ids": ["btn_ai"],
  "is_root": false,
  "is_fallback": false,
  "parent_node_id": "root_node",
  "position": { "x": 480, "y": 320 },
  "ai_prompt": "Act as a helpful support agent. Answer customer queries with friendly, high-quality advice.",
  "ai_model": "gemini-1.5-pro",
  "ai_temperature": 0.7,
  "responses": []
}
\`\`\`

### 6. Payment Link Node (\`node_type: "payment"\`)
Issues payment links instantly. Triggered by a keyword/button. Supports dynamic variables: \`{{amount}}\`, \`{{payment_link}}\`, \`{{contact_name}}\`.
\`\`\`json
{
  "id": "payment_node",
  "node_type": "payment",
  "label": "Send Invoice",
  "node_key": "send_invoice",
  "trigger_keywords": ["pay", "checkout", "buy"],
  "trigger_button_ids": ["btn_pay"],
  "is_root": false,
  "is_fallback": false,
  "parent_node_id": "services_node",
  "position": { "x": 100, "y": 560 },
  "responses": [
    {
      "response_type": "payment_link",
      "sort_order": 1,
      "response_config": {
        "body": "Hi {{contact_name}}, please secure your order using this secure link:\n\n{{payment_link}}\n\nThank you! 🙏"
      }
    }
  ]
}
\`\`\`

### 7. Product Catalog Node (\`node_type: "catalog"\`)
\`\`\`json
{
  "id": "catalog_node",
  "node_type": "catalog",
  "label": "Products Catalog",
  "node_key": "products_catalog",
  "trigger_keywords": ["shop", "products", "catalog"],
  "trigger_button_ids": ["btn_catalog"],
  "is_root": false,
  "is_fallback": false,
  "parent_node_id": "root_node",
  "position": { "x": 480, "y": 320 },
  "catalog_id": "102948572019",
  "catalog_category": "all_items",
  "responses": []
}
\`\`\`

### 8. Human Live Handover Node (\`node_type: "handover"\`)
Instantly transfers execution to a live customer service agent.
\`\`\`json
{
  "id": "handover_node",
  "node_type": "handover",
  "label": "Live Agent Transfer",
  "node_key": "live_agent_transfer",
  "trigger_keywords": ["agent", "human", "chat with person"],
  "trigger_button_ids": ["btn_support"],
  "is_root": false,
  "is_fallback": false,
  "parent_node_id": "root_node",
  "position": { "x": 480, "y": 320 },
  "responses": [
    {
      "response_type": "text",
      "sort_order": 1,
      "response_config": {
        "body": "Connecting you to one of our live agents. Please hold on... 👤"
      }
    }
  ]
}
\`\`\`

### 9. Fallback Node (\`node_type: "fallback"\`)
Triggers automatically whenever user input fails to match any active keywords or buttons.
\`\`\`json
{
  "id": "fallback_node",
  "node_type": "fallback",
  "label": "Default Fallback",
  "node_key": "fallback",
  "trigger_keywords": [],
  "trigger_button_ids": [],
  "is_root": false,
  "is_fallback": true,
  "parent_node_id": null,
  "position": { "x": 800, "y": 80 },
  "responses": [
    {
      "response_type": "text",
      "sort_order": 1,
      "response_config": {
        "body": "Sorry, I could not quite understand that. 😔\n\nPlease select one of the menu buttons above or type *Hi* to return to the Main Menu. 🙏"
      }
    }
  ]
}
\`\`\`

---

## 🗃️ EXPECTED OUTPUT FORMAT

Your final output MUST be **exclusively valid JSON** inside a single markdown code block. Do not write normal text outside the code block.

Conform to the following structure:
\`\`\`json
{
  "flow": {
    "flow_name": "Name of the Chatbot",
    "welcome_message": "Primary entry message...",
    "fallback_message": "Standard error message..."
  },
  "nodes": [
    // Array of nodes matching the specifications above. Make sure positions are aligned on the 2D canvas and parent_node_id properties connect properly.
  ]
}
\`\`\`

---
Now, please design and write a JSON chatbot flow matching this prompt:
`;

// ─── AIPrompterModal ──────────────────────────────────────────────────────────
const AIPrompterModal = ({ open, onClose }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(MASTER_AI_PROMPT);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="AI Chatbot Prompter Tool"
      subtitle="Copy the master instructions and paste them into your favorite AI along with your ideas!"
      size="md"
      headerAccent
      footer={
        <div className="flex gap-2 w-full justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-xl border border-[#e9edef] text-[12px] font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="h-9 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:brightness-110 text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95 shadow-md shadow-blue-100"
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            {copied ? 'Copied Prompt!' : 'Copy Master Prompt'}
          </button>
        </div>
      }
    >
      <div className="p-4 space-y-3.5">
        <div className="bg-blue-50/60 border border-blue-100 rounded-xl p-3 text-[11px] leading-relaxed text-blue-800 flex items-start gap-2.5">
          <Sparkles size={16} className="text-blue-600 shrink-0 mt-0.5" />
          <div>
            <strong>How to leverage this AI Prompt tool:</strong>
            <ol className="list-decimal ml-4 mt-1 space-y-1 font-medium">
              <li>Click <strong className="text-blue-900">Copy Master Prompt</strong> below.</li>
              <li>Paste it into <strong className="text-blue-900">Gemini, Claude, or ChatGPT</strong>.</li>
              <li>Add your own chatbot idea (e.g. <i>"I want an astrological appointment booking chatbot"</i>).</li>
              <li>Copy the generated JSON code block from the AI, then import it inside any chatbot canvas!</li>
            </ol>
          </div>
        </div>

        <div className="relative rounded-xl overflow-hidden border border-slate-200 shadow-inner">
          <textarea
            readOnly
            value={MASTER_AI_PROMPT}
            className="w-full h-64 bg-slate-950 text-slate-300 font-mono text-[11px] leading-relaxed p-4.5 resize-none focus:outline-none"
          />
          <button
            onClick={handleCopy}
            className="absolute top-3 right-3 bg-white/10 hover:bg-white/20 text-white rounded-lg p-1.5 transition-all flex items-center gap-1 text-[10px] font-bold select-none cursor-pointer"
          >
            {copied ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
      </div>
    </Modal>
  );
};

// ─── Flow Status Badge ────────────────────────────────────────────────────────
const FlowStatusBadge = ({ isActive }) => (
  <span
    className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[9px] font-bold tracking-wide border transition-colors ${
      isActive
        ? 'bg-emerald-50/60 text-emerald-700 border-emerald-200'
        : 'bg-slate-50 text-slate-500 border-slate-200'
    }`}
  >
    <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-slate-400'}`} />
    {isActive ? 'Active' : 'Inactive'}
  </span>
);

// ─── Flow Card ────────────────────────────────────────────────────────────────
const FlowCard = ({ flow, onOpen, onAnalytics, onSessions, onDelete }) => {
  const createdDate = new Date(flow.created_at || Date.now()).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="bg-white rounded-xl border border-[#e9edef] hover:border-[#93c5fd] hover:shadow-[0_8px_30px_rgba(29,78,216,0.06)] transition-all p-3 flex flex-col justify-between">
      <div>
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0 shadow-sm shadow-emerald-50/55">
              <MessageCircle size={16} className="text-emerald-600" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[12.5px] font-bold text-slate-800 truncate" title={flow.flow_name}>
                {flow.flow_name}
              </h3>
              <p className="text-[9.5px] text-slate-400 mt-0.5 flex items-center gap-1">
                <Calendar size={10} className="shrink-0" />
                {createdDate}
              </p>
            </div>
          </div>
          <FlowStatusBadge isActive={flow.is_active === 1 || flow.is_active === true} />
        </div>

        {/* Minimalist Welcome Message Box */}
        <div className="mt-3 bg-[#f8fafc] rounded-lg border border-[#e9edef] p-2.5 min-h-[64px] flex flex-col justify-center">
          <span className="text-[8px] font-bold uppercase tracking-wider text-slate-400 select-none">
            Welcome Message
          </span>
          <p className="text-[11px] leading-relaxed text-slate-600 mt-1 line-clamp-2 italic">
            "{flow.welcome_message || 'No welcome message configured.'}"
          </p>
        </div>

        {/* Stats Row */}
        <div className="mt-3 flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-100 px-2.5 py-1 rounded-lg text-[10px] font-medium text-slate-600">
            <GitBranch size={11} className="text-blue-500 shrink-0" />
            <span><strong className="text-slate-800 font-semibold">{flow.node_count || 0}</strong> Nodes</span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-100 px-2.5 py-1 rounded-lg text-[10px] font-medium text-slate-600">
            <Users size={11} className="text-indigo-500 shrink-0" />
            <span><strong className="text-slate-800 font-semibold">{flow.session_count || 0}</strong> Sessions</span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-3.5 flex items-center gap-1.5 pt-2.5 border-t border-[#f0f2f5]">
        <button
          type="button"
          onClick={() => onOpen(flow.id)}
          className="flex-1 h-8 rounded-lg text-white bg-[#1d4ed8] hover:bg-[#1e40af] text-[11px] font-semibold transition-colors flex items-center justify-center gap-1"
        >
          Open Builder <ArrowRight size={11} />
        </button>
        <button
          type="button"
          onClick={() => onAnalytics(flow.id)}
          className="w-8 h-8 rounded-lg border border-[#e9edef] hover:border-[#bfdbfe] hover:bg-[#eff6ff] hover:text-[#1d4ed8] text-[#54656f] transition-colors flex items-center justify-center"
          title="Analytics"
        >
          <BarChart3 size={13} />
        </button>
        {/* <button
          type="button"
          onClick={() => onSessions(flow.id)}
          className="w-8 h-8 rounded-lg border border-[#e9edef] hover:border-[#bfdbfe] hover:bg-[#eff6ff] hover:text-[#1d4ed8] text-[#54656f] transition-colors flex items-center justify-center"
          title="Sessions"
        >
          <MessageSquare size={13} />
        </button> */}
        <button
          type="button"
          onClick={() => onDelete(flow.id)}
          className="w-8 h-8 rounded-lg border border-rose-100 text-rose-500 hover:bg-rose-50 transition-colors flex items-center justify-center"
          title="Delete flow"
        >
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
};

// ─── New Flow Modal ───────────────────────────────────────────────────────────
const NewFlowModal = ({ open, onClose, onCreate, isCreating }) => {
  const [form, setForm] = useState({
    flow_name: '',
    welcome_message: '🙏 Welcome! How can I help you today?',
    fallback_message: 'Sorry, I did not understand. Please type Hi to start. 🙏',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.flow_name.trim()) return;
    onCreate(form);
  };

  const footer = (
    <div className="flex gap-2 w-full justify-end">
      <button
        type="button"
        onClick={onClose}
        className="h-9 px-4 rounded-xl border border-slate-200 text-[12px] font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
        disabled={isCreating}
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={handleSubmit}
        className="h-9 px-4 rounded-xl bg-[#1d4ed8] text-white hover:bg-[#1e40af] text-[12px] font-semibold transition-all flex items-center justify-center gap-1.5"
        disabled={isCreating || !form.flow_name.trim()}
      >
        {isCreating && <Loader2 size={13} className="animate-spin" />}
        {isCreating ? 'Creating...' : 'Create Flow'}
      </button>
    </div>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create New Flow"
      subtitle="Set up your chatbot conversation flow"
      footer={footer}
      size="sm"
      headerAccent
    >
      <form onSubmit={handleSubmit} className="p-4 space-y-4">
        <div>
          <label className="text-[10px] font-bold text-[#667781] block mb-1.5 uppercase tracking-wider">Flow Name *</label>
          <input
            value={form.flow_name}
            onChange={e => setForm(v => ({ ...v, flow_name: e.target.value }))}
            className="w-full text-[13px] font-medium bg-[#f0f2f5] border border-transparent rounded-xl px-3 py-2.5 outline-none focus:border-[#1d4ed8] focus:bg-white transition-colors"
            placeholder="e.g. My Business Bot"
            required
            disabled={isCreating}
          />
        </div>
        <div>
          <label className="text-[10px] font-bold text-[#667781] block mb-1.5 uppercase tracking-wider">Welcome Message</label>
          <textarea
            value={form.welcome_message}
            onChange={e => setForm(v => ({ ...v, welcome_message: e.target.value }))}
            rows={3}
            className="w-full text-[12px] bg-[#f0f2f5] border border-transparent rounded-xl px-3 py-2.5 resize-none outline-none focus:border-[#1d4ed8] focus:bg-white transition-colors"
            placeholder="Welcome message sent when flow starts"
            disabled={isCreating}
          />
        </div>
        <div>
          <label className="text-[10px] font-bold text-[#667781] block mb-1.5 uppercase tracking-wider">Fallback Message</label>
          <textarea
            value={form.fallback_message}
            onChange={e => setForm(v => ({ ...v, fallback_message: e.target.value }))}
            rows={2}
            className="w-full text-[12px] bg-[#f0f2f5] border border-transparent rounded-xl px-3 py-2.5 resize-none outline-none focus:border-[#1d4ed8] focus:bg-white transition-colors"
            placeholder="Message when bot doesn't understand"
            disabled={isCreating}
          />
        </div>
      </form>
    </Modal>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────
const FlowListPage = () => {
  const navigate = useNavigate();
  const [flows, setFlows] = useState([]);
  const [whatsappNumbers, setWhatsappNumbers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [showPrompter, setShowPrompter] = useState(false);

  const fetchFlows = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await chatbotService.getFlows();
      if (res.responseCode === '00') {
        setFlows(res.data || []);
      } else if (res.responseCode === '01' || res.responseMessage?.includes('No Flows Found')) {
        setFlows([]);
      } else {
        throw new Error(res.responseMessage || 'Failed to load flows');
      }
    } catch (err) {
      console.error('Error fetching flows:', err);
      setError(err.message || 'Failed to communicate with chatbot service.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFlows();

    const fetchNumbers = async () => {
      try {
        const res = await getWhatsappNumbers();
        if (res?.responseCode === '00') {
          const numbers = res.response || res.data || [];
          setWhatsappNumbers(Array.isArray(numbers) ? numbers : []);
        }
      } catch (err) {
        console.error('Error fetching whatsapp numbers:', err);
      }
    };
    fetchNumbers();
  }, []);

  const filtered = flows.filter(f => {
    const matchSearch = (f.flow_name || '').toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || (filter === 'active' ? f.is_active === 1 : f.is_active !== 1);
    return matchSearch && matchFilter;
  });

  const totalSessions = flows.reduce((a, f) => a + (f.session_count || 0), 0);
  const activeFlows = flows.filter(f => f.is_active === 1).length;

  const handleCreate = async (formData) => {
    try {
      setIsCreating(true);
      const phone_number_id = whatsappNumbers.length > 0 
        ? whatsappNumbers[0].phone_no_id 
        : '1020569384461562';

      const res = await chatbotService.createFlow({
        phone_number_id,
        flow_name: formData.flow_name,
        welcome_message: formData.welcome_message,
        fallback_message: formData.fallback_message,
      });

      if (res.responseCode === '00') {
        setShowModal(false);
        fetchFlows();
      } else {
        alert(`Failed to create flow: [${res.responseCode}] - ${res.responseMessage}`);
      }
    } catch (err) {
      console.error('Failed to create flow:', err);
      alert(`Network error when calling createFlow API: ${err.message}`);
    } finally {
      setIsCreating(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this flow? This cannot be undone.')) {
      try {
        const res = await chatbotService.deleteFlow(id);
        if (res.responseCode === '00') {
          fetchFlows();
        } else {
          alert(`Failed to delete flow: ${res.responseMessage}`);
        }
      } catch (err) {
        console.error('Failed to delete flow:', err);
        alert('Network error when deleting flow.');
      }
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-[#f0f2f5]">
        <div className="text-center space-y-3">
          <Loader2 size={36} className="text-[#1d4ed8] animate-spin mx-auto" />
          <p className="text-[13px] font-semibold text-slate-500">Loading your chatbots ...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center bg-[#f0f2f5] px-6">
        <div className="text-center max-w-sm space-y-4 bg-white p-6 rounded-2xl border border-[#e9edef] shadow-sm">
          <div className="w-11 h-11 rounded-full bg-rose-50 flex items-center justify-center text-rose-500 mx-auto">
            <XCircle size={22} />
          </div>
          <div>
            <h3 className="text-[14px] font-semibold text-[#111b21]">Connection Error</h3>
            <p className="text-[12px] text-[#667781] mt-1.5">{error}</p>
          </div>
          <button
            onClick={fetchFlows}
            className="w-full h-9 bg-[#1d4ed8] hover:bg-[#1e40af] text-white rounded-xl text-[11px] font-semibold transition-colors"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <PageWrapper
      title="Chatbots"
      subtitle="Manage and build your WhatsApp chatbot conversations"
      icon={GitBranch}
      searchQuery={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search flows..."
      contentClass="overflow-hidden"
      headerRight={
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="h-9 px-3.5 rounded-full bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-[12px] font-semibold transition-colors flex items-center gap-1.5 shrink-0"
        >
          <Plus size={14} />
          <span>New Flow</span>
        </button>
      }
    >
      <SubPageWrapper>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex bg-white border border-[#e9edef] rounded-full p-0.5 shadow-sm shrink-0">
            {['all', 'active', 'inactive'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold capitalize transition-all ${
                  filter === f
                    ? 'bg-[#1d4ed8] text-white shadow-sm'
                    : 'text-[#667781] hover:text-[#111b21] hover:bg-[#f0f2f5]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowPrompter(true)}
            className="h-9 px-3.5 rounded-full border border-[#e9edef] bg-white hover:border-[#bfdbfe] hover:bg-[#eff6ff] hover:text-[#1d4ed8] text-[#54656f] text-[12px] font-semibold transition-colors flex items-center gap-1.5 shrink-0"
          >
            <Sparkles size={14} className="text-blue-600" />
            <span>AI Prompter</span>
          </button>
        </div>

        {/* Stat cards */}
        <StatCardRow columns={3}>
          <StatCard embedded icon={GitBranch} label="Total Chatbots" value={flows.length} accent="brand" />
          <StatCard embedded icon={Zap} label="Active Chatbots" value={activeFlows} accent="sky" />
          <StatCard embedded icon={Users} label="Total Sessions" value={totalSessions} accent="amber" />
        </StatCardRow>

        {/* Space wrapper instead of custom row */}
        <div className="h-4" />

        {/* Flow grid */}
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            <AnimatePresence mode="popLayout">
              {filtered.map(flow => (
                <FlowCard
                  key={flow.id}
                  flow={flow}
                  onOpen={(id) => navigate(`/dashboard/chatbot/builder/${id}`)}
                  onAnalytics={(id) => navigate(`/dashboard/chatbot/analytics/${id}`)}
                  onSessions={(id) => navigate(`/dashboard/chatbot/sessions/${id}`)}
                  onDelete={handleDelete}
                />
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-dashed border-[#d1d7db] py-16 flex flex-col items-center justify-center text-center px-4">
            <div className="w-11 h-11 bg-[#f0f2f5] rounded-xl flex items-center justify-center text-[#8696a0] mb-3">
              <GitBranch size={20} />
            </div>
            <p className="text-[#111b21] text-[13px] font-semibold">No flows found</p>
            <p className="text-[11px] text-[#667781] mt-1 max-w-xs">
              {search ? 'Try a different search term or filter.' : 'Create your first WhatsApp chatbot flow to get started.'}
            </p>
            {!search && (
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="mt-4 h-9 px-4 rounded-full bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-[11px] font-semibold transition-colors"
              >
                Create First Flow
              </button>
            )}
          </div>
        )}
      </SubPageWrapper>

      {showModal && (
        <NewFlowModal
          open={showModal}
          onClose={() => setShowModal(false)}
          onCreate={handleCreate}
          isCreating={isCreating}
        />
      )}

      {showPrompter && (
        <AIPrompterModal
          open={showPrompter}
          onClose={() => setShowPrompter(false)}
        />
      )}
    </PageWrapper>
  );
};

export default FlowListPage;
