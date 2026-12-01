// src/components/planner/BudgetTab.js
// Orçamento por categoria na moeda do usuário, convertido para a moeda local do país.
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme';
import useExchangeRate from '../../hooks/useExchangeRate';
import { formatMoney, parseMoneyInput } from '../../services/currencyService';
import { BASE_CURRENCIES, BUDGET_CATEGORIES, budgetTotal } from '../../utils/planner';
import { isoToBR } from '../../utils/dates';

const toInputText = (value) => (value ? String(value).replace('.', ',') : '');

export default function BudgetTab({ trip, updatePlan, currency }) {
  const budget = trip.budget ?? {};
  const base = budget.baseCurrency ?? 'BRL';
  const target = currency?.code;

  // Texto digitado em cada campo (o número é salvo separadamente)
  const [texts, setTexts] = useState(() =>
    Object.fromEntries(BUDGET_CATEGORIES.map((c) => [c.key, toInputText(budget[c.key])])),
  );

  const { rate, date, loading, error } = useExchangeRate(base, target);
  const showConversion = !!target && target !== base;

  const changeValue = (key, text) => {
    const clean = text.replace(/[^\d.,]/g, '');
    setTexts((prev) => ({ ...prev, [key]: clean }));
    updatePlan({ budget: { ...budget, baseCurrency: base, [key]: parseMoneyInput(clean) } });
  };

  const changeBase = (code) => updatePlan({ budget: { ...budget, baseCurrency: code } });

  const total = budgetTotal(budget);
  const convert = (value) => (rate ? value * rate : null);

  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Orçamento estimado</Text>

      <Text style={styles.label}>Sua moeda</Text>
      <View style={styles.currencyRow}>
        {BASE_CURRENCIES.map((code) => {
          const selected = code === base;
          return (
            <TouchableOpacity
              key={code}
              style={[styles.currencyChip, selected && styles.currencyChipSelected]}
              onPress={() => changeBase(code)}
            >
              <Text style={[styles.currencyText, selected && { color: '#FFF' }]}>{code}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {BUDGET_CATEGORIES.map((cat) => {
        const value = Number(budget[cat.key]) || 0;
        const converted = convert(value);
        return (
          <View key={cat.key} style={styles.row}>
            <Ionicons name={cat.icon} size={22} color={colors.primary} />
            <View style={styles.rowInfo}>
              <Text style={styles.rowLabel}>{cat.label}</Text>
              {showConversion && value > 0 && converted !== null && (
                <Text style={styles.rowConverted}>≈ {formatMoney(converted, target)}</Text>
              )}
            </View>
            <View style={styles.inputWrapper}>
              <Text style={styles.prefix}>{base}</Text>
              <TextInput
                style={styles.input}
                placeholder="0,00"
                placeholderTextColor={colors.textMuted}
                value={texts[cat.key]}
                onChangeText={(t) => changeValue(cat.key, t)}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
        );
      })}

      <View style={styles.totalBox}>
        <Text style={styles.totalLabel}>Total estimado</Text>
        <Text style={styles.totalValue}>{formatMoney(total, base)}</Text>

        {showConversion && (
          <View style={styles.conversion}>
            {loading && <ActivityIndicator color="#FFF" />}
            {!loading && error && <Text style={styles.conversionError}>{error}</Text>}
            {!loading && rate && (
              <>
                <Text style={styles.convertedTotal}>≈ {formatMoney(total * rate, target)}</Text>
                <Text style={styles.rateText}>
                  em {currency.name} ({target}) · 1 {base} ={' '}
                  {rate.toLocaleString('pt-BR', { maximumFractionDigits: 4 })} {target}
                  {date ? ` · cotação de ${isoToBR(date)}` : ''}
                </Text>
              </>
            )}
          </View>
        )}
        {!target && <Text style={styles.rateText}>Moeda local do país não informada.</Text>}
        {target && target === base && (
          <Text style={styles.rateText}>O país usa a mesma moeda ({base}).</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  label: {
    fontSize: 12,
    color: colors.textMuted,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  currencyRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  currencyChip: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginRight: 8,
  },
  currencyChipSelected: {
    backgroundColor: colors.primary,
  },
  currencyText: {
    color: colors.primary,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowInfo: {
    flex: 1,
    marginLeft: 10,
  },
  rowLabel: {
    fontSize: 15,
    color: colors.text,
    fontWeight: '600',
  },
  rowConverted: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.background,
    paddingLeft: 8,
    width: 150,
  },
  prefix: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 8,
    paddingVertical: 9,
    fontSize: 15,
    color: colors.text,
    textAlign: 'right',
  },
  totalBox: {
    marginTop: 16,
    backgroundColor: colors.primaryDark,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  totalLabel: {
    color: '#D6E6F2',
    fontSize: 13,
    textTransform: 'uppercase',
  },
  totalValue: {
    color: '#FFF',
    fontSize: 26,
    fontWeight: '800',
    marginTop: 4,
  },
  conversion: {
    marginTop: 8,
    alignItems: 'center',
  },
  convertedTotal: {
    color: colors.warning,
    fontSize: 20,
    fontWeight: '800',
  },
  rateText: {
    color: '#D6E6F2',
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  conversionError: {
    color: '#FFD6D6',
    fontSize: 13,
  },
});
