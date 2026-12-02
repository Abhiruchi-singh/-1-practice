import React, { useState, useCallback, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ReactFlowProvider, useNodesState, useEdgesState, addEdge, ReactFlow, Background, Controls, MiniMap, BackgroundVariant, Panel, useReactFlow } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import BuilderTopBar from '../builder/BuilderTopBar';
import NodePalette from '../builder/NodePalette';
import NodeConfigPanel from '../builder/NodeConfigPanel';
import WhatsAppPreview from '../builder/WhatsAppPreview';
import { nodeTypes } from '../nodes/nodeTypes';
import { NODE_DEFAULTS, NODE_TYPE_META } from '../config/nodeDefaults';
import * as chatbotService from '../../../services/chatbotService';
import { Loader2, X, Code } from 'lucide-react';

const inferNodeType = (node) => {
  if (node.is_root === 1 || node.is_root === true) return 'root';
  if (node.is_fallback === 1 || node.is_fallback === true) return 'fallback';
  if (node.node_type) return node.node_type;
  
  // Infer from node_key
  const key = (node.node_key || '').toLowerCase();
  if (key.includes('handover') || key.includes('agent_transfer')) return 'handover';
  if (key.includes('delay')) return 'delay';
  if (key === 'ai' || key.startsWith('ai_') || key.startsWith('ai-') || key.endsWith('_ai') || key.endsWith('-ai')) return 'ai';
  if (key.includes('condition')) return 'condition';
  if (key.includes('catalog')) return 'catalog';
  if (key.includes('payment')) return 'payment';
  
  // Infer from responses
  if (node.responses && node.responses.length > 0) {
    const firstResp = node.responses[0];
    if (firstResp.response_type === 'interactive_buttons') return 'buttons';
    if (firstResp.response_type === 'interactive_list') return 'list';
    if (firstResp.response_type === 'image') return 'image';
    if (firstResp.response_type === 'payment_link') return 'payment';
  }
  
  return 'text';
};

// Layout live tree structure programmatically so nodes don't overlap
const layoutNodes = (apiNodes, flowId) => {
  const nodes = [...apiNodes];
  const nodeMap = {};
  nodes.forEach(n => {
    nodeMap[n.id] = { ...n, children: [] };
  });
  
  const roots = [];
  nodes.forEach(n => {
    if (!n.parent_node_id) {
      roots.push(nodeMap[n.id]);
    } else if (nodeMap[n.parent_node_id]) {
      nodeMap[n.parent_node_id].children.push(nodeMap[n.id]);
    }
  });

  // Attempt to load manually saved positions from localStorage
  let savedPositions = {};
  if (flowId) {
    try {
      const stored = localStorage.getItem(`chatbot_positions_${flowId}`);
      if (stored) savedPositions = JSON.parse(stored);
    } catch (e) {
      console.warn('Failed to parse saved node positions:', e);
    }
  }

  const positions = {};
  const computePositions = (node, x, y, levelWidth) => {
    positions[node.id] = { x, y };
    if (node.children && node.children.length > 0) {
      const childY = y + 230; // Beautiful vertical spacing
      const count = node.children.length;
      
      // Dynamic non-overlapping horizontal spacing with a minimum threshold of 280px!
      const spacing = Math.max(280, levelWidth / count);
      const totalWidth = spacing * (count - 1);
      const startX = x - (totalWidth / 2);
      
      node.children.forEach((child, index) => {
        computePositions(child, startX + index * spacing, childY, Math.max(350, levelWidth / 1.5));
      });
    }
  };

  roots.forEach((root, idx) => {
    // Space out separate root trees horizontally by 600px
    computePositions(root, 300 + idx * 600, 80, 800);
  });

  return apiNodes.map(n => {
    const type = inferNodeType(n);
    const nodeStringId = String(n.id);
    
    // Check if there is a manually dragged position saved in localStorage
    const savedPos = savedPositions[nodeStringId];
    const position = savedPos || positions[n.id] || { x: 100, y: 100 };

    return {
      id: nodeStringId,
      type,
      position,
      data: {
        ...n,
        node_type: type,
      },
    };
  });
};

