import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { Repo } from '../../db/repo';
import { useLoad } from '../../lib/hooks';
import { Fmt } from '../../lib/format';
import { todayStr } from '../../lib/dates';
import { C, TONES } from '../../lib/theme';
import { Card, Chips, Empty, ListItem, Loading, Muted, Pill, Row, Screen, T } from '../../ui/kit';

export default function Bills() {
  const { t, lang } = useApp();
  const [f, setF] = useState<'due' | 'all'>('due');
  const [data, reload] = useLoad(async () => {
    const now = new Date();
    const [bills, month, stats] = await Promise.all([Repo.listBills(), Repo.monthIncome(now.getFullYear(), now.getMonth()), Repo.dashboardStats()]);
    return { bills, month, today: stats.todayIncome, outstanding: stats.outstanding, debtors: stats.debtors };
  }, []);
  const rows = (data?.bills || []).filter((b) => (f === 'due' ? b.balance > 0 : true));
  return (
    <Screen title={t('navBills')} onRefresh={reload} padBottom={130}>
      {!data ? <Loading /> : (
        <>
          <Card strong>
            <Muted style={{ fontWeight: '600' }}>{t('outstandingTotal')}</Muted>
            <T size={32} bold color={data.outstanding > 0 ? C.danger : TONES.mint.fg}>{Fmt.money(data.outstanding)}</T>
            <Muted style={{ marginTop: 2 }}>{`${data.debtors} ${t('patientsOwe')}`}</Muted>
          </Card>
          <Row gap={12} style={{ marginBottom: 14 }}>
            <Card style={{ flex: 1, marginBottom: 0 }}><Muted>{t('todayIncome')}</Muted><T bold size={18} color={TONES.mint.fg}>{Fmt.money(data.today)}</T></Card>
            <Card style={{ flex: 1, marginBottom: 0 }}><Muted>{t('monthIncome')}</Muted><T bold size={18} color={TONES.amber.fg}>{Fmt.money(data.month)}</T></Card>
          </Row>
          <Chips value={f} onChange={setF} items={[['due', t('outstanding')], ['all', t('allBills')]]} />
          {!rows.length ? <Empty icon="receipt-outline" title={t(f === 'due' ? 'noOutstanding' : 'noBills')} text={t(f === 'due' ? 'noOutstandingHint' : 'noBillsHint')} /> : (
            <Card flush>
              {rows.map((b, i) => (
                <ListItem key={b.id} last={i === rows.length - 1} title={b.patientName} sub={`${b.billNumber} · ${Fmt.date(b.date, lang, true)}`}
                  trail={<View style={{ alignItems: lang === 'ur' ? 'flex-start' : 'flex-end', gap: 4 }}><T bold size={14}>{Fmt.money(b.total)}</T>{b.balance > 0 ? <Pill tone="red" label={`${t('due')} ${Fmt.money(b.balance)}`} /> : <Pill tone="mint" label={t('paidFull')} />}</View>}
                  onPress={() => router.push(`/bill/${b.id}`)} />
              ))}
            </Card>
          )}
          <Muted center style={{ marginTop: 6 }}>{Fmt.date(todayStr(), lang)}</Muted>
        </>
      )}
    </Screen>
  );
}
