// Glass UI kit for Al Subhani. Surfaces are translucent white over a dark green gradient (no elevation on glass: Android would draw a grey box).
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleProp, StyleSheet, Text,
  TextInput, TextInputProps, TextStyle, View, ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useApp } from '../ctx/AppContext';
import { BTN_GRADIENT, C, FONT_UR, FONT_UR_BOLD, glow, GRADIENT, Tone, TONES } from '../lib/theme';
import { Fmt } from '../lib/format';
import { parseYmd, ymd } from '../lib/dates';
import { CREDIT } from '../lib/brand';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

// ---------------------------------------------------------------- Text
interface TProps { children?: React.ReactNode; size?: number; bold?: boolean; color?: string; style?: StyleProp<TextStyle>; center?: boolean; numberOfLines?: number; selectable?: boolean }
export function T({ children, size = 15, bold, color = C.ink, style, center, numberOfLines, selectable }: TProps) {
  const { rtl } = useApp();
  const base: TextStyle = rtl
    ? { fontSize: size + 1, color, textAlign: center ? 'center' : 'right', fontFamily: bold ? FONT_UR_BOLD : FONT_UR, lineHeight: Math.round(size * 2.05), writingDirection: 'rtl' }
    : { fontSize: size, color, textAlign: center ? 'center' : 'left', fontWeight: bold ? '700' : '400' };
  return <Text selectable={selectable} numberOfLines={numberOfLines} style={[base, style]}>{children}</Text>;
}
export const Muted = (p: TProps) => <T size={13} color={C.faint} {...p} />;

// ---------------------------------------------------------------- Layout
export function Row({ children, style, gap = 10, align = 'center', wrap }: { children?: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number; align?: ViewStyle['alignItems']; wrap?: boolean }) {
  const { rtl } = useApp();
  return <View style={[{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: align, gap, flexWrap: wrap ? 'wrap' : 'nowrap' }, style]}>{children}</View>;
}

/** Frosted glass card. `strong` = brighter glass for the hero card. */
export function Card({ children, style, onPress, flush, strong }: { children?: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; flush?: boolean; strong?: boolean }) {
  const inner = [styles.card, strong && styles.cardStrong, flush && { paddingVertical: 6 }, style];
  if (onPress) return <Pressable onPress={onPress} android_ripple={{ color: 'rgba(255,255,255,0.12)' }} style={({ pressed }) => [inner, pressed && { backgroundColor: C.cardStrong }]}>{children}</Pressable>;
  return <View style={inner}>{children}</View>;
}

export function SectionLabel({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginTop: 18, marginBottom: 8, paddingHorizontal: 4 }}>
      <T size={13} bold color={C.soft} style={{ letterSpacing: 0.3 }}>{children}</T>
      {right}
    </Row>
  );
}

export function KV({ k, v, vColor }: { k: string; v: React.ReactNode; vColor?: string }) {
  return (
    <Row style={{ justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line }} gap={12} align="flex-start">
      <T size={13.5} color={C.faint} style={{ flexShrink: 0 }}>{k}</T>
      {typeof v === 'string' || typeof v === 'number' ? <T bold size={14} color={vColor} style={{ flex: 1, textAlign: undefined }}>{v}</T> : v}
    </Row>
  );
}

export function Divider() { return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: C.line }} />; }

// ---------------------------------------------------------------- Buttons
interface BProps { label?: string; icon?: IconName; onPress?: () => void; variant?: 'primary' | 'ghost' | 'danger'; small?: boolean; block?: boolean; disabled?: boolean; loading?: boolean; style?: StyleProp<ViewStyle> }
export function Button({ label, icon, onPress, variant = 'primary', small, block, disabled, loading, style }: BProps) {
  const fg = variant === 'primary' ? C.onPrimary : variant === 'danger' ? C.danger : C.ink;
  const pad = { paddingVertical: small ? 9 : 14, paddingHorizontal: small ? 16 : 22, minHeight: small ? 40 : 52, justifyContent: 'center' as const };
  const content = (
    <Row gap={8} style={{ justifyContent: 'center' }}>
      {loading ? <ActivityIndicator size="small" color={fg} /> : icon ? <Ionicons name={icon} size={small ? 16 : 19} color={fg} /> : null}
      {label ? <T bold size={small ? 13 : 15} color={fg} style={{ textAlign: 'center' }}>{label}</T> : null}
    </Row>
  );
  const wrap: ViewStyle = { borderRadius: 999, overflow: variant === 'primary' && Platform.OS === 'ios' ? 'visible' : 'hidden', opacity: disabled ? 0.5 : 1, ...(block ? { flex: 1 } : {}), ...(variant === 'primary' ? glow : {}) };
  return (
    <Pressable disabled={disabled || loading} onPress={onPress} android_ripple={{ color: 'rgba(255,255,255,0.25)' }} style={({ pressed }) => [wrap, pressed && Platform.OS !== 'android' && { opacity: 0.8 }, style]}>
      {variant === 'primary' ? (
        <LinearGradient colors={BTN_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[pad, { borderRadius: 999 }]}>{content}</LinearGradient>
      ) : (
        <View style={[pad, { borderRadius: 999, borderWidth: 1, borderColor: variant === 'danger' ? 'rgba(252,165,165,0.45)' : C.cardBorder, backgroundColor: variant === 'danger' ? 'rgba(252,165,165,0.12)' : C.card }]}>{content}</View>
      )}
    </Pressable>
  );
}

