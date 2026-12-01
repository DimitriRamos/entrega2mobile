// src/navigation/DrawerNavigator.js
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import {
  createDrawerNavigator,
  DrawerContentScrollView,
  DrawerItemList,
} from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../../firebaseConfig';
import HomeStack from './HomeStack';
import ProfileStack from './ProfileStack';
import { colors } from '../theme';
import LogoutButton from '../components/LogoutButton';

const Drawer = createDrawerNavigator();

function CustomDrawerContent(props) {
  const email = auth.currentUser?.email ?? '';

  return (
    <View style={{ flex: 1 }}>
      <DrawerContentScrollView {...props} contentContainerStyle={{ paddingTop: 0 }}>
        <View style={styles.header}>
          <Ionicons name="earth" size={48} color="#FFF" />
          <Text style={styles.appName}>Explorador de Países</Text>
          <Text style={styles.email} numberOfLines={1}>
            {email}
          </Text>
        </View>

        <DrawerItemList {...props} />
      </DrawerContentScrollView>

      <View style={styles.footer}>
        {/* Botão "Sair" customizado, com animação de saída */}
        <LogoutButton variant="drawer" />
      </View>
    </View>
  );
}

export default function DrawerNavigator() {
  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: '#FFF',
        headerTitleStyle: { fontWeight: '700' },
        drawerActiveTintColor: colors.primary,
        drawerActiveBackgroundColor: '#E3EEF6',
        drawerInactiveTintColor: colors.text,
      }}
    >
      <Drawer.Screen
        name="Inicio"
        component={HomeStack}
        options={{
          title: 'Início',
          headerShown: false, // o HomeStack já possui header próprio
          drawerIcon: ({ color, size }) => (
            <Ionicons name="home-outline" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen
        name="Profile"
        component={ProfileStack}
        options={{
          title: 'Meu Perfil / Roteiros',
          headerShown: false, // o ProfileStack já possui header próprio
          drawerIcon: ({ color, size }) => (
            <Ionicons name="person-circle-outline" size={size} color={color} />
          ),
        }}
      />
    </Drawer.Navigator>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.primary,
    paddingTop: 56,
    paddingBottom: 24,
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  appName: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: '700',
    marginTop: 8,
  },
  email: {
    color: '#D6E6F2',
    fontSize: 14,
    marginTop: 4,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingBottom: 24,
  },
});
