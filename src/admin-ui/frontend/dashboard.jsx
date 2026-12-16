import React, { useEffect, useMemo, useState } from 'react';
import { ApiClient } from 'adminjs';
import { Box, H1, Text, Loader } from '@adminjs/design-system';

import { MessageCard, PageContainer, SectionCard, SummaryGrid } from './layout';

const api = new ApiClient();

const numberFormatter = new Intl.NumberFormat('ru-RU');
const dateFormatter = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: 'short' });
const dateTimeFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});

const formatNumber = (value) => numberFormatter.format(Math.round(Number(value) || 0));
const formatPercent = (value) => `${(Number(value) * 100).toFixed(2)}%`;

const SummaryCard = ({ title, value, hint, valueStyle }) => (
  <Box
    style={{
      background: '#ffffff',
      borderRadius: '20px',
      boxShadow: '0 18px 48px rgba(15, 23, 42, 0.06)',
      border: '1px solid rgba(148, 163, 184, 0.18)',
      padding: '22px 24px',
      display: 'flex',
      flexDirection: 'column',
      gap: '12px',
      minHeight: '156px',
    }}
  >
    <Text
      style={{
        color: '#64748b',
        textTransform: 'uppercase',
        fontSize: '12px',
        letterSpacing: '.12em',
        fontWeight: 600,
      }}
    >
      {title}
    </Text>
    <Text style={{ fontSize: '32px', fontWeight: 700, lineHeight: 1.1, ...(valueStyle || {}) }}>{value}</Text>
    {hint ? <Text style={{ marginTop: 'auto', color: '#64748b', fontSize: '14px' }}>{hint}</Text> : null}
  </Box>
);

const UsageChart = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <Box style={{ padding: '24px', textAlign: 'center' }}>
        <Text style={{ color: '#64748b' }}>Нет данных для отображения</Text>
      </Box>
    );
  }

  const width = 760;
  const height = 320;
  const padding = { top: 30, right: 32, bottom: 60, left: 64 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const maxValue = Math.max(...data.map((item) => Number(item.total) || 0), 0);
  const safeMax = maxValue > 0 ? maxValue : 1;

  const points = data.map((item, index) => {
    const ratio = data.length > 1 ? index / (data.length - 1) : 0.5;
    const x = padding.left + ratio * chartWidth;
    const value = Number(item.total) || 0;
    const y = padding.top + (chartHeight - (value / safeMax) * chartHeight);
    return { x, y, value, date: item.date };
  });

  const linePoints = points.map((pt) => `${pt.x},${pt.y}`).join(' ');
  const areaPoints = [
    `${padding.left},${padding.top + chartHeight}`,
    ...points.map((pt) => `${pt.x},${pt.y}`),
    `${padding.left + chartWidth},${padding.top + chartHeight}`,
  ].join(' ');

  const horizontalSteps = 4;
  const gridLines = Array.from({ length: horizontalSteps + 1 }).map((_, idx) => {
    const ratio = idx / horizontalSteps;
    const value = safeMax * (1 - ratio);
    const y = padding.top + ratio * chartHeight;
    return { y, value };
  });

  const tickCount = Math.min(6, data.length);
  const step = Math.max(Math.floor((data.length - 1) / Math.max(tickCount - 1, 1)), 1);
  const ticks = [];
  for (let i = 0; i < data.length; i += step) {
    ticks.push(points[i]);
  }
  if (ticks[ticks.length - 1] !== points[points.length - 1]) {
    ticks.push(points[points.length - 1]);
  }

  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={{ width: '100%', height: '320px' }}>
      <defs>
        <linearGradient id="usageGradient" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#6366f1" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
        </linearGradient>
      </defs>

      {gridLines.map((line, index) => (
        <g key={`grid-${index}`}>
          <line
            x1={padding.left}
            x2={padding.left + chartWidth}
            y1={line.y}
            y2={line.y}
            stroke="#e2e8f0"
            strokeDasharray="6 6"
            strokeWidth={1}
          />
          <text
            x={padding.left - 12}
            y={line.y + 4}
            fill="#94a3b8"
            fontSize="12"
            textAnchor="end"
          >
            {formatNumber(line.value)}
          </text>
        </g>
      ))}

      <polygon points={areaPoints} fill="url(#usageGradient)" />
      <polyline
        points={linePoints}
        fill="none"
        stroke="#4f46e5"
        strokeWidth={3}
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {points.map((pt, idx) => (
        <circle key={`pt-${idx}`} cx={pt.x} cy={pt.y} r={3.5} fill="#4338ca" />
      ))}

      {ticks.map((tick, idx) => (
        <g key={`tick-${idx}`} transform={`translate(${tick.x}, ${padding.top + chartHeight + 18})`}>
          <line x1="0" x2="0" y1="-8" y2="0" stroke="#94a3b8" strokeWidth={1.2} />
          <text fill="#475569" fontSize="12" textAnchor="middle">
            {dateFormatter.format(new Date(tick.date))}
          </text>
        </g>
      ))}
    </svg>
  );
};

