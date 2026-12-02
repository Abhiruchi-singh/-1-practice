import {
  TextNode,
  ButtonsNode,
  ListNode,
  ImageNode,
  AINode,
  ConditionNode,
  DelayNode,
  PaymentNode,
  CatalogNode,
  HumanHandoverNode,
  FallbackNode,
  RootNode,
} from './AllNodes';

// React Flow nodeTypes map
// Keys must match data.node_type values set on each node
export const nodeTypes = {
  root: RootNode,
  text: TextNode,
  buttons: ButtonsNode,
  list: ListNode,
  image: ImageNode,
  ai: AINode,
  condition: ConditionNode,
  delay: DelayNode,
  payment: PaymentNode,
  catalog: CatalogNode,
  handover: HumanHandoverNode,
  fallback: FallbackNode,
};
