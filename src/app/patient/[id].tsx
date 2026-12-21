import React, { useState } from 'react';
import { Linking, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { Repo } from '../../db/repo';
import { useLoad } from '../../lib/hooks';
import { Fmt } from '../../lib/format';
import { dueMessage, openWhatsApp } from '../../lib/messages';
import { C } from '../../lib/theme';
import { Avatar, Button, Card, Empty, IconButton, ListItem, Loading, Muted, Pill, Row, Screen, SectionLabel, Segmented, T } from '../../ui/kit';
import { MessageSheet, PaymentSheet } from '../../ui/sheets';

export default function PatientProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const pid = Number(id);
  const { t, lang, settings, toast, confirm } = useApp();
  const [tab, setTab] = useState<'visits' | 'billing'>('visits');
  const [payOpen, setPayOpen] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [data, reload] = useLoad(async () => {
    const [p, visits, bills] = await Promise.all([Repo.getPatient(pid), Repo.listVisits(pid), Repo.listBills({ patientId: pid })]);
    return { p, visits, bills };
  }, [pid]);

  if (!data) return <Screen back><Loading /></Screen>;
  const { p, visits, bills } = data;
  if (!p) return <Screen back title={t('notFound')}><Empty icon="alert-circle-outline" title={t('notFound')} /></Screen>;

  const del = async () => {
    if (!(await confirm(t('deletePatientMsg'), { danger: true, okLabel: t('delete') }))) return;
    await Repo.deletePatient(pid); toast(t('deleted'), 'success'); router.replace('/patients');
  };
  const wa = async () => { if (!(await openWhatsApp(p.phone, '', settings.countryCode))) toast(t('noWhatsApp'), 'error'); };
  const sendDue = async () => { const text = msg || ''; setMsg(null); if (!(await openWhatsApp(p.phone, text, settings.countryCode))) toast(t('noWhatsApp'), 'error'); };

  return (
    <Screen back title={p.name} onRefresh={reload} padBottom={60}
      right={<Row gap={8}><IconButton label={t('editPatient')} icon="create-outline" onPress={() => router.push({ pathname: '/patient/form', params: { id: String(pid) } })} /><IconButton label={t('delete')} icon="trash-outline" color={C.danger} onPress={del} /></Row>}>
      <Card strong>
        <Row gap={14}>
          <Avatar text={Fmt.initials(p.name)} size={60} />
          <View style={{ flex: 1 }}>
            <T bold size={19} numberOfLines={1}>{p.name}</T>
            <Muted>{[p.age ? `${p.age} ${t('years')}` : '', t(`g_${p.gender}`)].filter(Boolean).join(' · ')}</Muted>
            {p.phone ? <Muted style={{ writingDirection: 'ltr' }}>{p.phone}</Muted> : null}
          </View>
        </Row>
        {p.allergies || p.chronic ? (
          <Row wrap gap={8} style={{ marginTop: 12 }}>
            {p.allergies ? <Pill tone="red" label={`${t('allergies')}: ${p.allergies}`} /> : null}
            {p.chronic ? <Pill tone="amber" label={`${t('chronic')}: ${p.chronic}`} /> : null}
          </Row>
        ) : null}
        {p.phone ? (
          <Row gap={10} style={{ marginTop: 14 }}>
            <Button block small variant="ghost" icon="call" label={t('call')} onPress={() => Linking.openURL(`tel:${p.phone}`).catch(() => {})} />
            <Button block small variant="ghost" icon="logo-whatsapp" label="WhatsApp" onPress={wa} />
          </Row>
        ) : null}
      </Card>

      <Row gap={12} style={{ marginBottom: 12 }} align="stretch">
        <Card style={{ flex: 1, marginBottom: 0 }}><Muted>{t('balanceDue')}</Muted><T bold size={20} color={p.balance > 0 ? C.danger : C.success}>{Fmt.money(p.balance)}</T></Card>
        <Card style={{ flex: 1, marginBottom: 0 }}><Muted>{t('lastVisit')}</Muted><T bold size={16}>{p.lastVisit ? Fmt.date(p.lastVisit, lang, true) : '—'}</T></Card>
      </Row>

      <Row gap={10} style={{ marginBottom: 14 }}>
        <Button block icon="add" label={t('newVisit')} onPress={() => router.push({ pathname: '/visit/form', params: { patientId: String(pid) } })} />
        {p.balance > 0 ? <Button block variant="ghost" icon="cash" label={t('receivePayment')} onPress={() => setPayOpen(true)} /> : null}
      </Row>
      {p.balance > 0 && p.phone ? <Button small variant="ghost" icon="notifications-outline" label={t('sendDueReminder')} style={{ marginBottom: 14 }} onPress={() => setMsg(dueMessage(settings, lang, p.name, p.balance))} /> : null}

      <Segmented value={tab} onChange={setTab} items={[['visits', `${t('visits')} (${visits.length})`], ['billing', `${t('billing')} (${bills.length})`]]} />

      {tab === 'visits' ? (
        <>
          <SectionLabel>{t('visitHistory')}</SectionLabel>
          {!visits.length ? <Empty icon="document-text-outline" title={t('noVisits')} text={t('noVisitsHint')} /> : (
            <Card flush>
              {visits.map((v, i) => (
                <ListItem key={v.id} last={i === visits.length - 1} title={Fmt.date(v.date, lang)} sub={v.diagnosis || v.complaint || undefined}
                  sub2={v.items.length ? v.items.map((x) => x.medicine).join(', ') : undefined}
                  trail={<Ionicons name={lang === 'ur' ? 'chevron-back' : 'chevron-forward'} size={18} color={C.faint} />} onPress={() => router.push(`/visit/${v.id}`)} />
              ))}
            </Card>
          )}
          {p.notes ? <><SectionLabel>{t('notes')}</SectionLabel><Card><T size={14}>{p.notes}</T></Card></> : null}
        </>
      ) : (
        <>
          <SectionLabel>{t('bills')}</SectionLabel>
          {!bills.length ? <Empty icon="receipt-outline" title={t('noBills')} text={t('noBillsHint')} /> : (
            <Card flush>
              {bills.map((b, i) => (
                <ListItem key={b.id} last={i === bills.length - 1} title={`${b.billNumber} · ${Fmt.money(b.total)}`} sub={Fmt.date(b.date, lang, true)}
                  trail={b.balance > 0 ? <Pill tone="red" label={`${t('due')} ${Fmt.money(b.balance)}`} /> : <Pill tone="mint" label={t('paidFull')} />} onPress={() => router.push(`/bill/${b.id}`)} />
              ))}
            </Card>
          )}
        </>
      )}

      <PaymentSheet visible={payOpen} onClose={() => setPayOpen(false)} patientId={pid} onSaved={reload} />
      <MessageSheet visible={msg !== null} title={t('sendDueReminder')} text={msg || ''} onSkip={() => setMsg(null)} onSend={sendDue} />
    </Screen>
  );
}
