// src/screens/HomeScreen.js
// Dashboard: busca por texto + filtro de região + FlatList de países.
import React, { useState } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import useCountries from '../hooks/useCountries';
import CountryCard from '../components/CountryCard';
import RegionFilter, { REGIONS } from '../components/RegionFilter';
import LoadingIndicator from '../components/LoadingIndicator';
import useResponsive from '../hooks/useResponsive';
import { colors } from '../theme';

// Nome do continente em português (Antarctic não tem botão de filtro, mas pode aparecer na busca)
const regionLabel = (value) =>
  REGIONS.find((r) => r.value === value)?.label ?? (value === 'Antarctic' ? 'Antártida' : value);

export default function HomeScreen({ navigation }) {
  const [region, setRegion] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const { countries, loading, error, otherRegions } = useCountries(region, searchQuery, reloadKey);
  const { gridColumns } = useResponsive();
  const isGrid = gridColumns > 1;

  // Estado vazio "inteligente": diz onde a busca encontrou resultados e oferece atalhos
  const renderEmpty = () => {
    const term = searchQuery.trim();

    if (!term) {
      return (
        <View style={styles.feedback}>
          <Ionicons name="search-outline" size={56} color={colors.textMuted} />
          <Text style={styles.feedbackText}>Nenhum país encontrado.</Text>
        </View>
      );
    }

    // Nada no continente escolhido, mas encontrado em outros
    if (otherRegions.length > 0) {
      const total = otherRegions.reduce((sum, r) => sum + r.count, 0);
      return (
        <View style={styles.feedback}>
          <Ionicons name="earth-outline" size={56} color={colors.primary} />
          <Text style={styles.feedbackTitle}>
            Nenhum resultado para "{term}" em {regionLabel(region)}
          </Text>
          <Text style={styles.feedbackText}>
            Encontrado em:{' '}
            {otherRegions.map((r) => `${regionLabel(r.region)} (${r.count})`).join(', ')}
          </Text>

          <View style={styles.shortcutRow}>
            {otherRegions
              .filter((r) => REGIONS.some((opt) => opt.value === r.region))
              .map((r) => (
                <TouchableOpacity
                  key={r.region}
                  style={styles.shortcutChip}
                  onPress={() => setRegion(r.region)}
                >
                  <Ionicons name="location-outline" size={16} color={colors.primary} />
                  <Text style={styles.shortcutChipText}>Ver em {regionLabel(r.region)}</Text>
                </TouchableOpacity>
              ))}
          </View>

          <TouchableOpacity style={styles.retryButton} onPress={() => setRegion('All')}>
            <Ionicons name="globe-outline" size={18} color="#FFF" />
            <Text style={styles.retryText}>Buscar em todos os continentes ({total})</Text>
          </TouchableOpacity>
        </View>
      );
    }

    // Nada em lugar nenhum
    return (
      <View style={styles.feedback}>
        <Ionicons name="search-outline" size={56} color={colors.textMuted} />
        <Text style={styles.feedbackTitle}>Nenhum país encontrado para "{term}"</Text>
        <Text style={styles.feedbackText}>
          Confira a grafia. Você pode buscar em português ou inglês (ex.: Japão ou Japan).
        </Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => setSearchQuery('')}>
          <Ionicons name="close-circle-outline" size={18} color="#FFF" />
          <Text style={styles.retryText}>Limpar busca</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderContent = () => {
    if (loading) {
      return <LoadingIndicator message="Buscando países..." />;
    }

    if (error) {
      return (
        <View style={styles.feedback}>
          <Ionicons name="cloud-offline-outline" size={56} color={colors.danger} />
          <Text style={styles.feedbackText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => setReloadKey((k) => k + 1)}>
            <Ionicons name="refresh" size={18} color="#FFF" />
            <Text style={styles.retryText}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <FlatList
        // numColumns não pode mudar "ao vivo": a key força recriar a lista ao redimensionar
        key={`grid-${gridColumns}`}
        numColumns={gridColumns}
        data={countries}
        keyExtractor={(item) => item.cca3}
        renderItem={({ item }) => (
          <View style={isGrid ? { width: `${100 / gridColumns}%`, padding: 6 } : null}>
            <CountryCard
              country={item}
              grid={isGrid}
              onPress={() => navigation.navigate('Details', { country: item })}
            />
          </View>
        )}
        contentContainerStyle={[
          countries.length === 0 ? styles.emptyList : styles.list,
          isGrid && styles.gridList,
        ]}
        ListHeaderComponent={
          countries.length > 0 ? (
            <Text style={[styles.counter, isGrid && { marginHorizontal: 6 }]}>
              {countries.length} {countries.length === 1 ? 'país encontrado' : 'países encontrados'}
            </Text>
          ) : null
        }
        ListEmptyComponent={renderEmpty()}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={12}
        windowSize={10}
      />
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.inner}>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar país (ex.: Japão ou Japan)"
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCorrect={false}
            returnKeyType="search"
          />
          {!!searchQuery && (
            <TouchableOpacity onPress={() => setSearchQuery('')} accessibilityLabel="Limpar busca">
              <Ionicons name="close-circle" size={20} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        <View>
          <RegionFilter selectedRegion={region} onSelectRegion={setRegion} />
        </View>

        <View style={styles.content}>{renderContent()}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  // Limita a largura em telas muito grandes e centraliza o conteúdo
  inner: {
    flex: 1,
    width: '100%',
    maxWidth: 1400,
    alignSelf: 'center',
  },
  gridList: {
    paddingHorizontal: 10,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    marginHorizontal: 16,
    marginTop: 16,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    minWidth: 0, // na web o input não encolhe sem isso
    paddingVertical: 12,
    paddingHorizontal: 8,
    fontSize: 16,
    color: colors.text,
  },
  content: { flex: 1 },
  list: { paddingBottom: 24 },
  emptyList: { flexGrow: 1 },
  counter: {
    marginHorizontal: 16,
    marginBottom: 4,
    color: colors.textMuted,
    fontSize: 13,
  },
  feedback: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  feedbackTitle: {
    marginTop: 12,
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  shortcutRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 16,
  },
  shortcutChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    margin: 4,
    backgroundColor: colors.card,
  },
  shortcutChipText: {
    marginLeft: 4,
    color: colors.primary,
    fontWeight: '600',
  },
  feedbackText: {
    marginTop: 12,
    fontSize: 16,
    color: colors.textMuted,
    textAlign: 'center',
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 16,
  },
  retryText: {
    color: '#FFF',
    fontWeight: '700',
    marginLeft: 6,
  },
});
