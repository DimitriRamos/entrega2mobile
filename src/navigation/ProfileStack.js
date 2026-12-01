// src/navigation/ProfileStack.js
// Stack interno do Drawer: Meu Perfil / Roteiros -> Planejar viagem.
import React from 'react';
import { TouchableOpacity } from 'react-native';
import { createStackNavigator } from '@react-navigation/stack';
import { DrawerActions } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import ProfileScreen from '../screens/ProfileScreen';
import TripPlannerScreen from '../screens/TripPlannerScreen';
import LogoutButton from '../components/LogoutButton';
import { colors } from '../theme';

const Stack = createStackNavigator();

export default function ProfileStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        // Na web o Stack não limita a altura da tela à janela (ver HomeStack)
        cardStyle: { flex: 1 },
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: '#FFF',
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Stack.Screen
        name="ProfileMain"
        component={ProfileScreen}
        options={({ navigation }) => ({
          title: 'Meu Perfil / Roteiros',
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
              style={{ marginLeft: 16 }}
              accessibilityLabel="Abrir menu"
            >
              <Ionicons name="menu" size={26} color="#FFF" />
            </TouchableOpacity>
          ),
          headerRight: () => <LogoutButton variant="icon" color="#FFF" />,
        })}
      />
      <Stack.Screen
        name="TripPlanner"
        component={TripPlannerScreen}
        options={({ route }) => ({
          title: `Roteiro: ${route.params?.countryName ?? ''}`,
        })}
      />
    </Stack.Navigator>
  );
}