export function IconButton({ icon, onPress, color = C.ink, size = 20, style, label }: { icon: IconName; onPress?: () => void; color?: string; size?: number; style?: StyleProp<ViewStyle>; label?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6} android_ripple={{ color: 'rgba(255,255,255,0.18)', radius: 24 }} style={({ pressed }) => [styles.iconBtn, pressed && { backgroundColor: C.cardStrong }, style]}>
      <Ionicons name={icon} size={size} color={color} />
    </Pressable>
  );
}

// ---------------------------------------------------------------- Screen + TopBar
interface ScreenProps {
  title?: string; subtitle?: string; back?: boolean; right?: React.ReactNode; children?: React.ReactNode;
  scroll?: boolean; onRefresh?: () => Promise<void> | void; padBottom?: number; edges?: ('top' | 'bottom')[];
}
export function Screen({ title, subtitle, back, right, children, scroll = true, onRefresh, padBottom = 40, edges = ['top'] }: ScreenProps) {
  const { rtl, t } = useApp();
  const [refreshing, setRefreshing] = useState(false);
  const body = scroll ? (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: padBottom }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
      refreshControl={onRefresh ? <RefreshControl tintColor={C.primary} refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await onRefresh(); setRefreshing(false); }} /> : undefined}>
      {children}
    </ScrollView>
  ) : <View style={{ flex: 1, padding: 16 }}>{children}</View>;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <LinearGradient colors={GRADIENT} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={[styles.blob, { top: -90, right: -70, width: 280, height: 280, backgroundColor: '#34D399', opacity: 0.22 }]} />
      <View pointerEvents="none" style={[styles.blob, { bottom: 80, left: -100, width: 260, height: 260, backgroundColor: '#F59E0B', opacity: 0.14 }]} />
      <SafeAreaView edges={edges} style={{ flex: 1 }}>
        {(title || back) && (
          <Row style={{ paddingHorizontal: 14, paddingTop: 6, paddingBottom: 6, minHeight: 56 }} gap={10}>
            {back ? <IconButton label={t('back')} icon={rtl ? 'arrow-forward' : 'arrow-back'} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} /> : null}
            <View style={{ flex: 1 }}>
              {subtitle ? <Muted style={{ fontWeight: '600' }}>{subtitle}</Muted> : null}
              <T size={22} bold numberOfLines={1}>{title}</T>
            </View>
            {right}
          </Row>
        )}
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>{body}</KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

export function Loading() {
  const { t } = useApp();
  return <View style={{ paddingVertical: 60, alignItems: 'center' }}><ActivityIndicator color={C.primary} /><Muted style={{ marginTop: 10 }}>{t('loading')}</Muted></View>;
}

export function Empty({ icon, title, text, action }: { icon: IconName; title: string; text?: string; action?: React.ReactNode }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 30 }}>
      <View style={[styles.round(56), { backgroundColor: TONES.mint.bg }]}><Ionicons name={icon} size={26} color={C.primary} /></View>
      <T bold size={17} center style={{ marginTop: 12 }}>{title}</T>
      {text ? <T size={13.5} color={C.faint} center style={{ marginTop: 4 }}>{text}</T> : null}
      {action ? <View style={{ marginTop: 16 }}>{action}</View> : null}
    </Card>
  );
}

