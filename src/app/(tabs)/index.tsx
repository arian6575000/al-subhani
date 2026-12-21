import React, { useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { Repo } from '../../db/repo';
import { useLoad } from '../../lib/hooks';
import { Fmt } from '../../lib/format';
import { daysFromToday, parseYmd, todayStr } from '../../lib/dates';
import { followUpMessage, openWhatsApp } from '../../lib/messages';
import { C, TONES } from '../../lib/theme';
import { Avatar, Button, Card, Credit, Empty, IconButton, ListItem, Loading, Muted, Pill, Row, Screen, SectionLabel, T } from '../../ui/kit';
import { MessageSheet } from '../../ui/sheets';

const DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAYS_UR = ['اتوار', 'پیر', 'منگل', 'بدھ', 'جمعرات', 'جمعہ', 'ہفتہ'];

export default function Home() {
  const { t, lang, settings, toast } = useApp();
  const [st, reload] = useLoad(() => Repo.dashboardStats(), []);
  const [msg, setMsg] = useState<{ phone: string; text: string; name: string } | null>(null);
  const hour = new Date().getHours();
  const greet = hour < 12 ? t('goodMorning') : hour < 18 ? t('goodAfternoon') : t('goodEvening');

  const remind = (f: { name: string; phone: string; date: string }) => setMsg({ phone: f.phone, name: f.name, text: followUpMessage(settings, lang, f.name, f.date) });
  const send = async () => {
    if (!msg) return;
    const ok = await openWhatsApp(msg.phone, msg.text, settings.countryCode);
    setMsg(null);
    if (!ok) toast(t('noWhatsApp'), 'error');
  };
  const when = (d: string) => { const n = daysFromToday(d); return n === 0 ? t('today') : n === 1 ? t('tomorrow') : n !== null && n < 0 ? `${t('overdue')} · ${Fmt.date(d, lang, true)}` : Fmt.date(d, lang, true); };

  const max = Math.max(1, ...(st?.week || []).map((w) => w.amount));
  return (
    <Screen onRefresh={reload} padBottom={130}>
      <Row style={{ justifyContent: 'space-between', marginBottom: 14 }}>
        <View style={{ flex: 1 }}>
          <Muted style={{ fontWeight: '600' }}>{`${greet} · ${Fmt.date(todayStr(), lang)}`}</Muted>
          <T size={26} bold numberOfLines={1}>{settings.hakimName ? `${t('hakim')} ${settings.hakimName}` : lang === 'ur' && settings.clinicNameUr ? settings.clinicNameUr : settings.clinicName}</T>
        </View>
        <IconButton label={t('navSettings')} icon="settings-outline" onPress={() => router.push('/settings')} />
      </Row>

      {!st ? <Loading /> : (
        <>
          <Card strong>
            <Row style={{ justifyContent: 'space-between' }} align="flex-start">
              <View>
                <Muted style={{ fontWeight: '600' }}>{t('todayIncome')}</Muted>
                <T size={32} bold color={TONES.mint.fg}>{Fmt.money(st.todayIncome)}</T>
              </View>
              <View style={{ gap: 6, alignItems: lang === 'ur' ? 'flex-start' : 'flex-end' }}>
                <Pill tone="mint" label={`${st.todayVisits.length} ${t('visitsToday')}`} />
                <Pill tone={st.outstanding > 0 ? 'red' : 'mint'} label={`${t('pending')} ${Fmt.money(st.outstanding)}`} />
              </View>
            </Row>
            <Row gap={8} align="flex-end" style={{ height: 68, marginTop: 14 }}>
              {st.week.map((w, i) => (
                <View key={w.date} accessibilityLabel={`${w.date}: ${Fmt.money(w.amount)}`} style={{ flex: 1, height: Math.max(6, Math.round((w.amount / max) * 64)), borderRadius: 9, backgroundColor: i === 6 ? C.primary : 'rgba(255,255,255,0.28)' }} />
              ))}
            </Row>
            <Row gap={8} style={{ marginTop: 4 }}>
              {st.week.map((w, i) => <T key={w.date} size={10.5} center bold={i === 6} color={i === 6 ? TONES.mint.fg : C.faint} style={{ flex: 1 }}>{(lang === 'ur' ? DAYS_UR : DAYS_EN)[parseYmd(w.date).getDay()]}</T>)}
            </Row>
          </Card>

          <Row gap={10} style={{ marginBottom: 6 }}>
            <QuickAction icon="person-add" label={t('newPatient')} tone="mint" onPress={() => router.push('/patient/form')} />
            <QuickAction icon="document-text" label={t('newVisit')} tone="amber" onPress={() => router.push('/visit/form')} />
            <QuickAction icon="cash" label={t('billsPayments')} tone="sky" onPress={() => router.push('/bills')} />
          </Row>

          <SectionLabel>{t('todayVisits')}</SectionLabel>
          {st.todayVisits.length ? (
            <Card flush>
              {st.todayVisits.map((v, i) => (
                <ListItem key={v.id} last={i === st.todayVisits.length - 1} left={<Avatar text={Fmt.initials(v.name)} />} title={v.name} sub={v.text || undefined}
                  trail={<Ionicons name={lang === 'ur' ? 'chevron-back' : 'chevron-forward'} size={18} color={C.faint} />} onPress={() => router.push(`/visit/${v.id}`)} />
              ))}
            </Card>
          ) : <Empty icon="calendar-outline" title={t('noVisitsToday')} text={t('noVisitsTodayHint')} action={<Button small label={t('newVisit')} icon="add" onPress={() => router.push('/visit/form')} />} />}

          <SectionLabel>{t('followUpsDue')}</SectionLabel>
          {st.followUps.length ? (
            <Card flush>
              {st.followUps.map((f, i) => (
                <ListItem key={f.visitId} last={i === st.followUps.length - 1} left={<Avatar text={Fmt.initials(f.name)} />} title={f.name}
                  sub={<Muted color={daysFromToday(f.date)! < 0 ? C.danger : C.faint}>{when(f.date)}</Muted>}
                  trail={f.phone ? <IconButton label={t('sendReminder')} icon="logo-whatsapp" color={C.primary} onPress={() => remind(f)} /> : undefined}
                  onPress={() => router.push(`/patient/${f.patientId}`)} />
              ))}
            </Card>
          ) : <Card><Muted center>{t('noFollowUps')}</Muted></Card>}
        </>
      )}
      <Credit />
      <MessageSheet visible={!!msg} title={t('sendReminder')} text={msg?.text || ''} onSkip={() => setMsg(null)} onSend={send} />
    </Screen>
  );
}

function QuickAction({ icon, label, tone, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; tone: keyof typeof TONES; onPress: () => void }) {
  return (
    <View style={{ flex: 1 }}>
      <Card onPress={onPress} style={{ alignItems: 'center', paddingHorizontal: 6, marginBottom: 0 }}>
        <View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: TONES[tone].bg, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon} size={22} color={TONES[tone].fg} /></View>
        <T size={12.5} bold center numberOfLines={2} style={{ marginTop: 6 }}>{label}</T>
      </Card>
    </View>
  );
}
