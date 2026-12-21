import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { Repo } from '../../db/repo';
import { RxItem, Temperament, TEMPERAMENTS, billTotal, rxTotal } from '../../db/types';
import { Fmt } from '../../lib/format';
import { addDays, todayStr } from '../../lib/dates';
import { C } from '../../lib/theme';
import { Button, Card, ChipPicker, DateField, Empty, Field, IconButton, KV, Muted, NumField, Row, Screen, SectionLabel, Segmented, SelectField, Sheet, T } from '../../ui/kit';

const FREQ = ['freq1', 'freq2', 'freq3', 'freq4', 'freqNight'];
const INSTR = ['inst1', 'inst2', 'inst3', 'inst4'];
const blank = (): RxItem => ({ medicine: '', dose: '', frequency: '', days: 0, instructions: '', price: 0 });

export default function VisitForm() {
  const params = useLocalSearchParams<{ id?: string; patientId?: string }>();
  const vid = params.id ? Number(params.id) : 0;
  const { t, lang, settings, toast } = useApp();
  const [patientId, setPatientId] = useState(params.patientId || '');
  const [patients, setPatients] = useState<{ value: string; label: string; sub?: string }[]>([]);
  const [date, setDate] = useState(todayStr());
  const [complaint, setComplaint] = useState('');
  const [temperament, setTemperament] = useState<Temperament>('');
  const [pulse, setPulse] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [items, setItems] = useState<RxItem[]>([]);
  const [diet, setDiet] = useState('');
  const [nextVisit, setNextVisit] = useState('');
  const [fee, setFee] = useState(String(settings.defaultFee || 0));
  const [discount, setDiscount] = useState('');
  const [paid, setPaid] = useState('');
  const [method, setMethod] = useState<'cash' | 'online'>('cash');
  const [edit, setEdit] = useState<{ idx: number; item: RxItem } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { Repo.listPatients().then((l) => setPatients(l.map((p) => ({ value: String(p.id), label: p.name, sub: p.phone || undefined })))); }, []);
  useEffect(() => {
    if (!vid) return;
    Repo.getVisit(vid).then((v) => {
      if (!v) return;
      setPatientId(String(v.patientId)); setDate(v.date); setComplaint(v.complaint); setTemperament(v.temperament); setPulse(v.pulse);
      setDiagnosis(v.diagnosis); setItems(v.items); setDiet(v.diet); setNextVisit(v.nextVisit);
    });
  }, [vid]);

  const meds = useMemo(() => rxTotal(items.filter((i) => i.medicine.trim())), [items]);
  const total = billTotal({ fee: Number(fee) || 0, medicines: meds, discount: Number(discount) || 0 });
  const paidNum = Number(paid) || 0;

  const repeatLast = async () => {
    if (!patientId) { toast(t('selectPatientErr'), 'error'); return; }
    const last = await Repo.lastVisitItems(Number(patientId));
    if (!last.length) { toast(t('noPreviousRx'), 'error'); return; }
    setItems(last.map((i) => ({ ...i, id: undefined })));
  };
  const saveItem = () => {
    if (!edit) return;
    if (!edit.item.medicine.trim()) { toast(t('medicineRequired'), 'error'); return; }
    setItems((l) => (edit.idx >= 0 ? l.map((x, i) => (i === edit.idx ? edit.item : x)) : [...l, edit.item]));
    setEdit(null);
  };

  const save = async () => {
    if (!patientId) { toast(t('selectPatientErr'), 'error'); return; }
    if (!complaint.trim() && !diagnosis.trim() && !items.some((i) => i.medicine.trim())) { toast(t('visitEmptyErr'), 'error'); return; }
    if (!vid && paidNum > total) { toast(t('overpayErr'), 'error'); return; }
    setBusy(true);
    try {
      const r = await Repo.saveVisit(
        { id: vid || undefined, patientId: Number(patientId), date, complaint, temperament, pulse, diagnosis, diet, nextVisit, items },
        vid ? undefined : { fee: Number(fee) || 0, discount: Number(discount) || 0, paidNow: paidNum, method });
      toast(t('saved'), 'success');
      router.replace(`/visit/${r.visitId}`);
    } catch (e: any) { toast(String(e?.message || e), 'error'); } finally { setBusy(false); }
  };

  const setE = (k: keyof RxItem, v: string | number) => setEdit((e) => (e ? { ...e, item: { ...e.item, [k]: v } } : e));
  return (
    <Screen back title={t(vid ? 'editVisit' : 'newVisit')} padBottom={60}>
      <Card>
        {params.patientId || vid ? null : <SelectField label={`${t('patient')} *`} value={patientId} options={patients} onChange={setPatientId} searchable placeholder={t('selectPatient')} />}
        <DateField label={t('date')} value={date} onChange={setDate} />
        <Field label={t('complaint')} value={complaint} onChangeText={setComplaint} multiline placeholder={t('complaintPh')} />
        <ChipPicker label={t('temperament')} value={temperament} onChange={setTemperament} items={TEMPERAMENTS.map((m) => [m, t(`tm_${m}`)] as [Temperament, string])} />
        <Field label={t('pulse')} value={pulse} onChangeText={setPulse} placeholder={t('pulsePh')} />
        <Field label={t('diagnosis')} value={diagnosis} onChangeText={setDiagnosis} multiline style={{ marginBottom: 0 }} />
      </Card>

      <SectionLabel right={<Button small variant="ghost" icon="repeat" label={t('repeatLast')} onPress={repeatLast} />}>{`℞ ${t('prescription')}`}</SectionLabel>
      {!items.length ? <Empty icon="medkit-outline" title={t('noMedicines')} text={t('noMedicinesHint')} /> : (
        <Card flush>
          {items.map((it, i) => (
            <Pressable key={i} onPress={() => setEdit({ idx: i, item: it })} accessibilityRole="button" style={{ paddingVertical: 10, borderBottomWidth: i === items.length - 1 ? 0 : 1, borderBottomColor: C.line }}>
              <Row gap={10}>
                <View style={{ flex: 1 }}>
                  <T bold size={15}>{it.medicine}</T>
                  <Muted>{[it.dose, it.frequency, it.days ? `${it.days} ${t('days')}` : '', it.instructions].filter(Boolean).join(' · ')}</Muted>
                </View>
                {it.price > 0 ? <T bold size={14}>{Fmt.money(it.price)}</T> : null}
                <IconButton label={t('delete')} icon="close" size={18} color={C.faint} onPress={() => setItems((l) => l.filter((_x, j) => j !== i))} style={{ width: 36, height: 36 }} />
              </Row>
            </Pressable>
          ))}
        </Card>
      )}
      <Button variant="ghost" icon="add" label={t('addMedicine')} onPress={() => setEdit({ idx: -1, item: blank() })} style={{ marginBottom: 12 }} />

      <Card>
        <Field label={t('diet')} value={diet} onChangeText={setDiet} multiline placeholder={t('dietPh')} />
        <DateField label={t('nextVisit')} value={nextVisit} onChange={setNextVisit} clearable />
        <Row wrap gap={8} style={{ marginTop: -4 }}>
          {[3, 7, 14, 30].map((d) => (
            <Pressable key={d} onPress={() => setNextVisit(addDays(d, date))} accessibilityRole="button" style={{ paddingHorizontal: 14, minHeight: 44, justifyContent: 'center', borderRadius: 999, backgroundColor: C.card, borderWidth: 1, borderColor: C.cardBorder }}>
              <T size={13} bold color={C.soft}>{`+${d} ${t('days')}`}</T>
            </Pressable>
          ))}
        </Row>
      </Card>

      {!vid ? (
        <>
          <SectionLabel>{t('billing')}</SectionLabel>
          <Card>
            <Row align="flex-start">
              <NumField label={t('consultationFee')} value={fee} onChangeText={setFee} style={{ flex: 1 }} />
              <NumField label={t('discount')} value={discount} onChangeText={setDiscount} style={{ flex: 1 }} placeholder="0" />
            </Row>
            <KV k={t('medicines')} v={Fmt.money(meds)} />
            <KV k={t('total')} v={Fmt.money(total)} />
            <Row align="flex-start" style={{ marginTop: 12 }}>
              <NumField label={t('paidNow')} value={paid} onChangeText={setPaid} style={{ flex: 1 }} placeholder="0" />
              <View style={{ flex: 1, paddingTop: 22 }}><Button small variant="ghost" label={t('fullAmount')} onPress={() => setPaid(String(total))} /></View>
            </Row>
            <Segmented value={method} onChange={setMethod} items={[['cash', t('cash')], ['online', t('online')]]} />
            <KV k={t('balance')} v={Fmt.money(Math.max(0, total - paidNum))} vColor={total - paidNum > 0 ? C.danger : C.success} />
          </Card>
        </>
      ) : <Muted style={{ marginBottom: 12 }}>{t('editVisitBillHint')}</Muted>}

      <Button icon="checkmark" label={t('saveVisit')} onPress={save} loading={busy} />

      <Sheet visible={!!edit} onClose={() => setEdit(null)} title={t(edit && edit.idx >= 0 ? 'editMedicine' : 'addMedicine')} scroll>
        {edit ? (
          <>
            <Field label={`${t('medicine')} *`} value={edit.item.medicine} onChangeText={(v) => setE('medicine', v)} autoFocus placeholder={t('medicinePh')} />
            <Row align="flex-start">
              <Field label={t('dose')} value={edit.item.dose} onChangeText={(v) => setE('dose', v)} placeholder={t('dosePh')} style={{ flex: 1 }} />
              <NumField label={t('duration')} value={edit.item.days ? String(edit.item.days) : ''} onChangeText={(v) => setE('days', Math.round(Number(v.replace(/[^\d]/g, '')) || 0))} placeholder={t('days')} style={{ flex: 1 }} />
            </Row>
            <ChipPicker label={t('frequency')} value={edit.item.frequency} onChange={(v) => setE('frequency', v)} items={FREQ.map((k) => [t(k), t(k)] as [string, string])} />
            <ChipPicker label={t('instructions')} value={edit.item.instructions} onChange={(v) => setE('instructions', v)} items={INSTR.map((k) => [t(k), t(k)] as [string, string])} />
            <NumField label={`${t('price')} (${settings.currency})`} value={edit.item.price ? String(edit.item.price) : ''} onChangeText={(v) => setE('price', Number(v) || 0)} placeholder="0" />
            <Row><Button block variant="ghost" label={t('cancel')} onPress={() => setEdit(null)} /><Button block icon="checkmark" label={t('done')} onPress={saveItem} /></Row>
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}
