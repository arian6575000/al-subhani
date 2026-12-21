import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { useCan } from '../../license/LicenseGate';
import { Button, Card, Credit, Field, ListItem, Muted, NumField, Row, Screen, SectionLabel, Segmented, SelectField, Sheet, T } from '../../ui/kit';
import { usePinPrompt } from '../../ui/PinPrompt';
import { useApp } from '../../ctx/AppContext';
import type { Settings } from '../../db/types';
import { biometricAvailable, biometricEnabled, biometricUnlock, hasPin, removePin, setBiometric, setPin, verifyPin } from '../../lib/lock';
import { cancelReminders, ensureNotifyPermission } from '../../lib/notify';
import { C } from '../../lib/theme';

export default function SettingsScreen() {
  const canBackup = useCan()('backup.export');
  const { t, lang, settings, saveSettings, setLang, toast, refreshReminders } = useApp();
  const [f, setF] = useState<Settings>(settings);
  const [feeText, setFeeText] = useState(String(settings.defaultFee));
  const [pinOn, setPinOn] = useState(false);
  const [pinMenu, setPinMenu] = useState(false);
  const [bioOk, setBioOk] = useState(false);
  const [bioOn, setBioOn] = useState(false);
  const [pinEl, askPin] = usePinPrompt();

  useEffect(() => { setF(settings); setFeeText(String(settings.defaultFee)); }, [settings]);
  useEffect(() => { hasPin().then(setPinOn); biometricAvailable().then(setBioOk); biometricEnabled().then(setBioOn); }, []);
  const toggleBio = async () => {
    if (!bioOn && !(await biometricUnlock(t('useBiometric')))) return;
    await setBiometric(!bioOn); setBioOn(!bioOn);
  };
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setF((p) => ({ ...p, [k]: v }));

  const save = async () => {
    const fee = Number(feeText);
    if (isNaN(fee) || fee < 0) { toast(t('amountRequired'), 'error'); return; }
    await saveSettings({ ...f, defaultFee: fee, clinicName: f.clinicName.trim() || 'Al Subhani' });
    toast(t('saved'), 'success');
  };

  const toggleNotify = async () => {
    if (settings.notifyEnabled) { await saveSettings({ ...settings, notifyEnabled: false }); await cancelReminders(); toast(t('saved'), 'success'); return; }
    if (!(await ensureNotifyPermission())) { toast(t('notifDenied'), 'error'); return; }
    await saveSettings({ ...settings, notifyEnabled: true });
    setTimeout(refreshReminders, 100);
    toast(t('saved'), 'success');
  };

  const newPin = async () => {
    const a = await askPin(t('newPin')); if (!a) return;
    const b = await askPin(t('confirmPin')); if (!b) return;
    if (a !== b) { toast(t('pinMismatch'), 'error'); return; }
    await setPin(a); setPinOn(true); toast(t('pinSet'), 'success');
  };
  const pinAction = async () => {
    if (!pinOn) { await newPin(); return; }
    const cur = await askPin(t('enterCurrentPin')); if (!cur) return;
    if (!(await verifyPin(cur))) { toast(t('wrongPin'), 'error'); return; }
    setPinMenu(true);
  };

  return (
    <Screen title={t('navSettings')} padBottom={130}>
      <SectionLabel>{t('language')}</SectionLabel>
      <Card><Segmented value={lang} onChange={(l) => setLang(l)} items={[['en', 'English'], ['ur', 'اردو']]} /></Card>

      <SectionLabel>{t('clinicInfo')}</SectionLabel>
      <Card>
        <Field label={t('clinicNameEn')} value={f.clinicName} onChangeText={(v) => set('clinicName', v)} ltr />
        <Field label={t('clinicNameUr')} value={f.clinicNameUr} onChangeText={(v) => set('clinicNameUr', v)} />
        <Field label={t('hakimName')} value={f.hakimName} onChangeText={(v) => set('hakimName', v)} />
        <Field label={t('phone')} value={f.phone} onChangeText={(v) => set('phone', v)} keyboardType="phone-pad" ltr />
        <Field label={t('address')} value={f.address} onChangeText={(v) => set('address', v)} multiline style={{ marginBottom: 0 }} />
      </Card>

      <SectionLabel>{t('billingSettings')}</SectionLabel>
      <Card>
        <Row align="flex-start" gap={8}>
          <NumField label={t('defaultFee')} value={feeText} onChangeText={setFeeText} style={{ flex: 1.2, marginBottom: 0 }} />
          <Field label={t('currency')} value={f.currency} onChangeText={(v) => set('currency', v)} style={{ flex: 1, marginBottom: 0 }} ltr />
        </Row>
        <Row align="flex-start" gap={8} style={{ marginTop: 14 }}>
          <Field label={t('countryCode')} value={f.countryCode} onChangeText={(v) => set('countryCode', v.replace(/\D/g, ''))} keyboardType="number-pad" style={{ flex: 1, marginBottom: 0 }} ltr />
          <Field label={t('billPrefix')} value={f.billPrefix} onChangeText={(v) => set('billPrefix', v)} style={{ flex: 1, marginBottom: 0 }} ltr />
        </Row>
      </Card>

      <SectionLabel>{t('receiptSettings')}</SectionLabel>
      <Card>
        <SelectField label={t('defaultFormat')} value={f.receiptFormat} onChange={(v) => set('receiptFormat', v as Settings['receiptFormat'])}
          options={[{ value: 'a4', label: 'A4' }, { value: 'thermal80', label: t('thermal80') }, { value: 'thermal58', label: t('thermal58') }]} />
        <Field label={t('footerEn')} value={f.footerEn} onChangeText={(v) => set('footerEn', v)} ltr multiline />
        <Field label={t('footerUr')} value={f.footerUr} onChangeText={(v) => set('footerUr', v)} multiline style={{ marginBottom: 0 }} />
      </Card>

      <SectionLabel>{t('securityNotify')}</SectionLabel>
      <Card flush>
        <ListItem title={t('pinLock')} sub={pinOn ? t('on') : t('off')} trail={<Button small variant="ghost" label={pinOn ? t('manage') : t('setPin')} onPress={pinAction} />} />
        {pinOn && bioOk ? <ListItem title={t('biometricLock')} sub={bioOn ? t('on') : t('off')} trail={<Button small variant="ghost" label={bioOn ? t('disable') : t('enable')} onPress={toggleBio} />} /> : null}
        <ListItem last title={t('followUpAlerts')} sub={settings.notifyEnabled ? t('on') : t('off')} trail={<Button small variant="ghost" label={settings.notifyEnabled ? t('disable') : t('enable')} onPress={toggleNotify} />} />
        <Muted style={{ paddingBottom: 12 }}>{t('alertsHint')}</Muted>
      </Card>

      <SectionLabel>{t('msgTemplates')}</SectionLabel>
      <Card>
        <Muted style={{ marginBottom: 12 }}>{t('msgTemplatesHint')}</Muted>
        <Field label={`${t('followUpMsg')} (English)`} value={f.followUpMsgEn} onChangeText={(v) => set('followUpMsgEn', v)} multiline ltr />
        <Field label={`${t('followUpMsg')} (اردو)`} value={f.followUpMsgUr} onChangeText={(v) => set('followUpMsgUr', v)} multiline />
        <Field label={`${t('dueMsg')} (English)`} value={f.dueMsgEn} onChangeText={(v) => set('dueMsgEn', v)} multiline ltr />
        <Field label={`${t('dueMsg')} (اردو)`} value={f.dueMsgUr} onChangeText={(v) => set('dueMsgUr', v)} multiline style={{ marginBottom: 0 }} />
      </Card>

      <View style={{ height: 16 }} />
      <Button icon="checkmark" label={t('saveChanges')} onPress={save} />

      {canBackup ? <Card style={{ marginTop: 16 }} onPress={() => router.push('/backup')}>
        <Row gap={12}>
          <Ionicons name="cloud-upload" size={26} color={C.primary} />
          <View style={{ flex: 1 }}><T bold size={15}>{t('backupRestore')}</T><Muted>{t('backupHint')}</Muted></View>
          <Ionicons name={lang === 'ur' ? 'chevron-back' : 'chevron-forward'} size={18} color={C.faint} />
        </Row>
      </Card> : null}
      <Muted center style={{ marginTop: 8 }}>{`Al Subhani · ${t('version')} ${Constants.expoConfig?.version ?? ''}`}</Muted>
      <Credit />

      {pinEl}
      <Sheet visible={pinMenu} onClose={() => setPinMenu(false)}>
        <Button variant="ghost" icon="key" label={t('changePin')} style={{ marginBottom: 10 }} onPress={async () => { setPinMenu(false); setTimeout(newPin, 300); }} />
        <Button variant="danger" icon="lock-open" label={t('removePin')} onPress={async () => { await removePin(); setPinOn(false); setBioOn(false); setPinMenu(false); toast(t('pinRemoved'), 'success'); }} />
      </Sheet>
    </Screen>
  );
}
