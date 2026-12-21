import React from 'react';
import { Platform, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../../ctx/AppContext';
import { C, FONT_UR_BOLD } from '../../lib/theme';
import { useCan } from '../../license/LicenseGate';

type Icon = React.ComponentProps<typeof Ionicons>['name'];

/** Floating glass tab bar: the active tab sits in a mint pill. */
export default function TabsLayout() {
  const { t, rtl } = useApp();
  const insets = useSafeAreaInsets();
  const can = useCan();
  const showBills = can('accounts.billing') || can('accounts.reports');
  const icon = (name: Icon, outline: Icon) => ({ focused }: { focused: boolean }) => (
    <View style={{ width: 52, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: focused ? C.primary : 'transparent' }}>
      <Ionicons name={focused ? name : outline} size={21} color={focused ? C.onPrimary : C.soft} />
    </View>
  );
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.primary,
        tabBarInactiveTintColor: C.soft,
        tabBarLabelStyle: rtl ? { fontFamily: FONT_UR_BOLD, fontSize: 11, lineHeight: 20 } : { fontSize: 11, fontWeight: '600' },
        tabBarStyle: {
          position: 'absolute', left: 16, right: 16, bottom: Math.max(insets.bottom, 12), height: 68, borderRadius: 34, paddingTop: 8, paddingBottom: 6,
          backgroundColor: 'rgba(16,52,48,0.92)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.24)', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.24)',
          ...(Platform.OS === 'android' ? { elevation: 0 } : {}), flexDirection: rtl ? 'row-reverse' : 'row',
        },
      }}>
      <Tabs.Screen name="index" options={{ title: t('navHome'), tabBarIcon: icon('home', 'home-outline') }} />
      <Tabs.Screen name="patients" options={{ title: t('navPatients'), tabBarIcon: icon('people', 'people-outline') }} />
      <Tabs.Screen name="bills" options={{ href: showBills ? undefined : null, title: t('navBills'), tabBarIcon: icon('receipt', 'receipt-outline') }} />
      <Tabs.Screen name="settings" options={{ title: t('navSettings'), tabBarIcon: icon('settings', 'settings-outline') }} />
    </Tabs>
  );
}
