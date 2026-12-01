// src/screens/TripPlannerScreen.js
// Planejamento de uma viagem: cronograma dia a dia, checklist e orçamento.
// As alterações são salvas automaticamente no Firestore (hook useTripPlan).
import React, { useEffect, useRef, useState } from 'react';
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
import { budgetTotal, localCurrency, tripLength } from '../utils/planner';
import { colors } from '../theme';

// O planejamento é um passo a passo: 1. Cronograma -> 2. Checklist -> 3. Orçamento
const STEPS = [
  {
    value: 'itinerary',
    label: 'Cronograma',
    hint: 'Defina as datas e adicione atividades em cada dia.',
  },
  {
    value: 'checklist',
    label: 'Checklist',
    hint: 'Marque o que já foi feito e adicione suas tarefas.',
  },
  {
    value: 'budget',
    label: 'Orçamento',
    hint: 'Estime os gastos e veja o valor na moeda local.',
  },
];

/** Etapa com conteúdo preenchido (mostra ✓ no indicador) */
function isStepDone(step, trip) {
  if (step === 'itinerary') {
    return (
      tripLength(trip) > 0 && Object.values(trip.itinerary ?? {}).some((items) => items?.length > 0)
    );
  }
  if (step === 'checklist') {
    const list = trip.checklist ?? [];
    return list.length > 0 && list.every((t) => t.done);
  }
  return budgetTotal(trip.budget) > 0;
}

function Stepper({ current, trip, onSelect }) {
  return (
    <View style={styles.stepper}>
      {STEPS.map((step, index) => {
        const active = step.value === current;
        const done = isStepDone(step.value, trip);
        return (
          <React.Fragment key={step.value}>
            {index > 0 && <View style={[styles.stepLine, done && styles.stepLineDone]} />}
            <TouchableOpacity
              style={styles.step}
              onPress={() => onSelect(index)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`Etapa ${index + 1}: ${step.label}`}
            >
              <View
                style={[
                  styles.stepCircle,
                  done && styles.stepCircleDone,
                  active && styles.stepCircleActive,
                ]}
              >
                {done && !active ? (
                  <Ionicons name="checkmark" size={18} color="#FFF" />
                ) : (
                  <Text style={[styles.stepNumber, (active || done) && { color: '#FFF' }]}>
                    {index + 1}
                  </Text>
                )}
              </View>
              <Text style={[styles.stepLabel, active && styles.stepLabelActive]}>{step.label}</Text>
            </TouchableOpacity>
          </React.Fragment>
        );
      })}
    </View>
  );
}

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
  const scrollRef = useRef(null);

  const stepIndex = Math.max(
    STEPS.findIndex((s) => s.value === tab),
    0,
  );

  const goToStep = (index) => {
    setTab(STEPS[index].value);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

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
        ref={scrollRef}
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

        <Stepper current={tab} trip={trip} onSelect={goToStep} />
        <Text style={styles.stepHint}>
          Etapa {stepIndex + 1} de {STEPS.length} · {STEPS[stepIndex].hint}
        </Text>

        {tab === 'itinerary' && <ItineraryTab trip={trip} updatePlan={updatePlan} />}
        {tab === 'checklist' && <ChecklistTab trip={trip} updatePlan={updatePlan} />}
        {tab === 'budget' && <BudgetTab trip={trip} updatePlan={updatePlan} currency={currency} />}
      </ScrollView>

      {/* Rodapé fixo: avançar / voltar etapas */}
      <View style={styles.footer}>
        <View style={styles.footerInner}>
          {stepIndex > 0 ? (
            <TouchableOpacity style={styles.backButton} onPress={() => goToStep(stepIndex - 1)}>
              <Ionicons name="arrow-back" size={18} color={colors.primary} />
              <Text style={styles.backText}>{STEPS[stepIndex - 1].label}</Text>
            </TouchableOpacity>
          ) : (
            <View />
          )}

          {stepIndex < STEPS.length - 1 ? (
            <TouchableOpacity style={styles.nextButton} onPress={() => goToStep(stepIndex + 1)}>
              <Text style={styles.nextText}>Próximo: {STEPS[stepIndex + 1].label}</Text>
              <Ionicons name="arrow-forward" size={18} color="#FFF" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.nextButton, styles.finishButton]}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="checkmark-done" size={18} color="#FFF" />
              <Text style={[styles.nextText, { marginLeft: 6, marginRight: 0 }]}>
                Concluir planejamento
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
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
  stepper: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.card,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  step: {
    alignItems: 'center',
    width: 90,
  },
  stepCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.card,
  },
  stepCircleDone: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  stepCircleActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  stepNumber: {
    fontWeight: '800',
    color: colors.primary,
    fontSize: 15,
  },
  stepLabel: {
    marginTop: 4,
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '600',
  },
  stepLabelActive: {
    color: colors.primary,
    fontWeight: '800',
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: colors.border,
    marginTop: 16,
  },
  stepLineDone: {
    backgroundColor: colors.accent,
  },
  stepHint: {
    marginTop: 8,
    marginBottom: 12,
    color: colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
  },
  footer: {
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  footerInner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    maxWidth: 800,
    alignSelf: 'center',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  backText: {
    marginLeft: 6,
    color: colors.primary,
    fontWeight: '700',
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 18,
  },
  finishButton: {
    backgroundColor: colors.accent,
  },
  nextText: {
    color: '#FFF',
    fontWeight: '700',
    marginRight: 6,
  },
});
