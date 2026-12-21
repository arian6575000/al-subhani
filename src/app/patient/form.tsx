import React, { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { Repo } from '../../db/repo';
import { GENDERS, Gender } from '../../db/types';
import { Button, Card, Field, NumField, Row, Screen, Segmented } from '../../ui/kit';

export default function PatientForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const pid = id ? Number(id) : 0;
  const { t, toast } = useApp();
  const [f, setF] = useState({ name: '', phone: '', gender: 'male' as Gender, age: '', address: '', allergies: '', chronic: '', notes: '' });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    if (!pid) return;
    Repo.getPatient(pid).then((p) => p && setF({ name: p.name, phone: p.phone, gender: p.gender, age: p.age == null ? '' : String(p.age), address: p.address, allergies: p.allergies, chronic: p.chronic, notes: p.notes }));
  }, [pid]);

  const save = async (thenVisit?: boolean) => {
    if (!f.name.trim()) { toast(t('nameRequired'), 'error'); return; }
    const age = f.age.trim() === '' ? null : Math.round(Number(f.age));
    if (age !== null && (isNaN(age) || age < 0 || age > 130)) { toast(t('ageInvalid'), 'error'); return; }
    setBusy(true);
    try {
      const saved = await Repo.savePatient({ id: pid || undefined, name: f.name, phone: f.phone, gender: f.gender, age, address: f.address, allergies: f.allergies, chronic: f.chronic, notes: f.notes });
      toast(t('saved'), 'success');
      if (thenVisit) router.replace({ pathname: '/visit/form', params: { patientId: String(saved) } });
      else if (pid) router.back();
      else router.replace(`/patient/${saved}`);
    } finally { setBusy(false); }
  };

  return (
    <Screen back title={t(pid ? 'editPatient' : 'addPatient')} padBottom={60}>
      <Card>
        <Field label={`${t('name')} *`} value={f.name} onChangeText={(v) => set('name', v)} placeholder={t('namePh')} autoFocus={!pid} />
        <Row align="flex-start">
          <Field label={t('phone')} value={f.phone} onChangeText={(v) => set('phone', v)} keyboardType="phone-pad" ltr style={{ flex: 2 }} />
          <NumField label={t('age')} value={f.age} onChangeText={(v) => set('age', v.replace(/\D/g, '').slice(0, 3))} keyboardType="number-pad" style={{ flex: 1 }} />
        </Row>
        <Segmented value={f.gender} onChange={(g) => set('gender', g)} items={GENDERS.map((g) => [g, t(`g_${g}`)] as [Gender, string])} />
        <Field label={t('address')} value={f.address} onChangeText={(v) => set('address', v)} style={{ marginTop: 14 }} />
      </Card>
      <Card>
        <Field label={t('allergies')} value={f.allergies} onChangeText={(v) => set('allergies', v)} placeholder={t('allergiesPh')} />
        <Field label={t('chronic')} value={f.chronic} onChangeText={(v) => set('chronic', v)} placeholder={t('chronicPh')} />
        <Field label={t('notes')} value={f.notes} onChangeText={(v) => set('notes', v)} multiline style={{ marginBottom: 0 }} />
      </Card>
      <Row>
        {!pid ? <Button block variant="ghost" label={t('saveAndVisit')} onPress={() => save(true)} disabled={busy} /> : null}
        <Button block icon="checkmark" label={t('save')} onPress={() => save()} loading={busy} />
      </Row>
    </Screen>
  );
}
