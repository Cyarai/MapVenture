import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { safeImageUrl } from '../config';
import { haversine } from '../geo';
import { colors, COLOR_BY_CATEGORY, radius, shadow } from '../theme';
import type { PlaceCategory, SelectedPlace } from '../types';
import { CloseIcon } from './icons';

const TITLES: Record<PlaceCategory, string> = { landmarks: 'Landmark', eat: 'Food & Drink', things: 'Activity' };

function formatDistance(km: number): string {
  return km < 1 ? `${Math.max(10, Math.round(km * 1000))} m away` : `${km.toFixed(1)} km away`;
}

interface Props {
  selected: SelectedPlace;
  pin: { lng: number; lat: number } | null;
  bottom: number;
  onClose: () => void;
}

export default function PlaceCard({ selected, pin, bottom, onClose }: Props) {
  const { place, category } = selected;
  const photo = safeImageUrl(place.photoUrl);
  const distance = pin ? ` · ${formatDistance(haversine(pin.lat, pin.lng, place.lat, place.lng))}` : '';
  return (
    <View style={[styles.card, shadow.panel, { bottom }]} accessibilityRole="summary" accessibilityLabel={`Selected place: ${place.name}`}>
      {photo && <Image source={{ uri: photo }} style={styles.img} />}
      <View style={styles.body}>
        <Text style={[styles.cat, { color: COLOR_BY_CATEGORY[category] }]}>
          {TITLES[category]}
          {distance}
        </Text>
        <Text style={styles.name} numberOfLines={2}>
          {place.name}
        </Text>
        <Text style={styles.desc} numberOfLines={2}>
          {place.description}
        </Text>
      </View>
      <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close place card" hitSlop={10} style={styles.close}>
        <CloseIcon size={18} color={colors.mut} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    left: 12,
    right: 12,
    flexDirection: 'row',
    gap: 12,
    padding: 10,
    backgroundColor: colors.paper,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
  },
  img: { width: 72, height: 72, borderRadius: radius.md, backgroundColor: colors.mist2 },
  body: { flex: 1, justifyContent: 'center', paddingRight: 26 },
  cat: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6, textTransform: 'uppercase' },
  name: { fontSize: 16.5, fontWeight: '700', color: colors.ink, marginTop: 2 },
  desc: { fontSize: 13, color: colors.mut, marginTop: 1 },
  close: { position: 'absolute', top: 10, right: 10 },
});
