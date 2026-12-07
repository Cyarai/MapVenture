import { Alert, Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { snapPhotoUri, timeAgo } from '../snaps';
import { colors, radius, text } from '../theme';
import type { Snap } from '../types';

interface Props {
  snap: Snap | null;
  onClose: () => void;
  onDelete: (snap: Snap) => void;
  onShowOnMap: (snap: Snap) => void;
}

export default function SnapViewer({ snap, onClose, onDelete, onShowOnMap }: Props) {
  if (!snap) return null;
  const confirmDelete = () =>
    Alert.alert('Delete this snap?', 'The photo is removed from this phone and from your map.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => onDelete(snap) },
    ]);
  const hasLocation = snap.lat !== undefined && snap.lng !== undefined;
  return (
    <Modal visible animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.scrim}>
        <View style={styles.card}>
          <Image source={{ uri: snapPhotoUri(snap) }} style={styles.img} resizeMode="cover" accessibilityLabel={snap.placeName} />
          <View style={{ padding: 18 }}>
            <Text style={text.h2}>{snap.placeName}</Text>
            <Text style={[text.small, { marginTop: 4 }]}>
              {timeAgo(snap.timestamp)}
              {snap.caption ? ` · ${snap.caption}` : ''}
            </Text>
            <View style={styles.actions}>
              <Pressable onPress={confirmDelete} accessibilityRole="button" style={styles.btn}>
                <Text style={[styles.btnText, { color: colors.danger }]}>Delete</Text>
              </Pressable>
              {hasLocation && (
                <Pressable onPress={() => onShowOnMap(snap)} accessibilityRole="button" style={styles.btn}>
                  <Text style={styles.btnText}>Show on map</Text>
                </Pressable>
              )}
              <Pressable onPress={onClose} accessibilityRole="button" style={[styles.btn, styles.btnPrimary]}>
                <Text style={[styles.btnText, { color: colors.onLagoon }]}>Close</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: colors.scrim, justifyContent: 'center', padding: 16 },
  card: { backgroundColor: colors.paper, borderRadius: radius.lg, overflow: 'hidden' },
  img: { width: '100%', height: 320, backgroundColor: colors.mist2 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 10, marginTop: 16 },
  btn: { minHeight: 46, paddingHorizontal: 16, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.lineStrong, justifyContent: 'center' },
  btnPrimary: { backgroundColor: colors.lagoon, borderColor: colors.lagoon },
  btnText: { fontSize: 15, fontWeight: '700', color: colors.ink },
});