// ---------------------------------------------------------------- Inputs
interface FProps extends Omit<TextInputProps, 'style' | 'onChangeText'> { label?: string; onChangeText?: (v: string) => void; style?: StyleProp<ViewStyle>; hint?: string; ltr?: boolean }
export function Field({ label, style, hint, ltr, multiline, ...rest }: FProps) {
  const { rtl } = useApp();
  const alignRight = rtl && !ltr;
  return (
    <View style={[{ marginBottom: 14 }, style]}>
      {label ? <T size={12.5} bold color={C.soft} style={{ marginBottom: 6 }}>{label}</T> : null}
      <TextInput
        {...rest} multiline={multiline} placeholderTextColor="rgba(255,255,255,0.5)" selectionColor={C.primary}
        style={[styles.input, multiline && { minHeight: 84, textAlignVertical: 'top', borderRadius: 20 }, { textAlign: alignRight ? 'right' : 'left', writingDirection: alignRight ? 'rtl' : 'ltr' }, alignRight && { fontFamily: FONT_UR }]}
      />
      {hint ? <Muted style={{ marginTop: 4 }}>{hint}</Muted> : null}
    </View>
  );
}
export const NumField = (p: FProps) => <Field keyboardType="decimal-pad" ltr {...p} />;

export function Segmented<V extends string>({ items, value, onChange }: { items: [V, string][]; value: V; onChange: (v: V) => void }) {
  const { rtl } = useApp();
  return (
    <View style={[styles.segmented, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
      {items.map(([v, label]) => (
        <Pressable key={v} onPress={() => onChange(v)} accessibilityRole="button" accessibilityState={{ selected: v === value }} style={[styles.segBtn, v === value && styles.segActive]}>
          <T size={13.5} bold={v === value} color={v === value ? C.onPrimary : C.soft} center numberOfLines={1}>{label}</T>
        </Pressable>
      ))}
    </View>
  );
}

export function Chips<V extends string>({ items, value, onChange }: { items: [V, string][]; value: V; onChange: (v: V) => void }) {
  const { rtl } = useApp();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12, flexGrow: 0 }} contentContainerStyle={{ gap: 8, flexDirection: rtl ? 'row-reverse' : 'row', paddingHorizontal: 2 }}>
      {items.map(([v, label]) => (
        <Pressable key={v} onPress={() => onChange(v)} accessibilityRole="button" accessibilityState={{ selected: v === value }} style={[styles.chip, v === value && styles.chipOn]}>
          <T size={13.5} bold color={v === value ? C.onPrimary : C.soft}>{label}</T>
        </Pressable>
      ))}
    </ScrollView>
  );
}

/** Wrapping chip row for picking one of a few values inside a form. */
export function ChipPicker<V extends string>({ label, items, value, onChange }: { label?: string; items: [V, string][]; value: V; onChange: (v: V) => void }) {
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <T size={12.5} bold color={C.soft} style={{ marginBottom: 6 }}>{label}</T> : null}
      <Row wrap gap={8}>
        {items.map(([v, l]) => (
          <Pressable key={v} onPress={() => onChange(v === value ? ('' as V) : v)} accessibilityRole="button" accessibilityState={{ selected: v === value }} style={[styles.chip, v === value && styles.chipOn]}>
            <T size={13.5} bold={v === value} color={v === value ? C.onPrimary : C.soft}>{l}</T>
          </Pressable>
        ))}
      </Row>
    </View>
  );
}

export function SearchBar({ value, onChangeText, placeholder }: { value: string; onChangeText: (v: string) => void; placeholder: string }) {
  const { rtl, t } = useApp();
  return (
    <Row style={[styles.search]} gap={8}>
      <Ionicons name="search" size={18} color={C.faint} />
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="rgba(255,255,255,0.5)" selectionColor={C.primary}
        style={{ flex: 1, fontSize: 15, paddingVertical: 12, color: C.ink, textAlign: rtl ? 'right' : 'left', fontFamily: rtl ? FONT_UR : undefined }} />
      {value ? <IconButton label={t('clear')} icon="close-circle" size={18} color={C.faint} onPress={() => onChangeText('')} style={{ width: 32, height: 32, backgroundColor: 'transparent', borderWidth: 0 }} /> : null}
    </Row>
  );
}

