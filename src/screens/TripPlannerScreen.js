// src/screens/TripPlannerScreen.js
// Planejamento de uma viagem: cronograma dia a dia, checklist e orçamento.
// As alterações são salvas automaticamente no Firestore (hook useTripPlan).
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import useTripPlan from '../hooks/useTripPlan';
import LoadingIndicator from '../components/LoadingIndicator';
import FlagImage, { flagCdnUrl } from '../components/FlagImage';
import ItineraryTab from '../components/planner/ItineraryTab';
import ChecklistTab from '../components/planner/ChecklistTab';
import BudgetTab from '../components/planner/BudgetTab';
import { getCountryByCode } from '../services/api';
import { updateTripPlan } from '../services/firestoreService';
import { isoToBR } from '../utils/dates';
import { localCurrency, tripLength } from '../utils/planner';
import { colors } from '../theme';

const TABS = [
  { value: 'itinerary', label: 'Cronograma', icon: 'calendar-outline' },
  { value: 'checklist', label: 'Checklist', icon: 'checkbox-outline' },
  { value: 'budget', label: 'Orçamento', icon: 'wallet-outline' },
];

function SaveStatus({ status, onRetry }) {
  if (status === 'saving') {
    return (
      <View style={styles.status}>
        <Ionicons name="cloud-upload-outline" size={14} color={colors.textMuted} />
        <Text style={styles.statusText}>Salvando...</Text>
      </View>
    );
  }
  if (status === 'saved') {
    return (
      <View style={styles.status}>
        <Ionicons name="checkmark-circle" size={14} color={colors.accent} />
        <Text style={[styles.statusText, { color: colors.accent }]}>Salvo</Text>
      </View>
    );
  }
  if (status === 'error') {
    return (
      <TouchableOpacity style={styles.status} onPress={onRetry}>
        <Ionicons name="alert-circle" size={14} color={colors.danger} />
        <Text style={[styles.statusText, { color: colors.danger }]}>
          Erro ao salvar · tentar de novo
        </Text>
      </TouchableOpacity>
    );
  }
  return null;
}

export default function TripPlannerScreen({ route, navigation }) {
  const { tripId, initialTab = 'itinerary' } = route.params;
  const { trip, loading, error, saveStatus, updatePlan, retrySave } = useTripPlan(tripId);
  const [tab, setTab] = useState(initialTab);
  const [currencies, setCurrencies] = useState(null);

  // Ao voltar para o perfil, grava na hora o que estiver pendente (sem esperar o debounce),
  // para o resumo do card já aparecer atualizado
  useEffect(
    () => navigation.addListener('beforeRemove', () => retrySave()),
    [navigation, retrySave],
  );

  // Moeda local: vem do roteiro; roteiros antigos não tinham, então busca na API e guarda
  useEffect(() => {
    if (!trip) return undefined;
    if (trip.currencies && Object.keys(trip.currencies).length > 0) {
      setCurrencies(trip.currencies);
      return undefined;
    }

    let active = true;
    getCountryByCode(trip.countryCode)
      .then((country) => {
        if (!active || !country?.currencies) return;
        setCurrencies(country.currencies);
        updateTripPlan(tripId, {
          currencies: country.currencies,
          ...(country.cca2 ? { cca2: country.cca2 } : {}),
        }).catch(() => {});
      })
      .catch(() => {});
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trip?.countryCode, tripId]);

  if (loading) return <LoadingIndicator message="Carregando roteiro..." />;

  if (error || !trip) {
    return (
      <View style={styles.centered}>
        <Ionicons name="alert-circle-outline" size={48} color={colors.danger} />
        <Text style={styles.errorText}>{error || 'Roteiro não encontrado.'}</Text>
      </View>
    );
  }

  const days = tripLength(trip);
  const currency = localCurrency(currencies);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <FlagImage
            sources={[trip.flagUrl, flagCdnUrl(trip.cca2)]}
            style={styles.flag}
            label={`Bandeira de ${trip.countryName}`}
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.country}>{trip.countryName}</Text>
            <Text style={styles.subtitle}>
              {days > 0
                ? `${isoToBR(trip.startDate)} – ${isoToBR(trip.endDate)} · ${days} ${
                    days === 1 ? 'dia' : 'dias'
                  }`
                : 'Datas não definidas'}
            </Text>
            <SaveStatus status={saveStatus} onRetry={retrySave} />
          </View>
        </View>

        <View style={styles.tabs}>
          {TABS.map((t) => {
            const active = t.value === tab;
            return (
              <TouchableOpacity
                key={t.value}
                style={[styles.tab, active && styles.tabActive]}
                onPress={() => setTab(t.value)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
              >
                <Ionicons name={t.icon} size={18} color={active ? '#FFF' : colors.primary} />
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{t.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {tab === 'itinerary' && <ItineraryTab trip={trip} updatePlan={updatePlan} />}
        {tab === 'checklist' && <ChecklistTab trip={trip} updatePlan={updatePlan} />}
        {tab === 'budget' && <BudgetTab trip={trip} updatePlan={updatePlan} currency={currency} />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
    width: '100%',
    maxWidth: 800,
    alignSelf: 'center',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: {
    marginTop: 12,
    color: colors.textMuted,
    fontSize: 16,
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  flag: {
    width: 64,
    height: 42,
    borderRadius: 6,
    marginRight: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  country: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  statusText: {
    marginLeft: 4,
    fontSize: 12,
    color: colors.textMuted,
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 4,
    marginBottom: 12,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
  },
  tabActive: {
    backgroundColor: colors.primary,
  },
  tabText: {
    marginLeft: 6,
    fontWeight: '600',
    color: colors.primary,
    fontSize: 14,
  },
  tabTextActive: {
    color: '#FFF',
  },
});
