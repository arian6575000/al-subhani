import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Repo } from '../db/repo';
import type { BillRow } from '../db/types';
import { Fmt } from '../lib/format';
import { todayStr } from '../lib/dates';
import { useApp } from '../ctx/AppContext';
import { C } from '../lib/theme';
import { Button, Card, DateField, Field, NumField, Row, Segmented, SelectField, Sheet, T } from './kit';

/** Receive a payment from a patient, against one bill or (no bill) on the patient's general account. */
export function PaymentSheet({ visible, onClose, patientId, billId, onSaved }: { visible: boolean; onClose: () => void; patientId: number; billId?: number | null; onSaved: () => void }) {
  const { t, toast } = useApp();
  const [open, setOpen] = useState<BillRow[]>([]);
  const [bill, setBill] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayStr());
  const [method, setMethod] = useState<'cash' | 'online'>('cash');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!visible) return;
    (async () => {
      const all = await Repo.listBills({ patientId });
      const owing = all.filter((b) => b.balance > 0);
      const preset = billId ? all.find((b) => b.id === billId) : owing.length === 1 ? owing[0] : undefined;
      setOpen(owing.concat(preset && !owing.includes(preset) ? [preset] : []));
      setBill(preset ? String(preset.id) : '');
      setAmount(preset && preset.balance > 0 ? String(preset.balance) : '');
      setDate(todayStr()); setMethod('cash'); setNote('');
    })();
  }, [visible, patientId, billId]);

  const save = async () => {
    const a = Number(amount);
    if (!(a > 0)) { toast(t('amountRequired'), 'error'); return; }
    await Repo.addPayment({ patientId, billId: bill ? Number(bill) : null, amount: a, date: date || todayStr(), method, note });
    onClose(); toast(t('saved'), 'success'); onSaved();
  };
  return (
    <Sheet visible={visible} onClose={onClose} title={t('receivePayment')} scroll>
      <SelectField label={t('forBill')} value={bill}
        options={[{ value: '', label: t('generalAccount') }, ...open.map((b) => ({ value: String(b.id), label: `${b.billNumber} · ${t('balance')} ${Fmt.money(b.balance)}` }))]}
        onChange={(v) => { setBill(v); const x = open.find((b) => String(b.id) === v); setAmount(x ? String(x.balance) : ''); }} />
      <Row align="flex-start">
        <NumField label={`${t('amount')} *`} value={amount} onChangeText={setAmount} style={{ flex: 1 }} />
        <DateField label={t('date')} value={date} onChange={setDate} />
      </Row>
      <View style={{ marginBottom: 14 }}>
        <T size={12.5} bold color={C.soft} style={{ marginBottom: 6 }}>{t('payMethod')}</T>
        <Segmented value={method} onChange={setMethod} items={[['cash', t('cash')], ['online', t('online')]]} />
      </View>
      <Field label={t('note')} value={note} onChangeText={setNote} />
      <Row><Button block variant="ghost" label={t('cancel')} onPress={onClose} /><Button block label={t('save')} onPress={save} /></Row>
    </Sheet>
  );
}

/** Shows a ready-made message (follow-up / balance reminder) before it is sent over WhatsApp. */
export function MessageSheet({ visible, title, text, onSkip, onSend }: { visible: boolean; title: string; text: string; onSkip: () => void; onSend: () => void }) {
  const { t } = useApp();
  return (
    <Sheet visible={visible} onClose={onSkip} title={title}>
      <Card><T size={14.5} selectable>{text}</T></Card>
      <Row><Button block variant="ghost" label={t('skip')} onPress={onSkip} /><Button block icon="logo-whatsapp" label="WhatsApp" onPress={onSend} /></Row>
    </Sheet>
  );
}
