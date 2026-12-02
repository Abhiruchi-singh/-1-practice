import React, { useCallback, useRef, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  BackgroundVariant,
  Panel,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { nodeTypes } from '../nodes/nodeTypes';
import { NODE_DEFAULTS, NODE_TYPE_META } from '../config/nodeDefaults';

// Convert API node data to React Flow node format
export const apiNodeToFlowNode = (apiNode) => ({
  id: String(apiNode.id),
  type: apiNode.is_root ? 'root' : apiNode.is_fallback ? 'fallback' : (apiNode.node_type || 'text'),
  position: apiNode.position || { x: Math.random() * 600 + 100, y: Math.random() * 400 + 100 },
  data: {
    ...apiNode,
    node_type: apiNode.is_root ? 'root' : apiNode.is_fallback ? 'fallback' : (apiNode.node_type || 'text'),
  },
  selected: false,
});

const FlowCanvas = ({
  initialNodes = [],
  initialEdges = [],
  onNodeSelect,
  onNodesChange: onNodesChangeProp,
}) => {
  const reactFlowWrapper = useRef(null);
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [reactFlowInstance, setReactFlowInstance] = useState(null);

  // Expose node state updater to parent via ref
  React.useImperativeHandle(onNodesChangeProp, () => ({ nodes, setNodes }), [nodes, setNodes]);

  // Connect nodes
  const onConnect = useCallback(
    (params) =>
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            animated: true,
            type: 'smoothstep',
            style: { stroke: '#3b82f6', strokeWidth: 2 },
          },
          eds
        )
      ),
    [setEdges]
  );

  // Node click → select
  const onNodeClick = useCallback(
    (_, node) => {
      onNodeSelect?.(node);
    },
    [onNodeSelect]
  );

  // Deselect on background click
  const onPaneClick = useCallback(() => {
    onNodeSelect?.(null);
  }, [onNodeSelect]);

  // Drag over canvas
  const onDragOver = useCallback((event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  // Drop node from palette
  const onDrop = useCallback(
    (event) => {
      event.preventDefault();
      const type = event.dataTransfer.getData('application/chatbot-node-type');
      if (!type || !reactFlowInstance) return;

      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const defaults = NODE_DEFAULTS[type] || NODE_DEFAULTS.text;
      const newNode = {
        id: `node-${Date.now()}`,
        type,
        position,
        data: {
          ...defaults,
          node_type: type,
          label: defaults.label,
          id: Date.now(),
        },
      };

      setNodes((nds) => nds.concat(newNode));
    },
    [reactFlowInstance, setNodes]
  );

  // Update node data externally (from config panel)
  const updateNodeData = useCallback(
    (nodeId, patch) => {
      setNodes((nds) =>
        nds.map((n) =>
          n.id === nodeId ? { ...n, data: { ...n.data, ...patch } } : n
        )
      );
    },
    [setNodes]
  );

  // Delete node
  const deleteNode = useCallback(
    (nodeId) => {
      setNodes((nds) => nds.filter((n) => n.id !== nodeId));
      setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));
      onNodeSelect?.(null);
    },
    [setNodes, setEdges, onNodeSelect]
  );

  // Minimap node color
  const minimapNodeColor = (node) => {
    const meta = NODE_TYPE_META[node.data?.node_type];
    return meta?.color || '#3b82f6';
  };

  return (
    <div className="flex-1 h-full relative" ref={reactFlowWrapper}>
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
        onInit={setReactFlowInstance}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.2}
        maxZoom={2}
        deleteKeyCode="Delete"
        style={{ background: '#f8fafc' }}
        defaultEdgeOptions={{
          animated: true,
          type: 'smoothstep',
          style: { stroke: '#3b82f6', strokeWidth: 2 },
        }}
      >
        {/* Grid background */}
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1.5}
          color="#cbd5e1"
        />

        {/* Controls */}
        <Controls
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
            left: 12,
            bottom: 12,
          }}
          showInteractive={false}
        />

        {/* Minimap */}
        <MiniMap
          nodeColor={minimapNodeColor}
          nodeStrokeWidth={3}
          zoomable
          pannable
          style={{
            right: 12,
            bottom: 12,
            border: '1px solid #e2e8f0',
            borderRadius: 12,
            overflow: 'hidden',
            background: '#fff',
          }}
          maskColor="rgba(241,245,249,0.7)"
        />

        {/* Canvas hint panel */}
        <Panel position="top-center">
          <div className="bg-white/80 backdrop-blur-sm border border-slate-200 rounded-full px-4 py-1.5 text-[11px] text-slate-500 font-500 shadow-sm">
            Drag from the left panel · Click a node to configure · Scroll to zoom
          </div>
        </Panel>
      </ReactFlow>

      {/* Expose update/delete methods via a callback ref pattern */}
      <FlowCanvas._updateRef = updateNodeData />
      <FlowCanvas._deleteRef = deleteNode />
    </div>
  );
};

// Static refs so BuilderPage can call these
FlowCanvas._updateRef = null;
FlowCanvas._deleteRef = null;

export default FlowCanvas;