// ---------------------------------------------------------------- Date + Select
export function DateField({ label, value, onChange, clearable }: { label?: string; value: string; onChange: (v: string) => void; clearable?: boolean }) {
  const { lang, t, rtl } = useApp();
  const [iosOpen, setIosOpen] = useState(false);
  const [tmp, setTmp] = useState<Date>(value ? parseYmd(value) : new Date());
  const open = () => {
    const cur = value ? parseYmd(value) : new Date();
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({ value: cur, mode: 'date', onChange: (e, d) => { if (e.type === 'set' && d) onChange(ymd(d)); } });
    } else { setTmp(cur); setIosOpen(true); }
  };
  return (
    <View style={{ marginBottom: 14, flex: 1 }}>
      {label ? <T size={12.5} bold color={C.soft} style={{ marginBottom: 6 }}>{label}</T> : null}
      <Pressable onPress={open} style={[styles.input, { flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap: 8, paddingVertical: 12 }]}>
        <Ionicons name="calendar-outline" size={18} color={C.faint} />
        <T size={15} color={value ? C.ink : 'rgba(255,255,255,0.5)'} style={{ flex: 1 }}>{value ? Fmt.date(value, lang, true) : t('pickDate')}</T>
        {clearable && value ? <Pressable hitSlop={10} onPress={() => onChange('')} accessibilityLabel={t('clear')}><Ionicons name="close-circle" size={18} color={C.faint} /></Pressable> : null}
      </Pressable>
      {Platform.OS === 'ios' && (
        <Sheet visible={iosOpen} onClose={() => setIosOpen(false)} title={label}>
          <DateTimePicker value={tmp} mode="date" display="inline" themeVariant="dark" onChange={(_e, d) => d && setTmp(d)} />
          <Row style={{ marginTop: 8 }}><Button block label={t('done')} onPress={() => { onChange(ymd(tmp)); setIosOpen(false); }} /></Row>
        </Sheet>
      )}
    </View>
  );
}

export interface Option { value: string; label: string; sub?: string; group?: string }
export function SelectField({ label, value, options, onChange, placeholder, searchable, footer }: {
  label?: string; value: string; options: Option[]; onChange: (v: string) => void; placeholder?: string; searchable?: boolean; footer?: React.ReactNode;
}) {
  const { t, rtl } = useApp();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const cur = options.find((o) => o.value === value);
  const list = useMemo(() => (q.trim() ? options.filter((o) => `${o.label} ${o.sub || ''}`.toLowerCase().includes(q.trim().toLowerCase())) : options), [options, q]);
  return (
    <View style={{ marginBottom: 14, flex: 1 }}>
      {label ? <T size={12.5} bold color={C.soft} style={{ marginBottom: 6 }}>{label}</T> : null}
      <Pressable onPress={() => { setQ(''); setOpen(true); }} style={[styles.input, { flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap: 8, paddingVertical: 12 }]}>
        <T size={15} color={cur ? C.ink : 'rgba(255,255,255,0.5)'} style={{ flex: 1 }} numberOfLines={1}>{cur ? cur.label : placeholder || t('select')}</T>
        <Ionicons name="chevron-down" size={18} color={C.faint} />
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={label} scroll>
        {searchable ? <SearchBar value={q} onChangeText={setQ} placeholder={t('search')} /> : null}
        {list.map((o) => (
          <Pressable key={o.value} onPress={() => { onChange(o.value); setOpen(false); }} style={{ paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line }}>
            <Row gap={8} style={{ justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <T size={15} bold={o.value === value} color={o.value === value ? C.primary : C.ink}>{o.label}</T>
                {o.sub ? <Muted>{o.sub}</Muted> : null}
              </View>
              {o.value === value ? <Ionicons name="checkmark" size={18} color={C.primary} /> : null}
            </Row>
          </Pressable>
        ))}
        {!list.length ? <Muted style={{ paddingVertical: 20 }} center>{t('noMatches')}</Muted> : null}
        {footer}
      </Sheet>
    </View>
  );
}

// ---------------------------------------------------------------- Sheet
export function Sheet({ visible, onClose, title, children, scroll }: { visible: boolean; onClose: () => void; title?: string; children?: React.ReactNode; scroll?: boolean }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.overlay} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.grabber} />
          {title ? <T bold size={18} center style={{ marginBottom: 10 }}>{title}</T> : null}
          {scroll ? <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 520 }}>{children}</ScrollView> : children}
          <View style={{ height: 14 }} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Company credit line (RetailX Solution). */
export function Credit({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ alignItems: 'center', paddingVertical: 14 }, style]}><Text selectable style={{ fontSize: 11.5, color: C.faint, letterSpacing: 0.3 }}>{`Developed by ${CREDIT}`}</Text></View>;
}

// ---------------------------------------------------------------- Display bits
export function Pill({ tone = 'mint', label }: { tone?: Tone; label: string }) {
  const c = TONES[tone];
  return <View style={{ backgroundColor: c.bg, paddingHorizontal: 12, paddingVertical: 1, borderRadius: 999, alignSelf: 'flex-start' }}><T size={11.5} bold color={c.fg}>{label}</T></View>;
}

export function Avatar({ text, icon, size = 44 }: { text?: string; icon?: IconName; size?: number }) {
  return (
    <LinearGradient colors={['#6EE7B7', '#FCD34D']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.round(size)]}>
      {icon ? <Ionicons name={icon} size={size * 0.46} color={C.onPrimary} /> : <Text style={{ color: C.onPrimary, fontWeight: '800', fontSize: size * 0.4 }}>{text}</Text>}
    </LinearGradient>
  );
}

