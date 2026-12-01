// src/components/LogoutButton.js
// Botão de encerrar sessão com animação de saída.
// Fluxo: confirmação -> animação (globo girando + avião cruzando a tela) -> signOut.
// Ao deslogar, o AppNavigator (useAuth) volta automaticamente para a LoginScreen.
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { signOut } from 'firebase/auth';
import { auth } from '../../firebaseConfig';
import { colors } from '../theme';
import { confirmAction, showAlert } from '../utils/alerts';

const ANIMATION_MS = 1600;
const useNativeDriver = Platform.OS !== 'web';

function LogoutAnimation({ visible }) {
  const backdrop = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const plane = useRef(new Animated.Value(0)).current;
  const text = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return undefined;

    backdrop.setValue(0);
    spin.setValue(0);
    plane.setValue(0);
    text.setValue(0);

    const spinLoop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 1200,
        easing: Easing.linear,
        useNativeDriver,
      })
    );

    Animated.timing(backdrop, { toValue: 1, duration: 250, useNativeDriver }).start();
    spinLoop.start();
    Animated.sequence([
      Animated.delay(150),
      Animated.parallel([
        Animated.timing(plane, {
          toValue: 1,
          duration: ANIMATION_MS - 300,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver,
        }),
        Animated.timing(text, { toValue: 1, duration: 500, useNativeDriver }),
      ]),
    ]).start();

    return () => spinLoop.stop();
  }, [visible, backdrop, spin, plane, text]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const planeX = plane.interpolate({ inputRange: [0, 1], outputRange: [-160, 160] });
  const planeY = plane.interpolate({ inputRange: [0, 0.5, 1], outputRange: [30, -50, 30] });
  const planeOpacity = plane.interpolate({
    inputRange: [0, 0.1, 0.9, 1],
    outputRange: [0, 1, 1, 0],
  });
  const textY = text.interpolate({ inputRange: [0, 1], outputRange: [20, 0] });
  const globeScale = backdrop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] });

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent>
      <Animated.View style={[styles.overlay, { opacity: backdrop }]}>
        <View style={styles.stage}>
          <Animated.View style={{ transform: [{ scale: globeScale }, { rotate }] }}>
            <Ionicons name="earth" size={110} color="#FFF" />
          </Animated.View>

          <Animated.View
            style={[
              styles.plane,
              {
                opacity: planeOpacity,
                transform: [{ translateX: planeX }, { translateY: planeY }],
              },
            ]}
          >
            <Ionicons name="airplane" size={40} color={colors.warning} />
          </Animated.View>
        </View>

        <Animated.View style={{ opacity: text, transform: [{ translateY: textY }] }}>
          <Text style={styles.title}>Até a próxima viagem!</Text>
          <Text style={styles.subtitle}>Encerrando sua sessão...</Text>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

/**
 * variant:
 *  - "icon"   -> só o ícone (para headers)
 *  - "drawer" -> item do menu lateral
 *  - "button" -> botão completo (para telas)
 */
export default function LogoutButton({ variant = 'button', color = colors.danger }) {
  const [leaving, setLeaving] = useState(false);

  const doLogout = () => {
    setLeaving(true);
    // Espera a animação terminar antes de encerrar a sessão
    setTimeout(async () => {
      try {
        await signOut(auth);
      } catch (error) {
        setLeaving(false);
        showAlert('Erro', 'Não foi possível sair. Tente novamente.');
      }
    }, ANIMATION_MS);
  };

  const handlePress = () => {
    if (leaving) return;
    confirmAction('Sair', 'Deseja realmente encerrar sua sessão?', doLogout, 'Sair');
  };

  let content;
  if (variant === 'icon') {
    content = (
      <TouchableOpacity
        onPress={handlePress}
        style={styles.iconButton}
        accessibilityLabel="Encerrar sessão"
      >
        <Ionicons name="log-out-outline" size={26} color={color} />
      </TouchableOpacity>
    );
  } else if (variant === 'drawer') {
    content = (
      <TouchableOpacity onPress={handlePress} style={styles.drawerItem}>
        <Ionicons name="log-out-outline" size={24} color={colors.danger} />
        <Text style={styles.drawerText}>Sair</Text>
      </TouchableOpacity>
    );
  } else {
    content = (
      <TouchableOpacity onPress={handlePress} style={styles.button}>
        <Ionicons name="log-out-outline" size={20} color="#FFF" />
        <Text style={styles.buttonText}>Encerrar sessão</Text>
      </TouchableOpacity>
    );
  }

  return (
    <>
      {content}
      <LogoutAnimation visible={leaving} />
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.primaryDark,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  stage: {
    width: 320,
    height: 220,
    justifyContent: 'center',
    alignItems: 'center',
  },
  plane: {
    position: 'absolute',
  },
  title: {
    color: '#FFF',
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
  },
  subtitle: {
    color: '#D6E6F2',
    fontSize: 15,
    marginTop: 6,
    textAlign: 'center',
  },
  iconButton: {
    marginRight: 16,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
  },
  drawerText: {
    marginLeft: 24,
    fontSize: 15,
    fontWeight: '700',
    color: colors.danger,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.danger,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 24,
    marginTop: 16,
    alignSelf: 'center',
  },
  buttonText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 15,
    marginLeft: 8,
  },
});
