import { createBlock, createRowFromLayout } from './designDocument';
import { createAppDownloadPropsFromForm } from './appDownloadConfig';

/**
 * Insert an app download block — new full-width row at end (user can drag it anywhere).
 * @returns {{ design: object, blockId: string, rowId: string }}
 */
export function insertAppDownloadBlock(design, formValues) {
  const props = createAppDownloadPropsFromForm(formValues);
  const block = createBlock('appDownload');
  block.props = props;

  const next = JSON.parse(JSON.stringify(design));
  const row = createRowFromLayout('full');
  row.columns[0].blocks = [block];
  next.rows.push(row);

  return { design: next, blockId: block.id, rowId: row.id };
}
