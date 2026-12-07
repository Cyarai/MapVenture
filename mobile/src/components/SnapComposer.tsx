import { useMemo, useState } from 'react';
import { Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { snapPhotoUri } from '../snaps';
import { colors, radius, text } from '../theme';
import type { City, Snap } from '../types';
import type { DevicePosition } from '../location';

export interface SnapDraft {
  photoFile: string;
  fromCamera: boolean;
  device: DevicePosition | null;
  photo: { lat: number; lng: number } | null;
}

type Choice = 'photo' | 'device' | 'pin';

interface Props {
  draft: SnapDraft | null;
  pin: { lng: number; lat: number } | null;
  city?: City;
  error: string;
  onCancel: () => void;
  onSave: (snap: Snap) => void;
}

export default function SnapComposer({ draft, pin, city, error, onCancel, onSave }: Props) {
  const options = useMemo(() => {
    if (!draft) return [];
    const list: { key: Choice; label: string; lat: number; lng: number }[] = [];
    if (draft.photo) list.push({ key: 'photo', label: 'Where the photo was taken', ...draft.photo });
    if (draft.device) list.push({ key: 'device', label: `My current location (±${Math.round(draft.device.accuracy)} m)`, lat: draft.device.lat, lng: draft.device.lng });
    if (pin) list.push({ key: 'pin', label: city ? `Pinned place: ${city.name}` : 'Dropped pin', lat: pin.lat, lng: pin.lng });
    const order: Choice[] = draft.fromCamera ? ['device', 'pin', 'photo'] : ['photo', 'pin', 'device'];
    return list.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  }, [draft, pin, city]);

  const [picked, setPicked] = useState<Choice | null>(null);
  const [placeName, setPlaceName] = useState('');
  const [caption, setCaption] = useState('');

  if (!draft) return null;
  const selected = options.find((o) => o.key === picked) ?? options[0];

  const save = () => {
    if (!selected) return;
    onSave({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      cityName: selected.key === 'pin' && city ? city.name : '',
      placeName: placeName.trim() || (selected.key === 'device' ? 'My location' : selected.key === 'photo' ? 'Photo location' : 'Dropped pin'),
      caption: caption.trim().slice(0, 140),
      timestamp: Date.now(),
      photoFile: draft.photoFile,
      lat: selected.lat,
      lng: selected.lng,
      locationSource: selected.key,
    });
    setPicked(null);
    setPlaceName('');
    setCaption('');
  };

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onCancel}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.scrim}>
        <View style={styles.card}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20 }}>
            <Text style={text.h2}>Add to your map</Text>
            <Image source={{ uri: snapPhotoUri(draft) }} style={styles.preview} accessibilityLabel="Preview of your photo" />

            <Text style={styles.label}>Where was this taken?</Text>
            {options.length === 0 ? (
              <Text style={styles.error}>Location is unavailable. Allow location access, or drop a pin on the map first, then try again.</Text>
            ) : (
              options.map((o) => {
                const on = o.key === selected?.key;
                return (
                  <Pressable key={o.key} onPress={() => setPicked(o.key)} accessibilityRole="radio" accessibilityState={{ selected: on }} style={[styles.option, on && styles.optionOn]}>
                    <View style={[styles.radio, on && styles.radioOn]}>{on && <View style={styles.radioDot} />}</View>
                    <Text style={styles.optionText}>{o.label}</Text>
                  </Pressable>
                );
              })
            )}

            <Text style={styles.label}>Place name (optional)</Text>
            <TextInput value={placeName} onChangeText={setPlaceName} maxLength={60} placeholder="Eiffel Tower, a quiet café…" placeholderTextColor={colors.mut} style={styles.input} />
            <Text style={styles.label}>Caption</Text>
            <TextInput value={caption} onChangeText={setCaption} maxLength={140} placeholder="What made this spot special?" placeholderTextColor={colors.mut} style={styles.input} />

            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Text style={[text.small, { marginTop: 12 }]}>Snaps are saved on this phone only and are placed on the map at the location you choose.</Text>

            <View style={styles.actions}>
              <Pressable onPress={onCancel} accessibilityRole="button" style={styles.cancel}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable onPress={save} disabled={!selected} accessibilityRole="button" style={[styles.save, !selected && { opacity: 0.4 }]}>
                <Text style={styles.saveText}>Save to map</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.scrim },
  card: { maxHeight: '92%', backgroundColor: colors.paper, borderTopLeftRadius: radius.lg + 4, borderTopRightRadius: radius.lg + 4 },
  preview: { width: '100%', height: 190, borderRadius: radius.md, marginTop: 14, backgroundColor: colors.mist2 },
  label: { fontSize: 14, fontWeight: '700', color: colors.mut, marginTop: 16, marginBottom: 6 },
  input: { height: 48, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.lineStrong, paddingHorizontal: 12, fontSize: 15, color: colors.ink, backgroundColor: '#fff' },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 12, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.line, marginBottom: 8 },
  optionOn: { borderColor: colors.lagoon, backgroundColor: colors.mist },
  optionText: { flex: 1, fontSize: 15, color: colors.ink },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: colors.lagoon },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.lagoon },
  error: { color: colors.danger, fontSize: 13.5, marginTop: 10 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 18 },
  cancel: { minHeight: 48, paddingHorizontal: 20, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.lineStrong, justifyContent: 'center' },
  cancelText: { fontSize: 15, fontWeight: '700', color: colors.ink },
  save: { minHeight: 48, paddingHorizontal: 22, borderRadius: radius.md, backgroundColor: colors.lagoon, justifyContent: 'center' },
  saveText: { fontSize: 15, fontWeight: '700', color: colors.onLagoon },
});