// ─── Builder Canvas Content ───────────────────────────────────────────────────
const BuilderPageContent = ({ flow, setFlow, flowId }) => {
  const navigate = useNavigate();
  const reactFlowInstance = useReactFlow();

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedNode, setSelectedNode] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [sessionMessages, setSessionMessages] = useState([]);

  // States for importing JSON flow
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [jsonInput, setJsonInput] = useState('');
  const [replacedNodeIds, setReplacedNodeIds] = useState([]);

  // Fetch full flow on mount
  useEffect(() => {
    const fetchFlowData = async () => {
      try {
        setLoading(true);
        const res = await chatbotService.getFullFlow(flowId);
        
        // Alert if the API response is not successful ('00')
        if (res.responseCode !== '00') {
          alert(`API ALERT: getFullFlow returned non-success code [${res.responseCode}].\nMessage: "${res.responseMessage}"`);
        }

        if (res.responseCode === '00' && res.data) {
          setFlow(res.data.flow || {});
          
          const rawNodes = res.data.nodes || [];
          if (rawNodes.length === 0) {
            // It's a new flow! Let's auto-generate a Start/Root node so the user has an entry point
            const tempId = `node-start-${Date.now()}`;
            const welcomeMsg = res.data.flow?.welcome_message || '🙏 Welcome! How can I help you today?';
            const defaultRoot = {
              id: tempId,
              type: 'root',
              position: { x: 300, y: 80 },
              data: {
                ...NODE_DEFAULTS.root,
                id: tempId,
                node_type: 'root',
                node_key: 'welcome',
                label: 'Welcome Menu',
                responses: [
                  {
                    id: `resp-${Date.now()}`,
                    response_type: 'text',
                    sort_order: 1,
                    response_config: { body: welcomeMsg },
                    is_active: 1
                  }
                ]
              }
            };
            setNodes([defaultRoot]);
            setEdges([]);
          } else {
            const structuredFlowNodes = layoutNodes(rawNodes, flowId);
            setNodes(structuredFlowNodes);

            // Reconstruct edges from parent_node_id
            const structuredEdges = [];
            rawNodes.forEach(node => {
              if (node.parent_node_id) {
                structuredEdges.push({
                  id: `edge-${node.parent_node_id}-${node.id}`,
                  source: String(node.parent_node_id),
                  target: String(node.id),
                  animated: true,
                  type: 'smoothstep',
                  style: { stroke: '#3b82f6', strokeWidth: 2 },
                });
              }
            });
            setEdges(structuredEdges);
          }

          // Build a simulated list of preview chat bubbles from live welcome message
          setSessionMessages([
            {
              id: 1,
              direction: 'outbound',
              message_type: 'text',
              message_content: { body: res.data.flow?.welcome_message || 'Welcome!' },
              created_at: new Date().toISOString()
            }
          ]);
        } else {
          navigate('/dashboard/chatbot/flows');
        }
      } catch (err) {
        console.error('Failed to load flow data:', err);
        alert(`API NETWORK ERROR: Failed to call getFullFlow API.\nDetails: ${err.message}`);
        navigate('/dashboard/chatbot/flows');
      } finally {
        setLoading(false);
      }
    };
    fetchFlowData();
  }, [flowId, setFlow, setNodes, setEdges, navigate]);

  const onConnect = useCallback(
    (params) => setEdges(eds => addEdge({
      ...params,
      animated: true,
      type: 'smoothstep',
      style: { stroke: '#3b82f6', strokeWidth: 2 },
    }, eds)),
    [setEdges]
  );

  const onNodeClick = useCallback((_, node) => {
    setSelectedNode(node);
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
  }, []);

  const onDragOver = useCallback((e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback((e) => {
    e.preventDefault();
    const type = e.dataTransfer.getData('application/chatbot-node-type');
    if (!type || !reactFlowInstance) return;

    const position = reactFlowInstance.screenToFlowPosition({ x: e.clientX, y: e.clientY });
    const defaults = NODE_DEFAULTS[type] || NODE_DEFAULTS.text;
    const tempId = `node-${Date.now()}`;

    const newNode = {
      id: tempId,
      type,
      position,
      data: {
        ...defaults,
        id: tempId,
        node_type: type,
        node_key: `${type}_node_${Date.now().toString().slice(-4)}`
      },
    };
    setNodes(nds => nds.concat(newNode));
  }, [reactFlowInstance, setNodes]);

  const handleUpdateNode = (nodeId, patch) => {
    setNodes(nds =>
      nds.map(n => n.id === nodeId ? { ...n, data: { ...n.data, ...patch } } : n)
    );
    setSelectedNode(prev => prev && prev.id === nodeId ? { ...prev, data: { ...prev.data, ...patch } } : prev);
  };

  const handleDeleteNode = async (nodeId) => {
    if (!window.confirm('Delete this node? This will remove all its saved responses.')) return;

    if (!String(nodeId).startsWith('node-')) {
      try {
        const res = await chatbotService.deleteNode(parseInt(nodeId));
        if (res.responseCode !== '00') {
          alert(`Failed to delete node: ${res.responseMessage}`);
          return;
        }
      } catch (err) {
        console.error('Delete node error:', err);
        alert('Network error deleting node.');
        return;
      }
    }

    setNodes(nds => nds.filter(n => n.id !== nodeId));
    setEdges(eds => eds.filter(e => e.source !== nodeId && e.target !== nodeId));
    setSelectedNode(null);
  };

  // Import JSON Flow structure and convert IDs dynamically
  const handleImportJson = (rawJson) => {
    try {
      const parsed = JSON.parse(rawJson);
      
      let nodesData = [];
      let flowData = null;

      // Extract node and flow mappings
      if (parsed.responseCode === '00' && parsed.data) {
        nodesData = parsed.data.nodes || [];
        flowData = parsed.data.flow || null;
      } else if (parsed.data) {
        nodesData = parsed.data.nodes || [];
        flowData = parsed.data.flow || null;
      } else if (parsed.nodes) {
        nodesData = parsed.nodes || [];
        flowData = parsed.flow || null;
      } else if (Array.isArray(parsed)) {
        nodesData = parsed;
      } else {
        throw new Error('Unsupported JSON structure. Please paste a valid flow object containing a "nodes" array or a direct array of nodes.');
      }

      if (nodesData.length === 0) {
        throw new Error('No nodes found in the pasted JSON.');
      }

      // Collect existing database IDs to scrub on save
      const dbNodeIds = nodes.filter(n => !String(n.id).startsWith('node-')).map(n => parseInt(n.id));
      setReplacedNodeIds(dbNodeIds);

      // 1. Sanitize parsed nodes
      const sanitizedNodes = nodesData.map((node, index) => {
        const type = inferNodeType(node);
        const nodeId = node.id ? String(node.id) : `node-imported-${index}-${Date.now()}`;
        
        return {
          id: nodeId,
          type,
          position: node.position || { x: 100, y: 100 },
          data: {
            ...node,
            id: nodeId,
            node_type: type,
            trigger_keywords: Array.isArray(node.trigger_keywords) ? node.trigger_keywords : [],
            trigger_button_ids: Array.isArray(node.trigger_button_ids) ? node.trigger_button_ids : [],
            responses: (node.responses || []).map((resp, rIdx) => ({
              ...resp,
              id: resp.id ? String(resp.id) : `resp-imported-${rIdx}-${Date.now()}`
            }))
          }
        };
      });

      // 2. Perform layout tree calculation
      const laidOutNodes = layoutNodes(sanitizedNodes.map(n => ({
        ...n.data,
        id: n.id,
        parent_node_id: n.data.parent_node_id ? String(n.data.parent_node_id) : null
      })), flowId);

      // 3. Mark all nodes with brand-new 'node-import-' prefixed IDs
      const finalNodes = laidOutNodes.map(n => {
        const newTempId = `node-import-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
        return {
          ...n,
          id: newTempId,
          data: {
            ...n.data,
            id: newTempId,
            responses: (n.data.responses || []).map((resp, rIdx) => ({
              ...resp,
              id: `resp-import-${Date.now()}-${rIdx}-${Math.floor(Math.random() * 10000)}`
            }))
          }
        };
      });

      // 4. Translate parent references to randomized temporary IDs
      const idMapping = {};
      laidOutNodes.forEach((oldNode, idx) => {
        idMapping[String(oldNode.id)] = finalNodes[idx].id;
      });

      finalNodes.forEach(n => {
        if (n.data.parent_node_id && idMapping[String(n.data.parent_node_id)]) {
          n.data.parent_node_id = idMapping[String(n.data.parent_node_id)];
        } else {
          n.data.parent_node_id = null;
        }
      });

      // 5. Build edge connectors
      const finalEdges = [];
      finalNodes.forEach(node => {
        const parentId = node.data.parent_node_id;
        if (parentId) {
          finalEdges.push({
            id: `edge-${parentId}-${node.id}`,
            source: String(parentId),
            target: String(node.id),
            animated: true,
            type: 'smoothstep',
            style: { stroke: '#3b82f6', strokeWidth: 2 },
          });
        }
      });

      // 6. Update visual states
      setNodes(finalNodes);
      setEdges(finalEdges);
      setSelectedNode(null);
      setImportModalOpen(false);
      setJsonInput('');
      
      if (flowData) {
        setFlow(prev => ({
          ...prev,
          welcome_message: flowData.welcome_message || prev.welcome_message,
          fallback_message: flowData.fallback_message || prev.fallback_message
        }));
      }

      alert('🎉 Chatbot structure successfully parsed and constructed visually on the canvas!\nClick the "Save" button to persist these changes in the database.');
    } catch (err) {
      console.error(err);
      alert(`⚠️ JSON Processing Error:\n${err.message}`);
    }
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      
      // Clean up replaced nodes from database first
      if (replacedNodeIds.length > 0) {
        for (const oldId of replacedNodeIds) {
          try {
            await chatbotService.deleteNode(oldId);
          } catch (err) {
            console.warn(`Failed to clean up old node ${oldId} during save:`, err);
          }
        }
        setReplacedNodeIds([]);
      }

      const idMap = {};
      nodes.forEach(n => {
        if (!String(n.id).startsWith('node-')) {
          idMap[n.id] = parseInt(n.id);
        }
      });

      const parentMap = {};
      edges.forEach(e => {
        parentMap[e.target] = e.source;
      });

      const existingNodes = nodes.filter(n => !String(n.id).startsWith('node-'));
      const newNodes = nodes.filter(n => String(n.id).startsWith('node-'));

      // 1. Update existing nodes
      for (const node of existingNodes) {
        const parentLocalId = parentMap[node.id];
        const parentDbId = parentLocalId ? idMap[parentLocalId] : null;

        await chatbotService.updateNode({
          node_id: parseInt(node.id),
          node_key: node.data.node_key,
          label: node.data.label,
          trigger_keywords: node.data.trigger_keywords || [],
          trigger_button_ids: node.data.trigger_button_ids || [],
          parent_node_id: parentDbId,
          is_root: node.data.is_root === 1 || node.data.is_root === true,
          is_fallback: node.data.is_fallback === 1 || node.data.is_fallback === true,
          sort_order: node.data.sort_order || 1,
          is_active: 1
        });

        // Sync responses
        if (node.data.responses) {
          for (const resp of node.data.responses) {
            const isLocalTemp = !resp.id || String(resp.id).startsWith('resp-') || String(resp.id).length > 10;
            if (isLocalTemp) {
              await chatbotService.createNodeResponse({
                node_id: parseInt(node.id),
                sort_order: resp.sort_order || 1,
                response_type: resp.response_type,
                response_config: resp.response_config
              });
            } else {
              await chatbotService.updateNodeResponse({
                response_id: parseInt(resp.id),
                sort_order: resp.sort_order || 1,
                response_type: resp.response_type,
                response_config: resp.response_config,
                is_active: 1
              });
            }
          }
        }
      }

      // 2. Add new nodes sequentially to preserve dependencies
      let unsaved = [...newNodes];
      let limit = 10;

      while (unsaved.length > 0 && limit > 0) {
        const prevLength = unsaved.length;
        const nextUnsaved = [];

        for (const node of unsaved) {
          const parentLocalId = parentMap[node.id];
          if (parentLocalId && idMap[parentLocalId] === undefined) {
            nextUnsaved.push(node);
            continue;
          }

          const parentDbId = parentLocalId ? idMap[parentLocalId] : null;

          const res = await chatbotService.createNode({
            flow_id: parseInt(flowId),
            node_key: node.data.node_key,
            label: node.data.label,
            trigger_keywords: node.data.trigger_keywords || [],
            trigger_button_ids: node.data.trigger_button_ids || [],
            parent_node_id: parentDbId,
            is_root: node.data.is_root === 1 || node.data.is_root === true,
            is_fallback: node.data.is_fallback === 1 || node.data.is_fallback === true,
            sort_order: node.data.sort_order || 1
          });

          if (res.responseCode === '00' && res.data?.node_id) {
            const dbId = res.data.node_id;
            idMap[node.id] = dbId;

            if (node.data.responses) {
              for (const resp of node.data.responses) {
                await chatbotService.createNodeResponse({
                  node_id: dbId,
                  sort_order: resp.sort_order || 1,
                  response_type: resp.response_type,
                  response_config: resp.response_config
                });
              }
            }
          }
        }

        unsaved = nextUnsaved;
        if (unsaved.length === prevLength) {
          unsaved.forEach(n => {
            const parentLocalId = parentMap[n.id];
            if (parentLocalId) idMap[parentLocalId] = null;
          });
        }
        limit--;
      }

      alert('Chatbot flow saved successfully!');
      
      // Reload everything cleanly to reset temporary string IDs to real DB integer IDs
      const reloadRes = await chatbotService.getFullFlow(flowId);
      if (reloadRes.responseCode === '00') {
        // Map saved manual positions to the new database integer IDs!
        const finalPositions = {};
        nodes.forEach(n => {
          const dbId = idMap[n.id];
          if (dbId) {
            finalPositions[String(dbId)] = n.position;
          } else {
            finalPositions[n.id] = n.position;
          }
        });
        localStorage.setItem(`chatbot_positions_${flowId}`, JSON.stringify(finalPositions));

        setNodes(layoutNodes(reloadRes.data.nodes || [], flowId));
        const structuredEdges = [];
        (reloadRes.data.nodes || []).forEach(node => {
          if (node.parent_node_id) {
            structuredEdges.push({
              id: `edge-${node.parent_node_id}-${node.id}`,
              source: String(node.parent_node_id),
              target: String(node.id),
              animated: true,
              type: 'smoothstep',
              style: { stroke: '#3b82f6', strokeWidth: 2 },
            });
          }
        });
        setEdges(structuredEdges);
        setSelectedNode(null);
      }
    } catch (err) {
      console.error('Error saving chatbot builder nodes:', err);
      alert('Failed to save some node modifications.');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublish = async () => {
    try {
      setIsPublishing(true);
      
      const res = await chatbotService.updateFlow({
        flow_id: parseInt(flowId),
        flow_name: flow.flow_name,
        welcome_message: flow.welcome_message,
        fallback_message: flow.fallback_message,
        is_active: 1
      });

      if (res.responseCode === '00') {
        setFlow(prev => ({ ...prev, is_active: 1 }));
        alert('Chatbot published and live on WhatsApp successfully!');
      } else {
        alert(`Publish failed: ${res.responseMessage}`);
      }
    } catch (err) {
      console.error('Publish error:', err);
      alert('Network error when publishing flow.');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleTest = () => {
    setPreviewOpen(true);
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-slate-50">
        <div className="text-center space-y-3">
          <Loader2 size={36} className="text-blue-600 animate-spin mx-auto" />
          <p className="text-[13px] font-600 text-slate-500">Loading flow canvas builder...</p>
        </div>
      </div>
    );
  }

  const minimapColor = (node) => NODE_TYPE_META[node.data?.node_type]?.color || '#3b82f6';

  return (
    <div className="flex flex-col w-full h-full overflow-hidden bg-slate-100" style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}>
      {/* Top Bar */}
      <BuilderTopBar
        flowName={flow?.flow_name}
        isActive={flow?.is_active === 1 || flow?.is_active === true}
        onSave={handleSave}
        onPublish={handlePublish}
        onTest={handleTest}
        onImportJson={() => setImportModalOpen(true)}
        previewOpen={previewOpen}
        onTogglePreview={() => setPreviewOpen(v => !v)}
        isSaving={isSaving}
        isPublishing={isPublishing}
      />

      {/* Main builder area */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Left: Node Palette */}
        <NodePalette />

        {/* Center: React Flow Canvas */}
        <div className="flex-1 min-w-0 h-full">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            onPaneClick={onPaneClick}
            onDragOver={onDragOver}
            onDrop={onDrop}
            onNodeDragStop={(event, node) => {
              const currentPositions = {};
              reactFlowInstance.getNodes().forEach(n => {
                currentPositions[n.id] = n.position;
              });
              localStorage.setItem(`chatbot_positions_${flowId}`, JSON.stringify(currentPositions));
            }}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.15 }}
            minZoom={0.15}
            maxZoom={2.5}
            deleteKeyCode="Delete"
            style={{ background: '#f8fafc' }}
            defaultEdgeOptions={{
              animated: true,
              type: 'smoothstep',
              style: { stroke: '#3b82f6', strokeWidth: 2 },
            }}
            proOptions={{ hideAttribution: true }}
          >
            <Background variant={BackgroundVariant.Dots} gap={24} size={1.5} color="#cbd5e1" />
            <Controls showInteractive={false} style={{ bottom: 16, left: 16 }} />
            <MiniMap
              nodeColor={minimapColor}
              zoomable
              pannable
              style={{
                bottom: 16,
                right: 16,
                border: '1px solid #e2e8f0',
                borderRadius: 12,
                background: '#fff',
              }}
              maskColor="rgba(241,245,249,0.6)"
            />
            <Panel position="top-center">
              <div className="bg-white/90 backdrop-blur-sm border border-slate-200 rounded-full px-4 py-1.5 text-[11px] text-slate-500 font-500 shadow-sm">
                Drag nodes from the left · Click to configure · Connect source handle to target · Delete key removes selection
              </div>
            </Panel>
          </ReactFlow>
        </div>

        {/* Right: Node Config Panel */}
        <NodeConfigPanel
          node={selectedNode}
          nodes={nodes}
          edges={edges}
          onUpdate={handleUpdateNode}
          onDelete={handleDeleteNode}
          onClose={() => setSelectedNode(null)}
        />

        {/* Far right: WA Preview (slide in) */}
        {previewOpen && (
          <WhatsAppPreview
            flowName={flow?.flow_name}
            flow={flow}
            nodes={nodes}
            edges={edges}
            onClose={() => setPreviewOpen(false)}
          />
        )}
      </div>

      {/* Import JSON Modal */}
      {importModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col animate-scale-up" style={{ maxHeight: '90vh' }}>
            {/* Modal Header */}
            <div className="px-6 py-4.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-[14px] font-800 text-slate-800 flex items-center gap-2">
                  <Code size={18} className="text-blue-600" />
                  Import Chatbot Flow from JSON
                </h3>
                <p className="text-[11px] text-slate-500 mt-1">Paste any visual chatbot flow structure below. Nodes, layouts, and connections will be mapped instantly.</p>
              </div>
              <button 
                onClick={() => {
                  setImportModalOpen(false);
                  setJsonInput('');
                }}
                className="text-slate-400 hover:text-slate-600 p-1.5 hover:bg-slate-100 rounded-full transition-all cursor-pointer border-0 bg-transparent"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 p-6 flex flex-col gap-4 overflow-y-auto">
              <div className="bg-blue-50/60 border border-blue-100 rounded-2xl p-4 text-[11px] leading-relaxed text-blue-800">
                💡 <strong>Supported JSON formats:</strong> Paste a direct list of nodes, a full flow object containing <code className="bg-blue-100 px-1 py-0.5 rounded font-600">{"{ flow: ..., nodes: [...] }"}</code>, or a raw server response. All database IDs will be safely converted to fresh node sequences to prevent overrides.
              </div>

              <div className="flex-1 flex flex-col min-h-[300px]">
                <textarea
                  value={jsonInput}
                  onChange={(e) => setJsonInput(e.target.value)}
                  placeholder={`{\n  "nodes": [\n    {\n      "node_key": "welcome",\n      "label": "Welcome Node",\n      "is_root": 1,\n      "responses": [\n        { "response_type": "text", "response_config": { "body": "Hello!" } }\n      ]\n    }\n  ]\n}`}
                  className="flex-1 w-full bg-slate-900 text-slate-200 font-mono text-[11px] leading-relaxed p-4.5 rounded-2xl border border-slate-800 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 transition-all resize-none shadow-inner"
                  style={{ tabSize: 2 }}
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                onClick={() => {
                  setImportModalOpen(false);
                  setJsonInput('');
                }}
                className="px-4 py-2 rounded-xl text-[12px] font-600 text-slate-600 hover:bg-slate-100 border border-slate-200 bg-white transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleImportJson(jsonInput)}
                disabled={!jsonInput.trim()}
                className="px-5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-md text-white text-[12px] font-700 rounded-xl border-0 transition-all disabled:opacity-50 disabled:pointer-events-none active:scale-95 cursor-pointer shadow-sm shadow-blue-200"
              >
                Validate & Import
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Main BuilderPage Provider Wrapper ───────────────────────────────────────
const BuilderPage = () => {
  const { flowId } = useParams();
  const [flow, setFlow] = useState(null);

  return (
    <ReactFlowProvider>
      <BuilderPageContent flow={flow} setFlow={setFlow} flowId={flowId} />
    </ReactFlowProvider>
  );
};

export default BuilderPage;
