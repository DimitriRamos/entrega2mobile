// src/components/planner/ChecklistTab.js
// Checklist de viagem personalizado (vem com sugestões e o usuário edita à vontade).
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme';
import { newId } from '../../utils/dates';
import { defaultChecklist } from '../../utils/planner';

export default function ChecklistTab({ trip, updatePlan }) {
  const [newTask, setNewTask] = useState('');
  const checklist = trip.checklist ?? [];

  const done = checklist.filter((t) => t.done).length;
  const progress = checklist.length ? done / checklist.length : 0;

  const save = (list) => updatePlan({ checklist: list });

  const addTask = () => {
    const text = newTask.trim();
    if (!text) return;
    save([...checklist, { id: newId(), text, done: false }]);
    setNewTask('');
  };

  const toggle = (id) => save(checklist.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  const remove = (id) => save(checklist.filter((t) => t.id !== id));

  return (
    <View style={styles.card}>
      <View style={styles.progressHeader}>
        <Text style={styles.sectionTitle}>Checklist da viagem</Text>
        <Text style={styles.progressText}>
          {done}/{checklist.length} concluídas
        </Text>
      </View>
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>

      {checklist.map((task) => (
        <View key={task.id} style={styles.task}>
          <TouchableOpacity
            style={styles.taskToggle}
            onPress={() => toggle(task.id)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: task.done }}
          >
            <Ionicons
              name={task.done ? 'checkbox' : 'square-outline'}
              size={24}
              color={task.done ? colors.accent : colors.textMuted}
            />
            <Text style={[styles.taskText, task.done && styles.taskDone]}>{task.text}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => remove(task.id)}
            accessibilityLabel={`Remover ${task.text}`}
          >
            <Ionicons name="close" size={20} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
      ))}

      {checklist.length === 0 && (
        <TouchableOpacity style={styles.restore} onPress={() => save(defaultChecklist())}>
          <Ionicons name="refresh" size={16} color={colors.primary} />
          <Text style={styles.restoreText}>Usar lista sugerida</Text>
        </TouchableOpacity>
      )}

      <View style={styles.addRow}>
        <TextInput
          style={styles.input}
          placeholder="Nova tarefa (ex.: Trocar dinheiro)"
          placeholderTextColor={colors.textMuted}
          value={newTask}
          onChangeText={setNewTask}
          onSubmitEditing={addTask}
          returnKeyType="done"
        />
        <TouchableOpacity
          style={styles.addButton}
          onPress={addTask}
          accessibilityLabel="Adicionar tarefa"
        >
          <Ionicons name="add" size={22} color="#FFF" />
        </TouchableOpacity>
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
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  progressText: {
    color: colors.textMuted,
    fontSize: 13,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.background,
    marginTop: 8,
    marginBottom: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent,
  },
  task: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  taskToggle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  taskText: {
    marginLeft: 10,
    fontSize: 15,
    color: colors.text,
    flexShrink: 1,
  },
  taskDone: {
    color: colors.textMuted,
    textDecorationLine: 'line-through',
  },
  restore: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  restoreText: {
    marginLeft: 6,
    color: colors.primary,
    fontWeight: '600',
  },
  addRow: {
    flexDirection: 'row',
    marginTop: 12,
  },
  input: {
    flex: 1,
    minWidth: 0,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.background,
  },
  addButton: {
    marginLeft: 8,
    backgroundColor: colors.primary,
    borderRadius: 8,
    width: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
