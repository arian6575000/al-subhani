import React, { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { Repo } from '../../db/repo';
import { useLoad } from '../../lib/hooks';
import { Fmt } from '../../lib/format';
import { billText, openWhatsApp } from '../../lib/messages';
import { printHtml, sharePdf } from '../../lib/print';
import { billHtml } from '../../lib/receiptHtml';
import { C } from '../../lib/theme';
import { useCan } from '../../license/LicenseGate';
import { Button, Card, Empty, Field, IconButton, KV, ListItem, Loading, Muted, NumField, Pill, Row, Screen, SectionLabel, Sheet, T } from '../../ui/kit';
import { PaymentSheet } from '../../ui/sheets';

export default function BillDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const bid = Number(id);
  const { t, lang, settings, toast, confirm } = useApp();
  const can = useCan();
  const [payOpen, setPayOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [ef, setEf] = useState({ fee: '', discount: '', notes: '' });
  const [data, reload] = useLoad(async () => {
    const b = await Repo.getBill(bid);
    if (!b) return { b: null, p: null, pays: [], v: null };
    return { b, p: await Repo.getPatient(b.patientId), pays: await Repo.listPayments({ billId: bid }), v: b.visitId ? await Repo.getVisit(b.visitId) : null };
  }, [bid]);
  if (!data) return <Screen back><Loading /></Screen>;
  if (!data.b || !data.p) return <Screen back title={t('notFound')}><Empty icon="alert-circle-outline" title={t('notFound')} /></Screen>;
  const { b, p, pays, v } = data;
  const canPay = can('accounts.billing');

  const html = () => billHtml({ bill: b, patient: p, visit: v, payments: pays, settings, lang });
  const run = (fn: () => Promise<unknown>) => async () => { try { await fn(); } catch (e: any) { if (!String(e?.message).toLowerCase().includes('cancel')) toast(t('shareFailed'), 'error'); } };
  const wa = async () => { if (!(await openWhatsApp(p.phone, billText(b, p, settings, lang), settings.countryCode))) toast(t('noWhatsApp'), 'error'); };
  const openEdit = () => { setEf({ fee: String(b.fee), discount: b.discount ? String(b.discount) : '', notes: b.notes }); setEditOpen(true); };
  const saveEdit = async () => { await Repo.updateBill(bid, { fee: Number(ef.fee) || 0, discount: Number(ef.discount) || 0, notes: ef.notes }); setEditOpen(false); toast(t('saved'), 'success'); reload(); };
  const delPay = async (payId: number) => { if (await confirm(t('deletePaymentMsg'), { danger: true, okLabel: t('delete') })) { await Repo.deletePayment(payId); reload(); } };
  const delBill = async () => {
    if (!(await confirm(t('deleteBillMsg'), { danger: true, okLabel: t('delete') }))) return;
    await Repo.deleteBill(bid); toast(t('deleted'), 'success'); router.replace(`/patient/${p.id}`);
  };

  return (
    <Screen back title={b.billNumber} subtitle={p.name} onRefresh={reload} padBottom={60}
      right={canPay ? <Row gap={8}><IconButton label={t('edit')} icon="create-outline" onPress={openEdit} /><IconButton label={t('delete')} icon="trash-outline" color={C.danger} onPress={delBill} /></Row> : undefined}>
      <Card strong>
        <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
          <Muted>{Fmt.date(b.date, lang)}</Muted>
          {b.balance > 0 ? <Pill tone="red" label={t('due')} /> : <Pill tone="mint" label={t('paidFull')} />}
        </Row>
        <KV k={t('consultationFee')} v={Fmt.money(b.fee)} />
        {v?.items.filter((i) => i.price > 0).map((i, n) => <KV key={n} k={i.medicine} v={Fmt.money(i.price)} />)}
        {b.medicines > 0 && !(v?.items.some((i) => i.price > 0)) ? <KV k={t('medicines')} v={Fmt.money(b.medicines)} /> : null}
        {b.discount > 0 ? <KV k={t('discount')} v={`- ${Fmt.money(b.discount)}`} /> : null}
        <KV k={t('total')} v={Fmt.money(b.total)} />
        <KV k={t('paid')} v={Fmt.money(b.paid)} vColor={C.success} />
        <KV k={t('balance')} v={Fmt.money(b.balance)} vColor={b.balance > 0 ? C.danger : C.success} />
        {b.notes ? <Muted style={{ marginTop: 8 }}>{b.notes}</Muted> : null}
      </Card>

      {canPay && b.balance > 0 ? <Button icon="cash" label={`${t('receivePayment')} · ${Fmt.money(b.balance)}`} onPress={() => setPayOpen(true)} style={{ marginBottom: 12 }} /> : null}

      <SectionLabel>{t('payments')}</SectionLabel>
      {!pays.length ? <Card><Muted center>{t('noPayments')}</Muted></Card> : (
        <Card flush>
          {pays.map((y, i) => (
            <ListItem key={y.id} last={i === pays.length - 1} title={Fmt.money(y.amount)} sub={`${Fmt.date(y.date, lang, true)} · ${t(y.method)}${y.note ? ` · ${y.note}` : ''}`}
              trail={canPay ? <IconButton label={t('delete')} icon="trash-outline" size={18} color={C.danger} onPress={() => delPay(y.id)} style={{ width: 38, height: 38 }} /> : undefined} />
          ))}
        </Card>
      )}

      <SectionLabel>{t('share')}</SectionLabel>
      <Row gap={10} wrap>
        {can('print.documents') ? <Button block small variant="ghost" icon="print" label={t('print')} onPress={run(() => printHtml(html()))} /> : null}
        {can('print.documents') ? <Button block small variant="ghost" icon="document" label="PDF" onPress={run(() => sharePdf(html(), b.billNumber))} /> : null}
        <Button block small variant="ghost" icon="logo-whatsapp" label="WhatsApp" onPress={wa} />
      </Row>

      <PaymentSheet visible={payOpen} onClose={() => setPayOpen(false)} patientId={p.id} billId={bid} onSaved={reload} />
      <Sheet visible={editOpen} onClose={() => setEditOpen(false)} title={t('editBill')}>
        <Row align="flex-start">
          <NumField label={t('consultationFee')} value={ef.fee} onChangeText={(v) => setEf((x) => ({ ...x, fee: v }))} style={{ flex: 1 }} />
          <NumField label={t('discount')} value={ef.discount} onChangeText={(v) => setEf((x) => ({ ...x, discount: v }))} style={{ flex: 1 }} />
        </Row>
        <Field label={t('note')} value={ef.notes} onChangeText={(v) => setEf((x) => ({ ...x, notes: v }))} />
        <Row><Button block variant="ghost" label={t('cancel')} onPress={() => setEditOpen(false)} /><Button block label={t('save')} onPress={saveEdit} /></Row>
      </Sheet>
    </Screen>
  );
}
