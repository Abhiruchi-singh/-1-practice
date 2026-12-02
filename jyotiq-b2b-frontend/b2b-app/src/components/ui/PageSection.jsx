import React from 'react';
import SubPageWrapper from './SubPageWrapper';

/**
 * Scrollable content inside PageWrapper with vertical rhythm for stacked blocks.
 */
const PageSection = ({
  children,
  className = '',
  maxWidth = 'max-w-[1500px]',
  noPad = false,
  variant,
}) => (
  <SubPageWrapper
    variant={variant}
    maxWidth={maxWidth}
    noPad={noPad}
    className={className}
    innerClassName="space-y-3"
  >
    {children}
  </SubPageWrapper>
);

export default PageSection;
