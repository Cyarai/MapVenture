import { useEffect } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { snapPhotoUri } from '../snaps';
import { colors, fonts, radius, shadow, text } from '../theme';
import type { Snap } from '../types';
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, PauseIcon, PlayIcon } from './icons';

const STEP_MS = 5000;

interface Props {
  snaps: Snap[];
  index: number;
  playing: boolean;
  onStep: (index: number) => void;
  onPlayingChange: (playing: boolean) => void;
  onTogglePlay: () => void;
  onExit: () => void;
}

function formatWhen(ts: number): string {
  return new Date(ts).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function TripReplay({ snaps, index, playing, onStep, onPlayingChange, onTogglePlay, onExit }: Props) {
  const insets = useSafeAreaInsets();
  const snap = snaps[index];
  const last = snaps.length - 1;

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      if (index < last) onStep(index + 1);
      else onPlayingChange(false);
    }, STEP_MS);
    return () => clearTimeout(timer);
  }, [playing, index, last, onStep, onPlayingChange]);

  if (!snap) return null;

  return (
    <>
      <View style={[styles.chip, shadow.tool, { top: insets.top + 12 }]}>
        <View>
          <Text style={text.kicker}>Replay</Text>
          <Text style={styles.chipTitle}>My Day</Text>
        </View>
        <Pressable onPress={onExit} accessibilityRole="button" accessibilityLabel="Exit replay" style={styles.close}>
          <CloseIcon />
        </Pressable>
      </View>

      <View style={[styles.card, shadow.panel, { bottom: Math.max(insets.bottom, 12) + 8 }]} accessibilityLabel="Trip replay">
        <Image source={{ uri: snapPhotoUri(snap) }} style={styles.photo} accessibilityLabel={`Snap at ${snap.placeName}`} />
        <View style={{ padding: 16, paddingTop: 12 }}>
          <View style={styles.progress}>
            {snaps.map((s, i) => (
              <Pressable key={s.id} onPress={() => onStep(i)} accessibilityRole="button" accessibilityLabel={`Go to snap ${i + 1} of ${snaps.length}`} style={styles.segHit}>
                <View style={[styles.seg, i <= index && styles.segOn]} />
              </Pressable>
            ))}
          </View>
          <View style={styles.row}>
            <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
              <Text style={text.kicker}>
                Snap {index + 1} of {snaps.length} · {formatWhen(snap.timestamp)}
              </Text>
              <Text style={styles.place} numberOfLines={2}>
                {snap.placeName}
              </Text>
              {snap.caption ? (
                <Text style={text.small} numberOfLines={2}>
                  {snap.caption}
                </Text>
              ) : null}
            </View>
            <View style={styles.controls}>
              <Pressable onPress={() => onStep(index - 1)} disabled={index === 0} accessibilityRole="button" accessibilityLabel="Previous snap" style={[styles.ctl, index === 0 && styles.disabled]}>
                <ChevronLeftIcon />
              </Pressable>
              <Pressable
                onPress={onTogglePlay}
                accessibilityRole="button"
                accessibilityLabel={playing ? 'Pause replay' : index === last ? 'Replay from start' : 'Play replay'}
                style={[styles.ctl, styles.play]}
              >
                {playing ? <PauseIcon color={colors.onLagoon} /> : <PlayIcon color={colors.onLagoon} />}
              </Pressable>
              <Pressable onPress={() => onStep(index + 1)} disabled={index === last} accessibilityRole="button" accessibilityLabel="Next snap" style={[styles.ctl, index === last && styles.disabled]}>
                <ChevronRightIcon />
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  chip: { position: 'absolute', left: 12, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 16, paddingRight: 6, paddingVertical: 6, backgroundColor: colors.paper, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line },
  chipTitle: { fontFamily: fonts.head, fontSize: 17, fontWeight: '700', color: colors.ink },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  card: { position: 'absolute', left: 12, right: 12, backgroundColor: colors.paper, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  photo: { width: '100%', height: 200, backgroundColor: colors.mist2 },
  progress: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  segHit: { flex: 1, height: 20, justifyContent: 'center' },
  seg: { height: 4, borderRadius: 2, backgroundColor: colors.lineStrong },
  segOn: { backgroundColor: colors.lagoon },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  place: { fontFamily: fonts.head, fontSize: 22, lineHeight: 26, fontWeight: '700', color: colors.ink, marginTop: 2 },
  controls: { flexDirection: 'row', gap: 8 },
  ctl: { width: 44, height: 44, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center' },
  play: { backgroundColor: colors.lagoon, borderColor: colors.lagoon },
  disabled: { opacity: 0.4 },
});
