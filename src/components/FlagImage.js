// src/components/FlagImage.js
// Bandeira com fallback: se uma URL não carregar, tenta a próxima fonte.
// Ordem: flags.png da API -> flags.svg -> flagcdn.com (pelo código cca2) -> ícone de bandeira.
// Ex.: a bandeira do Afeganistão na API aponta para um arquivo da Wikimedia que não existe mais.
import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

/** URL do flagcdn.com a partir do código ISO alfa-2 (ex.: "AF") */
export const flagCdnUrl = (cca2) =>
  cca2 ? `https://flagcdn.com/w320/${cca2.toLowerCase()}.png` : null;

/** Lista de URLs possíveis para a bandeira de um país da API */
export function flagSources(country) {
  const list = [country?.flags?.png, country?.flags?.svg, flagCdnUrl(country?.cca2)];
  return [...new Set(list.filter(Boolean))];
}

export default function FlagImage({ country, sources, style, resizeMode = 'cover', label }) {
  const urls = sources ? [...new Set(sources.filter(Boolean))] : flagSources(country);
  const key = urls.join('|');
  const [index, setIndex] = useState(0);

  // Recomeça do primeiro link quando o país muda
  useEffect(() => {
    setIndex(0);
  }, [key]);

  const accessibilityLabel =
    label || country?.flags?.alt || `Bandeira de ${country?.name?.common ?? 'país'}`;

  if (index >= urls.length) {
    return (
      <View style={[style, styles.placeholder]} accessibilityLabel={accessibilityLabel}>
        <Ionicons name="flag-outline" size={22} color={colors.textMuted} />
      </View>
    );
  }

  return (
    <Image
      key={urls[index]}
      source={{ uri: urls[index] }}
      style={style}
      resizeMode={resizeMode}
      accessibilityLabel={accessibilityLabel}
      onError={() => setIndex((i) => i + 1)}
    />
  );
}

const styles = StyleSheet.create({
  placeholder: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
});