const Dashboard = () => {
  const [state, setState] = useState({ loading: true, error: null, overview: null });

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const response = await api.getDashboard();
        if (!mounted) return;
        const data = response?.data?.overview || response?.data || null;
        setState({ loading: false, error: null, overview: data });
      } catch (error) {
        if (!mounted) return;
        setState({ loading: false, error: error?.message || 'Не удалось загрузить данные', overview: null });
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, []);

  const overview = state.overview;

  const summary = useMemo(() => {
    if (!overview) return null;
    const total = overview.totals?.totalRequests || 0;
    const average = overview.totals?.averagePerDay || 0;
    const peak = overview.totals?.peak || 0;
    const failureRate = overview.failureRate || 0;
    const failureErrors = overview.failureCounters?.errors || 0;
    const failureTotal = overview.failureCounters?.total || 0;

    return [
      {
        title: 'Всего запросов за период',
        value: formatNumber(total),
        hint: `${overview.totals?.days || 0} дней наблюдений`,
      },
      {
        title: 'Среднее число запросов в день',
        value: formatNumber(average),
        hint: 'Сглаженное значение за период',
      },
      {
        title: 'Пиковая суточная нагрузка',
        value: formatNumber(peak),
        hint: 'Максимальное количество запросов за день',
      },
      {
        title: 'Процент неудачных запросов',
        value: formatPercent(failureRate),
        valueStyle: { color: failureRate > 0.05 ? '#dc2626' : '#16a34a' },
        hint: `Ошибок: ${formatNumber(failureErrors)} из ${formatNumber(failureTotal)}`,
      },
    ];
  }, [overview]);

  if (state.loading) {
    return (
      <PageContainer>
        <Box style={{ padding: '80px 0', display: 'flex', justifyContent: 'center' }}>
          <Loader />
        </Box>
      </PageContainer>
    );
  }

  if (state.error) {
    return (
      <PageContainer>
        <MessageCard variant="error" title="Ошибка загрузки">
          {state.error}
        </MessageCard>
      </PageContainer>
    );
  }

  if (!overview) {
    return null;
  }

  return (
    <PageContainer>
      <Box style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <H1>Статистика сервиса</H1>
        <Text style={{ color: '#64748b' }}>
          Обновлено {dateTimeFormatter.format(new Date(overview.generatedAt || Date.now()))}
        </Text>
      </Box>

      <SummaryGrid>
        {summary?.map((card) => (
          <SummaryCard key={card.title} {...card} />
        ))}
      </SummaryGrid>

      <SectionCard style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <Text style={{ fontSize: '18px', fontWeight: 600 }}>
          Нагрузка за последние {overview.totals?.days || 30} дней
        </Text>
        <Box style={{ width: '100%', overflow: 'hidden' }}>
          <UsageChart data={overview.loadSeries} />
        </Box>
      </SectionCard>
    </PageContainer>
  );
};

export default Dashboard;
