// src/components/planner/ItineraryTab.js
// Cronograma dia a dia: datas da viagem + atividades (atrações, restaurantes...) por dia.
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme';
import {
  addDays,
  brToISO,
  diffDays,
  formatDayLabel,
  isoToBR,
  isValidTime,
  maskDateInput,
  maskTimeInput,
  newId,
} from '../../utils/dates';
import { ITEM_TYPES, MAX_TRIP_DAYS, sortByTime, tripLength } from '../../utils/planner';

const typeInfo = (value) => ITEM_TYPES.find((t) => t.value === value) ?? ITEM_TYPES[3];

function DayCard({ dayNumber, dateIso, items, onAdd, onRemove }) {
  const [adding, setAdding] = useState(false);
  const [time, setTime] = useState('');
  const [title, setTitle] = useState('');
  const [type, setType] = useState('attraction');
  const [formError, setFormError] = useState('');

  const reset = () => {
    setAdding(false);
    setTime('');
    setTitle('');
    setType('attraction');
    setFormError('');
  };

  const handleAdd = () => {
    if (!title.trim()) return setFormError('Informe o nome da atividade.');
    if (!isValidTime(time)) return setFormError('Horário inválido (use HH:MM).');
    onAdd({ id: newId(), time, title: title.trim(), type });
    return reset();
  };

  return (
    <View style={styles.dayCard}>
      <View style={styles.dayHeader}>
        <View style={styles.dayBadge}>
          <Text style={styles.dayBadgeText}>Dia {dayNumber}</Text>
        </View>
        <Text style={styles.dayDate}>{formatDayLabel(dateIso)}</Text>
        <Text style={styles.dayCount}>
          {items.length} {items.length === 1 ? 'atividade' : 'atividades'}
        </Text>
      </View>

      {items.map((item) => {
        const info = typeInfo(item.type);
        return (
          <View key={item.id} style={styles.item}>
            <Text style={styles.itemTime}>{item.time || '--:--'}</Text>
            <Ionicons name={info.icon} size={18} color={colors.primary} />
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={styles.itemTitle}>{item.title}</Text>
              <Text style={styles.itemType}>{info.label}</Text>
            </View>
            <TouchableOpacity
              onPress={() => onRemove(item.id)}
              accessibilityLabel={`Remover ${item.title}`}
            >
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
            </TouchableOpacity>
          </View>
        );
      })}

      {adding ? (
        <View style={styles.form}>
          <View style={styles.formRow}>
            <TextInput
              style={[styles.input, styles.timeInput]}
              placeholder="09:00"
              placeholderTextColor={colors.textMuted}
              value={time}
              onChangeText={(t) => setTime(maskTimeInput(t))}
              keyboardType="number-pad"
              maxLength={5}
            />
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Ex.: Templo Senso-ji"
              placeholderTextColor={colors.textMuted}
              value={title}
              onChangeText={setTitle}
              onSubmitEditing={handleAdd}
              autoFocus
            />
          </View>

          <View style={styles.typeRow}>
            {ITEM_TYPES.map((t) => {
              const selected = t.value === type;
              return (
                <TouchableOpacity
                  key={t.value}
                  style={[styles.typeChip, selected && styles.typeChipSelected]}
                  onPress={() => setType(t.value)}
                >
                  <Ionicons name={t.icon} size={14} color={selected ? '#FFF' : colors.primary} />
                  <Text style={[styles.typeChipText, selected && { color: '#FFF' }]}>
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {!!formError && <Text style={styles.errorText}>{formError}</Text>}

          <View style={styles.formActions}>
            <TouchableOpacity onPress={reset} style={styles.cancelButton}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleAdd} style={styles.addButton}>
              <Text style={styles.addButtonText}>Adicionar</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity style={styles.addLink} onPress={() => setAdding(true)}>
          <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
          <Text style={styles.addLinkText}>Adicionar atividade</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export default function ItineraryTab({ trip, updatePlan }) {
  const [startText, setStartText] = useState(isoToBR(trip.startDate));
  const [endText, setEndText] = useState(isoToBR(trip.endDate));
  const [selectedDay, setSelectedDay] = useState(1);

  const itinerary = trip.itinerary ?? {};
  const days = tripLength(trip);
  // Se a viagem for encurtada, o dia selecionado não pode passar do último
  const currentDay = Math.min(Math.max(selectedDay, 1), Math.max(days, 1));

  const startIso = brToISO(startText);
  const endIso = brToISO(endText);

  let dateError = '';
  if (startText.length === 10 && !startIso) dateError = 'Data de início inválida.';
  else if (endText.length === 10 && !endIso) dateError = 'Data de fim inválida.';
  else if (startIso && endIso && diffDays(startIso, endIso) < 0)
    dateError = 'A data de fim deve ser depois da data de início.';
  else if (startIso && endIso && diffDays(startIso, endIso) + 1 > MAX_TRIP_DAYS)
    dateError = `A viagem pode ter no máximo ${MAX_TRIP_DAYS} dias.`;

  const changeDate = (field, text) => {
    const masked = maskDateInput(text);
    if (field === 'startDate') setStartText(masked);
    else setEndText(masked);

    const iso = brToISO(masked);
    const other = field === 'startDate' ? endIso : startIso;
    const [s, e] = field === 'startDate' ? [iso, other] : [other, iso];
    const validRange = !s || !e || (diffDays(s, e) >= 0 && diffDays(s, e) + 1 <= MAX_TRIP_DAYS);
    if (iso && validRange) updatePlan({ [field]: iso });
  };

  const setDayItems = (dayNumber, items) =>
    updatePlan({ itinerary: { ...itinerary, [dayNumber]: items } });

  // Atividades em dias que ficaram fora do período (ex.: a viagem foi encurtada)
  const hiddenCount = Object.entries(itinerary)
    .filter(([day]) => Number(day) > days)
    .reduce((sum, [, items]) => sum + (items?.length ?? 0), 0);

  return (
    <View>
      <View style={styles.datesCard}>
        <Text style={styles.sectionTitle}>Datas da viagem</Text>
        <View style={styles.datesRow}>
          <View style={styles.dateField}>
            <Text style={styles.label}>Início</Text>
            <TextInput
              style={styles.input}
              placeholder="DD/MM/AAAA"
              placeholderTextColor={colors.textMuted}
              value={startText}
              onChangeText={(t) => changeDate('startDate', t)}
              keyboardType="number-pad"
              maxLength={10}
            />
          </View>
          <Ionicons name="arrow-forward" size={20} color={colors.textMuted} style={styles.arrow} />
          <View style={styles.dateField}>
            <Text style={styles.label}>Fim</Text>
            <TextInput
              style={styles.input}
              placeholder="DD/MM/AAAA"
              placeholderTextColor={colors.textMuted}
              value={endText}
              onChangeText={(t) => changeDate('endDate', t)}
              keyboardType="number-pad"
              maxLength={10}
            />
          </View>
        </View>
        {!!dateError && <Text style={styles.errorText}>{dateError}</Text>}
        {days > 0 && !dateError && (
          <Text style={styles.daysSummary}>
            {days} {days === 1 ? 'dia' : 'dias'} de viagem
          </Text>
        )}
      </View>

      {days === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="calendar-outline" size={48} color={colors.textMuted} />
          <Text style={styles.emptyText}>
            Informe as datas de início e fim para montar o cronograma dia a dia.
          </Text>
        </View>
      ) : (
        <>
          {/* Faixa com todos os dias: mostra a data e quantas atividades cada um tem */}
          <Text style={styles.stripHint}>Escolha o dia para adicionar atividades:</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.strip}
          >
            {Array.from({ length: days }, (_, i) => i + 1).map((dayNumber) => {
              const count = itinerary[dayNumber]?.length ?? 0;
              const selected = dayNumber === currentDay;
              const dateIso = addDays(trip.startDate, dayNumber - 1);
              return (
                <TouchableOpacity
                  key={dayNumber}
                  style={[styles.dayChip, selected && styles.dayChipSelected]}
                  onPress={() => setSelectedDay(dayNumber)}
                  accessibilityLabel={`Dia ${dayNumber}`}
                >
                  <Text style={[styles.dayChipTitle, selected && styles.dayChipTextSelected]}>
                    Dia {dayNumber}
                  </Text>
                  <Text style={[styles.dayChipDate, selected && styles.dayChipTextSelected]}>
                    {isoToBR(dateIso).slice(0, 5)}
                  </Text>
                  <View
                    style={[
                      styles.dayChipCount,
                      count > 0 && styles.dayChipCountFilled,
                      selected && styles.dayChipCountSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayChipCountText,
                        count > 0 && { color: '#FFF' },
                        selected && { color: colors.primary },
                      ]}
                    >
                      {count}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {(() => {
            const items = sortByTime(itinerary[currentDay] ?? []);
            return (
              <DayCard
                key={currentDay}
                dayNumber={currentDay}
                dateIso={addDays(trip.startDate, currentDay - 1)}
                items={items}
                onAdd={(item) => setDayItems(currentDay, [...items, item])}
                onRemove={(id) =>
                  setDayItems(
                    currentDay,
                    items.filter((it) => it.id !== id),
                  )
                }
              />
            );
          })()}

          {/* Navegação entre os dias */}
          <View style={styles.dayNav}>
            <TouchableOpacity
              style={[styles.dayNavButton, currentDay === 1 && styles.dayNavDisabled]}
              onPress={() => setSelectedDay(currentDay - 1)}
              disabled={currentDay === 1}
            >
              <Ionicons name="chevron-back" size={18} color={colors.primary} />
              <Text style={styles.dayNavText}>Dia anterior</Text>
            </TouchableOpacity>
            <Text style={styles.dayNavCounter}>
              {currentDay} de {days}
            </Text>
            <TouchableOpacity
              style={[styles.dayNavButton, currentDay === days && styles.dayNavDisabled]}
              onPress={() => setSelectedDay(currentDay + 1)}
              disabled={currentDay === days}
            >
              <Text style={styles.dayNavText}>Próximo dia</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.primary} />
            </TouchableOpacity>
          </View>
        </>
      )}

      {hiddenCount > 0 && (
        <Text style={styles.hiddenNote}>
          {hiddenCount} {hiddenCount === 1 ? 'atividade está' : 'atividades estão'} em dias fora do
          período atual. Aumente a data de fim para vê-las.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  datesCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  datesRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  dateField: { flex: 1 },
  arrow: { marginHorizontal: 8, marginBottom: 12 },
  label: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.background,
    minWidth: 0,
  },
  daysSummary: {
    marginTop: 8,
    color: colors.accent,
    fontWeight: '700',
  },
  errorText: {
    color: colors.danger,
    marginTop: 8,
    fontSize: 13,
  },
  empty: {
    alignItems: 'center',
    padding: 24,
  },
  emptyText: {
    marginTop: 8,
    textAlign: 'center',
    color: colors.textMuted,
    fontSize: 15,
  },
  dayCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  dayBadge: {
    backgroundColor: colors.primary,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  dayBadgeText: {
    color: '#FFF',
    fontWeight: '800',
    fontSize: 13,
  },
  dayDate: {
    marginLeft: 8,
    fontWeight: '600',
    color: colors.text,
    flex: 1,
  },
  dayCount: {
    fontSize: 12,
    color: colors.textMuted,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  itemTime: {
    width: 48,
    fontWeight: '700',
    color: colors.primaryDark,
    fontVariant: ['tabular-nums'],
  },
  itemTitle: {
    fontSize: 15,
    color: colors.text,
  },
  itemType: {
    fontSize: 12,
    color: colors.textMuted,
  },
  addLink: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingVertical: 4,
  },
  addLinkText: {
    marginLeft: 6,
    color: colors.primary,
    fontWeight: '600',
  },
  form: {
    marginTop: 10,
  },
  formRow: {
    flexDirection: 'row',
  },
  timeInput: {
    width: 74,
    marginRight: 8,
    textAlign: 'center',
  },
  typeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginRight: 6,
    marginBottom: 6,
  },
  typeChipSelected: {
    backgroundColor: colors.primary,
  },
  typeChipText: {
    marginLeft: 4,
    fontSize: 13,
    color: colors.primary,
    fontWeight: '600',
  },
  formActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 6,
  },
  cancelButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  cancelText: {
    color: colors.textMuted,
    fontWeight: '600',
  },
  addButton: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  addButtonText: {
    color: '#FFF',
    fontWeight: '700',
  },
  stripHint: {
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: 6,
  },
  strip: {
    paddingBottom: 10,
  },
  dayChip: {
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginRight: 8,
    minWidth: 64,
  },
  dayChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dayChipTitle: {
    fontWeight: '800',
    color: colors.text,
    fontSize: 13,
  },
  dayChipDate: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  dayChipTextSelected: {
    color: '#FFF',
  },
  dayChipCount: {
    marginTop: 6,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  dayChipCountFilled: {
    backgroundColor: colors.accent,
  },
  dayChipCountSelected: {
    backgroundColor: '#FFF',
  },
  dayChipCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
  },
  dayNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  dayNavButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.card,
  },
  dayNavDisabled: {
    opacity: 0.35,
  },
  dayNavText: {
    color: colors.primary,
    fontWeight: '700',
    marginHorizontal: 4,
  },
  dayNavCounter: {
    color: colors.textMuted,
    fontSize: 13,
  },
  hiddenNote: {
    textAlign: 'center',
    color: colors.warning,
    marginTop: 4,
    fontSize: 13,
  },
});
