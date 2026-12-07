import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { snapPhotoUri } from '../snaps';
import { colors, radius, text } from '../theme';
import type { Snap } from '../types';
import { CameraIcon, PlayIcon } from './icons';

interface Props {
  snaps: Snap[];
  busy: boolean;
  canReplay: boolean;
  onAdd: () => void;
  onReplay: () => void;
  onOpen: (snap: Snap) => void;
}

export default function SnapDock({ snaps, busy, canReplay, onAdd, onReplay, onOpen }: Props) {
  return (
    <View style={styles.dock}>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>My Day</Text>
          <Text style={text.small}>
            {snaps.length ? `${snaps.length} snap${snaps.length > 1 ? 's' : ''} on your map` : 'Photos you take appear on the map'}
          </Text>
        </View>
        {canReplay && (
          <Pressable onPress={onReplay} accessibilityRole="button" accessibilityLabel="Replay my day" style={({ pressed }) => [styles.ghost, pressed && styles.pressed]}>
            <PlayIcon size={18} color={colors.lagoon} />
            <Text style={styles.ghostText}>Replay</Text>
          </Pressable>
        )}
        <Pressable
          onPress={onAdd}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel="Add a snap"
          style={({ pressed }) => [styles.primary, (pressed || busy) && styles.pressed]}
        >
          <CameraIcon size={18} color={colors.onLagoon} />
          <Text style={styles.primaryText}>{busy ? 'Working…' : 'Snap'}</Text>
        </Pressable>
      </View>

      {snaps.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
          {snaps.slice(0, 12).map((s) => (
            <Pressable key={s.id} onPress={() => onOpen(s)} accessibilityRole="button" accessibilityLabel={`Open snap at ${s.placeName}`} style={styles.thumbWrap}>
              <Image source={{ uri: snapPhotoUri(s) }} style={styles.thumb} />
              <Text numberOfLines={1} style={styles.thumbName}>
                {s.placeName}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  dock: { marginTop: 22, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 17, fontWeight: '800', color: colors.ink },
  primary: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 16, borderRadius: radius.md, backgroundColor: colors.lagoon },
  primaryText: { color: colors.onLagoon, fontWeight: '700', fontSize: 15 },
  ghost: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.lagoon },
  ghostText: { color: colors.lagoon, fontWeight: '700', fontSize: 15 },
  pressed: { opacity: 0.7 },
  strip: { gap: 10, paddingTop: 14 },
  thumbWrap: { width: 84 },
  thumb: { width: 84, height: 84, borderRadius: radius.md, backgroundColor: colors.mist2, borderWidth: 2, borderColor: colors.pin },
  thumbName: { fontSize: 12, fontWeight: '600', color: colors.ink, marginTop: 4 },
});