export function ListItem({ title, sub, sub2, left, trail, onPress, last }: { title: React.ReactNode; sub?: React.ReactNode; sub2?: React.ReactNode; left?: React.ReactNode; trail?: React.ReactNode; onPress?: () => void; last?: boolean }) {
  const { rtl } = useApp();
  const inner = (
    <Row gap={12} style={{ paddingVertical: 12, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: C.line }}>
      {left}
      <View style={{ flex: 1 }}>
        {typeof title === 'string' ? <T bold size={15} numberOfLines={1}>{title}</T> : title}
        {sub ? (typeof sub === 'string' ? <Muted numberOfLines={1}>{sub}</Muted> : sub) : null}
        {sub2 ? (typeof sub2 === 'string' ? <Muted numberOfLines={1}>{sub2}</Muted> : sub2) : null}
      </View>
      {trail ? <View style={{ alignItems: rtl ? 'flex-start' : 'flex-end' }}>{trail}</View> : null}
    </Row>
  );
  return onPress ? <Pressable onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.6 }}>{inner}</Pressable> : inner;
}

export function StatCard({ icon, tone, value, label, onPress, small }: { icon: IconName; tone: Tone; value: string | number; label: string; onPress?: () => void; small?: boolean }) {
  const tn = TONES[tone];
  const { rtl } = useApp();
  return (
    <Card onPress={onPress} style={{ flexBasis: '47%', flexGrow: 1, alignItems: rtl ? 'flex-end' : 'flex-start' }}>
      <View style={[styles.round(38), { backgroundColor: tn.bg, borderRadius: 14 }]}><Ionicons name={icon} size={19} color={tn.fg} /></View>
      <T bold size={small ? 20 : 26} style={{ marginTop: 10 }} numberOfLines={1}>{String(value)}</T>
      <Muted>{label}</Muted>
    </Card>
  );
}

export const Grid = ({ children }: { children?: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 6 }}>{children}</View>;

/** Floating action button (primary gradient circle). */
export function Fab({ icon = 'add', onPress, label }: { icon?: IconName; onPress: () => void; label: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={[{ position: 'absolute', right: 20, bottom: 104, width: 56, height: 56, borderRadius: 28, overflow: Platform.OS === 'ios' ? 'visible' : 'hidden' }, glow]}>
      <LinearGradient colors={BTN_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, borderRadius: 28, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={26} color={C.onPrimary} />
      </LinearGradient>
    </Pressable>
  );
}

// ---------------------------------------------------------------- styles
const styles = {
  card: { backgroundColor: C.card, borderRadius: 24, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: C.cardBorder } as ViewStyle,
  cardStrong: { backgroundColor: C.cardStrong, borderRadius: 28, padding: 18 } as ViewStyle,
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.card, borderWidth: 1, borderColor: C.cardBorder, alignItems: 'center', justifyContent: 'center' } as ViewStyle,
  input: { backgroundColor: C.input, borderRadius: 999, borderWidth: 1, borderColor: C.cardBorder, paddingHorizontal: 18, paddingVertical: 12, fontSize: 15, color: C.ink, minHeight: 48 } as TextStyle,
  segmented: { backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 999, padding: 4, borderWidth: 1, borderColor: C.line } as ViewStyle,
  segBtn: { flex: 1, paddingVertical: 10, minHeight: 44, borderRadius: 999, justifyContent: 'center' } as ViewStyle,
  segActive: { backgroundColor: C.primary } as ViewStyle,
  chip: { paddingHorizontal: 16, paddingVertical: 8, minHeight: 44, justifyContent: 'center', borderRadius: 999, backgroundColor: C.card, borderWidth: 1, borderColor: C.cardBorder } as ViewStyle,
  chipOn: { backgroundColor: C.primary, borderColor: C.primary } as ViewStyle,
  search: { backgroundColor: C.card, borderRadius: 999, paddingHorizontal: 18, marginBottom: 12, borderWidth: 1, borderColor: C.cardBorder } as ViewStyle,
  overlay: { flex: 1, backgroundColor: 'rgba(2,12,10,0.6)' } as ViewStyle,
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.sheet, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 18, paddingTop: 10, borderWidth: 1, borderColor: C.cardBorder, borderBottomWidth: 0 } as ViewStyle,
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.3)', marginBottom: 12 } as ViewStyle,
  blob: { position: 'absolute', borderRadius: 999 } as ViewStyle,
  round: (s: number): ViewStyle => ({ width: s, height: s, borderRadius: s / 2, alignItems: 'center', justifyContent: 'center' }),
};
