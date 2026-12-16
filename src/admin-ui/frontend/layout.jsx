import React from 'react';
import { Box, Text } from '@adminjs/design-system';

export const PageContainer = ({ children, style, ...rest }) => (
  <Box
    {...rest}
    style={{
      width: '100%',
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '32px clamp(16px, 6vw, 40px) 56px',
      display: 'flex',
      flexDirection: 'column',
      gap: '32px',
      boxSizing: 'border-box',
      ...style,
    }}
  >
    {children}
  </Box>
);

export const SectionCard = ({ children, style, ...rest }) => (
  <Box
    {...rest}
    style={{
      background: '#ffffff',
      borderRadius: '24px',
      boxShadow: '0 24px 72px rgba(15, 23, 42, 0.06)',
      border: '1px solid rgba(148, 163, 184, 0.18)',
      overflow: 'hidden',
      ...style,
    }}
  >
    {children}
  </Box>
);

export const SummaryGrid = ({ children, style, ...rest }) => (
  <Box
    {...rest}
    style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
      gap: '20px',
      width: '100%',
      ...style,
    }}
  >
    {children}
  </Box>
);

export const MessageCard = ({ variant = 'info', title, children, style, ...rest }) => {
  const presets = {
    info: {
      background: '#f8fafc',
      border: '1px solid rgba(148, 163, 184, 0.35)',
      color: '#0f172a',
    },
    error: {
      background: '#fff1f2',
      border: '1px solid #fecdd3',
      color: '#be123c',
    },
  };

  const palette = presets[variant] || presets.info;

  return (
    <Box
      {...rest}
      style={{
        padding: '24px',
        borderRadius: '20px',
        ...palette,
        ...style,
      }}
    >
      {title ? (
        <Text style={{ fontWeight: 600, color: palette.color, fontSize: '15px' }}>{title}</Text>
      ) : null}
      {children ? (
        <Text style={{ color: palette.color, marginTop: title ? '6px' : 0, fontSize: '14px', lineHeight: '20px' }}>
          {children}
        </Text>
      ) : null}
    </Box>
  );
};
