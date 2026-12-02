import { mergeDesignedEmailTextContent } from '../create/emailRichTextUtils';
import { applyEmailTemplateColorReplacements } from './emailTemplateColors';
import { applyEmailTemplateImageReplacements } from './emailTemplateImages';

/** Build working HTML: original layout/styles + color/image edits + optional text edits. */
export function composeWorkingEmailBodyHtml(
  originalHtml,
  colorReplacements,
  workingHtml,
  { mergeTextFromWorking = false } = {},
) {
  let html = String(originalHtml ?? '');
  html = applyEmailTemplateColorReplacements(html, Object.values(colorReplacements ?? {}));
  html = applyEmailTemplateImageReplacements(html, workingHtml);
  if (mergeTextFromWorking && workingHtml) {
    html = mergeDesignedEmailTextContent(html, workingHtml);
  }
  return html;
}
