import React from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { Repo } from '../../db/repo';
import { rxTotal } from '../../db/types';
import { useLoad } from '../../lib/hooks';
import { Fmt } from '../../lib/format';
import { openWhatsApp, prescriptionText } from '../../lib/messages';
import { printHtml, sharePdf } from '../../lib/print';
import { prescriptionHtml } from '../../lib/receiptHtml';
import { C } from '../../lib/theme';
import { useCan } from '../../license/LicenseGate';
import { Button, Card, Empty, IconButton, KV, Loading, Muted, Pill, Row, Screen, SectionLabel, T } from '../../ui/kit';

export default function VisitDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const vid = Number(id);
  const { t, lang, settings, toast, confirm } = useApp();
  const canPrint = useCan()('print.documents');
  const [data, reload] = useLoad(async () => {
    const v = await Repo.getVisit(vid);
    if (!v) return { v: null, p: null, bill: null };
    return { v, p: await Repo.getPatient(v.patientId), bill: await Repo.billForVisit(vid) };
  }, [vid]);
  if (!data) return <Screen back><Loading /></Screen>;
  const { v, p, bill } = data;
  if (!v || !p) return <Screen back title={t('notFound')}><Empty icon="alert-circle-outline" title={t('notFound')} /></Screen>;

  const html = () => prescriptionHtml({ visit: v, patient: p, settings, lang });
  const run = (fn: () => Promise<unknown>) => async () => { try { await fn(); } catch (e: any) { if (!String(e?.message).toLowerCase().includes('cancel')) toast(t('shareFailed'), 'error'); } };
  const wa = async () => { if (!(await openWhatsApp(p.phone, prescriptionText(v, p, settings, lang), settings.countryCode))) toast(t('noWhatsApp'), 'error'); };
  const del = async () => {
    if (!(await confirm(t(bill ? 'deleteVisitBillMsg' : 'deleteVisitMsg'), { danger: true, okLabel: t('delete') }))) return;
    await Repo.deleteVisit(vid); toast(t('deleted'), 'success'); router.replace(`/patient/${p.id}`);
  };

  return (
    <Screen back title={p.name} subtitle={Fmt.date(v.date, lang)} onRefresh={reload} padBottom={60}
      right={<Row gap={8}><IconButton label={t('editVisit')} icon="create-outline" onPress={() => router.push({ pathname: '/visit/form', params: { id: String(vid) } })} /><IconButton label={t('delete')} icon="trash-outline" color={C.danger} onPress={del} /></Row>}>
      <Card strong>
        {v.complaint ? <><Muted style={{ fontWeight: '600' }}>{t('complaint')}</Muted><T size={15} style={{ marginBottom: 10 }}>{v.complaint}</T></> : null}
        {v.temperament ? <KV k={t('temperament')} v={t(`tm_${v.temperament}`)} /> : null}
        {v.pulse ? <KV k={t('pulse')} v={v.pulse} /> : null}
        {v.diagnosis ? <KV k={t('diagnosis')} v={v.diagnosis} /> : null}
        {v.nextVisit ? <KV k={t('nextVisit')} v={Fmt.date(v.nextVisit, lang)} vColor={C.accent} /> : null}
      </Card>

      {v.items.length ? (
        <>
          <SectionLabel>{`℞ ${t('prescription')}`}</SectionLabel>
          <Card flush>
            {v.items.map((it, i) => (
              <View key={it.id ?? i} style={{ paddingVertical: 10, borderBottomWidth: i === v.items.length - 1 ? 0 : 1, borderBottomColor: C.line }}>
                <Row gap={8} style={{ justifyContent: 'space-between' }}>
                  <T bold size={15} style={{ flex: 1 }}>{`${i + 1}. ${it.medicine}`}</T>
                  {it.price > 0 ? <T size={13.5} bold>{Fmt.money(it.price)}</T> : null}
                </Row>
                <Muted>{[it.dose, it.frequency, it.days ? `${it.days} ${t('days')}` : '', it.instructions].filter(Boolean).join(' · ')}</Muted>
              </View>
            ))}
            {rxTotal(v.items) > 0 ? <Row style={{ justifyContent: 'space-between', paddingVertical: 10 }}><T bold>{t('medicines')}</T><T bold>{Fmt.money(rxTotal(v.items))}</T></Row> : null}
          </Card>
        </>
      ) : null}

      {v.diet ? <><SectionLabel>{t('diet')}</SectionLabel><Card><T size={14.5}>{v.diet}</T></Card></> : null}

      {bill ? (
        <>
          <SectionLabel>{t('bill')}</SectionLabel>
          <Card onPress={() => router.push(`/bill/${bill.id}`)}>
            <Row style={{ justifyContent: 'space-between' }}>
              <View><T bold size={15}>{bill.billNumber}</T><Muted>{`${t('total')} ${Fmt.money(bill.total)}`}</Muted></View>
              {bill.balance > 0 ? <Pill tone="red" label={`${t('due')} ${Fmt.money(bill.balance)}`} /> : <Pill tone="mint" label={t('paidFull')} />}
            </Row>
          </Card>
        </>
      ) : null}

      <SectionLabel>{t('share')}</SectionLabel>
      <Row gap={10} wrap>
        {canPrint ? <Button block small variant="ghost" icon="print" label={t('print')} onPress={run(() => printHtml(html()))} /> : null}
        {canPrint ? <Button block small variant="ghost" icon="document" label="PDF" onPress={run(() => sharePdf(html(), `${p.name} ${v.date}`))} /> : null}
        <Button block small variant="ghost" icon="logo-whatsapp" label="WhatsApp" onPress={wa} />
      </Row>
    </Screen>
  );
}
