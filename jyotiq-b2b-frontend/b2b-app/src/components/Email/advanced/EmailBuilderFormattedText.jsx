import React from 'react';
import { DEFAULT_SETTINGS } from './constants';
import { renderEmailBuilderInlineHtml } from './emailBuilderTextFormat';

export default function EmailBuilderFormattedText({
  text,
  className = '',
  style = {},
  multiline = false,
}) {
  const content = String(text || '');
  const html = multiline
    ? content
        .split('\n')
        .map((line) => renderEmailBuilderInlineHtml(line))
        .join('<br />')
    : renderEmailBuilderInlineHtml(content);

  return (
    <span
      className={className}
      style={style}
      dangerouslySetInnerHTML={{ __html: html || '&nbsp;' }}
    />
  );
}

export function getBlockTextStyleProps(props, settings = DEFAULT_SETTINGS) {
  const p = props || {};
  return {
    fontFamily: p.fontFamily || settings.defaultFontFamily,
    fontWeight: p.fontWeight || 'normal',
    fontStyle: p.fontStyle || 'normal',
    color: p.color,
    textAlign: p.align,
  };
}
