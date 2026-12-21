import React, { useMemo, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { Repo } from '../../db/repo';
import { useLoad } from '../../lib/hooks';
import { Fmt } from '../../lib/format';
import { C } from '../../lib/theme';
import { Avatar, Button, Card, Chips, Empty, Fab, ListItem, Loading, Muted, Pill, Screen, SearchBar, T } from '../../ui/kit';

export default function Patients() {
  const { t, lang } = useApp();
  const [list, reload] = useLoad(() => Repo.listPatients(), []);
  const [q, setQ] = useState('');
  const [f, setF] = useState<'all' | 'due'>('all');
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (list || []).filter((p) => (f === 'due' ? p.balance > 0 : true) && (!s || `${p.name} ${p.phone}`.toLowerCase().includes(s)));
  }, [list, q, f]);
  return (
    <Screen title={t('navPatients')} onRefresh={reload} padBottom={130}>
      <SearchBar value={q} onChangeText={setQ} placeholder={t('searchPatients')} />
      <Chips value={f} onChange={setF} items={[['all', t('all')], ['due', t('withBalance')]]} />
      {!list ? <Loading /> : !list.length ? (
        <Empty icon="people-outline" title={t('noPatients')} text={t('noPatientsHint')} action={<Button icon="person-add" label={t('addPatient')} onPress={() => router.push('/patient/form')} />} />
      ) : !rows.length ? <Empty icon="search" title={t('noMatches')} text={t('tryDifferent')} /> : (
        <Card flush>
          {rows.map((p, i) => (
            <ListItem key={p.id} last={i === rows.length - 1} left={<Avatar text={Fmt.initials(p.name)} />} title={p.name}
              sub={[p.age ? String(p.age) : '', t(`g_${p.gender}`), p.lastVisit ? Fmt.date(p.lastVisit, lang, true) : ''].filter(Boolean).join(' · ')}
              trail={p.balance > 0 ? <Pill tone="red" label={`${t('due')} ${Fmt.money(p.balance)}`} /> : <Ionicons name={lang === 'ur' ? 'chevron-back' : 'chevron-forward'} size={18} color={C.faint} />}
              onPress={() => router.push(`/patient/${p.id}`)} />
          ))}
        </Card>
      )}
      <Muted center style={{ marginTop: 8 }}>{list ? `${list.length} ${t('navPatients')}` : ''}</Muted>
      <Fab label={t('addPatient')} onPress={() => router.push('/patient/form')} />
    </Screen>
  );
}
