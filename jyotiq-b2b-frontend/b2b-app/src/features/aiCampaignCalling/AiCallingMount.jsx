import { lazy, Suspense } from 'react';
import { canUseAiCalling } from './access/canUseAiCalling.js';

const AiCallingFeatureLazy = lazy(() => import('./components/AiCallingFeature.jsx'));

/**
 * Public mount point for CampaignDetailPage.
 * Fail closed for non-allowlisted users (no panel chunk load).
 */
export default function AiCallingMount(props) {
  if (!canUseAiCalling()) return null;

  return (
    <Suspense fallback={null}>
      <AiCallingFeatureLazy {...props} />
    </Suspense>
  );
}
