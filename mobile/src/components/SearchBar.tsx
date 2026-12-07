import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { searchGeocode, type GeocodeResult } from '../api';
import { API_CONFIGURED } from '../config';
import { colors, radius } from '../theme';
import type { City } from '../types';
import { CloseIcon, SearchIcon } from './icons';

interface Props {
  cities: City[];
  busy: boolean;
  onSubmit: (query: string) => void;
  onPickCity: (city: City) => void;
  onPickResult: (result: GeocodeResult) => void;
  onFocus: () => void;
}

export default function SearchBar({ cities, busy, onSubmit, onPickCity, onPickResult, onFocus }: Props) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [remote, setRemote] = useState<GeocodeResult[]>([]);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const q = query.trim().toLowerCase();
  const localMatches = useMemo(
    () =>
      q.length === 0
        ? cities
        : cities.filter((c) => c.name.toLowerCase().includes(q) || c.country.toLowerCase().includes(q)),
    [cities, q]
  );

  useEffect(() => {
    setRemote([]);
    if (!API_CONFIGURED || q.length < 3) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const results = await searchGeocode(query.trim(), controller.signal);
      if (!controller.signal.aborted) setRemote(results.slice(0, 4));
    }, 450);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, query]);

  const close = () => {
    setFocused(false);
    Keyboard.dismiss();
  };

  const showList = focused && (localMatches.length > 0 || remote.length > 0);

  return (
    <View>
      <View style={styles.field}>
        <SearchIcon size={20} color={colors.mut} />
        <TextInput
          ref={inputRef}
          value={query}
          onChangeText={setQuery}
          onFocus={() => {
            setFocused(true);
            onFocus();
          }}
          onSubmitEditing={() => {
            if (!query.trim()) return;
            close();
            onSubmit(query.trim());
          }}
          placeholder="Search a city or place"
          placeholderTextColor={colors.mut}
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
          accessibilityLabel="Search destination"
          style={styles.input}
        />
        {busy ? (
          <ActivityIndicator color={colors.lagoon} />
        ) : query.length > 0 ? (
          <Pressable
            onPress={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            hitSlop={10}
          >
            <CloseIcon size={18} color={colors.mut} />
          </Pressable>
        ) : null}
      </View>

      {showList && (
        <View style={styles.list} accessibilityLabel="Destination suggestions">
          {localMatches.slice(0, 5).map((city) => (
            <Pressable
              key={city.name}
              style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
              onPress={() => {
                setQuery(city.name);
                close();
                onPickCity(city);
              }}
              accessibilityRole="button"
            >
              <Text style={styles.optionTitle}>{city.name}</Text>
              <Text style={styles.optionSub}>{city.country} · curated guide</Text>
            </Pressable>
          ))}
          {remote.map((r) => (
            <Pressable
              key={`${r.lat},${r.lng},${r.displayName}`}
              style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
              onPress={() => {
                setQuery(r.name);
                close();
                onPickResult(r);
              }}
              accessibilityRole="button"
            >
              <Text style={styles.optionTitle} numberOfLines={1}>
                {r.name}
              </Text>
              <Text style={styles.optionSub} numberOfLines={1}>
                {r.subtitle}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 50,
    paddingHorizontal: 14,
    backgroundColor: '#fff',
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.lineStrong,
  },
  input: { flex: 1, fontSize: 16, color: colors.ink, paddingVertical: 0 },
  list: {
    marginTop: 8,
    backgroundColor: '#fff',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
  },
  option: { paddingHorizontal: 14, paddingVertical: 10, minHeight: 48, justifyContent: 'center' },
  optionPressed: { backgroundColor: colors.mist },
  optionTitle: { fontSize: 15, fontWeight: '600', color: colors.ink },
  optionSub: { fontSize: 12.5, color: colors.mut, marginTop: 1 },
});
