import React, { useEffect, useState } from 'react';
import { ApiClient } from 'adminjs';
import { Box, Button, H1, Loader, Text } from '@adminjs/design-system';

import { MessageCard, PageContainer, SectionCard } from './layout';

const api = new ApiClient();
const LIMIT = 20;

const numberFormatter = new Intl.NumberFormat('ru-RU');
const dateTimeFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const formatAmount = (amount, currency) => {
  const normalized = Number(amount) || 0;
  if (currency === 'RUB') return `${numberFormatter.format(normalized)} ₽`;
  return `${numberFormatter.format(normalized)} ${currency}`;
};

const PaymentsPage = () => {
  const [state, setState] = useState({ loading: true, error: null, data: null });

  const load = async (offset = 0) => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const response = await api.getPage({ pageName: 'payments', params: { limit: LIMIT, offset } });
      setState({ loading: false, error: null, data: response.data });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error: error?.message || 'Не удалось загрузить платежи' }));
    }
  };

  useEffect(() => {
    load(0);
  }, []);

  const data = state.data || { items: [], total: 0, limit: LIMIT, offset: 0 };
  const items = Array.isArray(data.items) ? data.items : [];
  const offset = Number(data.offset) || 0;
  const limit = Number(data.limit) || LIMIT;
  const total = Number(data.total) || 0;
  const startIndex = total === 0 ? 0 : offset + 1;
  const endIndex = offset + items.length;
  const hasPrev = offset > 0;
  const hasNext = offset + items.length < total;

  const handlePrev = () => {
    if (!hasPrev) return;
    const nextOffset = Math.max(offset - limit, 0);
    load(nextOffset);
  };

  const handleNext = () => {
    if (!hasNext) return;
    const nextOffset = offset + limit;
    load(nextOffset);
  };

  return (
    <PageContainer>
      <Box style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <H1>Платежи</H1>
        <Text style={{ color: '#64748b' }}>
          Последние подтверждённые апгрейды тарифов. Всего записей: {numberFormatter.format(total)}
        </Text>
      </Box>

      {state.error ? (
        <MessageCard variant="error" title="Не удалось загрузить платежи">
          {state.error}
        </MessageCard>
      ) : null}

      <SectionCard style={{ padding: 0, display: 'flex', flexDirection: 'column', overflow: 'visible' }}>
        <Box style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '720px' }}>
            <thead>
              <tr style={{ background: '#f8fafc', color: '#1f2937', textAlign: 'left' }}>
                <th style={{ padding: '16px 20px', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '.08em' }}>
                  Тариф
                </th>
                <th style={{ padding: '16px 20px', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '.08em' }}>
                  Сумма
                </th>
                <th style={{ padding: '16px 20px', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '.08em' }}>
                  Пользователь
                </th>
                <th style={{ padding: '16px 20px', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '.08em' }}>
                  API-ключ
                </th>
                <th style={{ padding: '16px 20px', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '.08em' }}>
                  Дата
                </th>
                <th style={{ padding: '16px 20px', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '.08em' }}>
                  Сессия оплаты
                </th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '32px 20px', textAlign: 'center', color: '#6b7280' }}>
                    Платежей пока нет
                  </td>
                </tr>
              ) : (
                items.map((payment) => (
                  <tr key={payment.id} style={{ borderTop: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '16px 20px' }}>
                      <Text style={{ fontWeight: 600 }}>{payment.planTitle || payment.plan}</Text>
                      <Text style={{ color: '#6b7280', marginTop: '4px' }}>Тариф: {payment.plan}</Text>
                    </td>
                    <td style={{ padding: '16px 20px', fontWeight: 600 }}>{formatAmount(payment.amount, payment.currency)}</td>
                    <td style={{ padding: '16px 20px' }}>
                      <Text style={{ fontWeight: 600 }}>{payment.user?.email || '—'}</Text>
                      <Text style={{ color: '#6b7280', marginTop: '4px' }}>ID: {payment.user?.id || '—'}</Text>
                    </td>
                    <td style={{ padding: '16px 20px' }}>
                      <Text>…{payment.apiKey?.keyTail || '—'}</Text>
                      {payment.apiKey?.previousPlan ? (
                        <Text style={{ color: '#6b7280', marginTop: '4px' }}>
                          Был план: {payment.apiKey.previousPlan}
                        </Text>
                      ) : null}
                    </td>
                    <td style={{ padding: '16px 20px' }}>
                      {payment.createdAt ? dateTimeFormatter.format(new Date(payment.createdAt)) : '—'}
                    </td>
                    <td style={{ padding: '16px 20px', fontFamily: 'monospace', fontSize: '13px' }}>
                      {payment.sessionId}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Box>

        <Box
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '18px 24px',
            borderTop: '1px solid #e5e7eb',
            flexWrap: 'wrap',
            gap: '12px',
            background: '#f8fafc',
          }}
        >
          <Text style={{ color: '#64748b', fontSize: '14px' }}>
            Показаны {startIndex ? `${startIndex}–${endIndex}` : '0'} из {numberFormatter.format(total)}
          </Text>
          <Box style={{ display: 'flex', gap: '12px' }}>
            <Button size="sm" variant="outlined" disabled={!hasPrev || state.loading} onClick={handlePrev}>
              ← Назад
            </Button>
            <Button size="sm" variant="contained" disabled={!hasNext || state.loading} onClick={handleNext}>
              Далее →
            </Button>
          </Box>
        </Box>
      </SectionCard>

      {state.loading ? (
        <Box style={{ display: 'flex', justifyContent: 'center', padding: '24px 0' }}>
          <Loader />
        </Box>
      ) : null}
    </PageContainer>
  );
};

export default PaymentsPage;
