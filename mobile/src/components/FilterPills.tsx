import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, COLOR_BY_CATEGORY, radius, shadow } from '../theme';
import type { NearbyPlaces } from '../types';
import type { PlaceFilter } from './MapCanvas';

interface Props {
  places: NearbyPlaces;
  value: PlaceFilter;
  onChange: (value: PlaceFilter) => void;
}

export default function FilterPills({ places, value, onChange }: Props) {
  const total = places.landmarks.length + places.eat.length + places.things.length;
  const items: { id: PlaceFilter; label: string }[] = [
    { id: 'all', label: `All ${total}` },
    { id: 'landmarks', label: `Landmarks ${places.landmarks.length}` },
    { id: 'eat', label: `Eat ${places.eat.length}` },
    { id: 'things', label: `Do ${places.things.length}` },
  ];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} accessibilityLabel="Filter map pins by category">
      {items.map((f) => {
        const on = value === f.id;
        return (
          <Pressable
            key={f.id}
            onPress={() => onChange(f.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={[styles.pill, on && styles.pillOn]}
          >
            {f.id !== 'all' && <View style={[styles.dot, { backgroundColor: COLOR_BY_CATEGORY[f.id] }]} />}
            <Text style={[styles.text, on && styles.textOn]}>{f.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingHorizontal: 12 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadow.tool,
  },
  pillOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  dot: { width: 10, height: 10, borderRadius: 5 },
  text: { fontSize: 13.5, fontWeight: '700', color: colors.ink },
  textOn: { color: '#fff' },
});
