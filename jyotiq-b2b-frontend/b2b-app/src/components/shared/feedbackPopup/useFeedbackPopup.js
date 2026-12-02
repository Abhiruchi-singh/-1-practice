import { useContext } from 'react';
import { FeedbackPopupContext } from './FeedbackPopupProvider';

/**
 * Access the global feedback popup API.
 *
 * @example
 * const popup = useFeedbackPopup();
 * popup.success('Saved successfully');
 * popup.error('Could not save');
 *
 * @example
 * const ok = await popup.confirm({
 *   title: 'Delete template?',
 *   message: 'This action cannot be undone.',
 *   confirmVariant: 'danger',
 * });
 *
 * @example
 * const handle = popup.loading('Uploading…');
 * // later
 * handle.update({ type: 'success', message: 'Upload complete' });
 */
export function useFeedbackPopup() {
  const ctx = useContext(FeedbackPopupContext);
  if (!ctx) {
    throw new Error('useFeedbackPopup must be used inside <FeedbackPopupProvider>');
  }
  return ctx;
}

export default useFeedbackPopup;
