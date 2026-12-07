import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, PanResponder, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow } from '../theme';

export type SheetIndex = 0 | 1 | 2;

interface Props {
  index: SheetIndex;
  onIndexChange: (index: SheetIndex) => void;
  visible: boolean;
  header: ReactNode;
  children: ReactNode;
}

const COLLAPSED = 132;

/** Height of the part of the sheet that is on screen for each snap point. */
export function sheetHeights(screenHeight: number, bottomInset: number): [number, number, number] {
  return [COLLAPSED + bottomInset, Math.round(screenHeight * 0.46), Math.round(screenHeight * 0.9)];
}

export default function BottomSheet({ index, onIndexChange, visible, header, children }: Props) {
  const { height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const heights = sheetHeights(screenHeight, insets.bottom);
  const full = heights[2];
  const translateY = useRef(new Animated.Value(full - heights[index])).current;

  const live = useRef({ heights, index, visible, onIndexChange });
  live.current = { heights, index, visible, onIndexChange };

  const target = (i: number) => full - heights[i];

  const animateTo = (value: number) =>
    Animated.spring(translateY, { toValue: value, useNativeDriver: true, bounciness: 0, speed: 16 }).start();

  useEffect(() => {
    animateTo(visible ? target(index) : full + 40);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, visible, full]);

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => {
        const { heights: h, index: i } = live.current;
        const start = h[2] - h[i];
        translateY.setValue(Math.max(0, Math.min(h[2] - h[0], start + g.dy)));
      },
      onPanResponderRelease: (_, g) => {
        const { heights: h, index: i, onIndexChange: change } = live.current;
        const start = h[2] - h[i];
        const projected = start + g.dy + g.vy * 140;
        let best: SheetIndex = 0;
        let bestDist = Infinity;
        ([0, 1, 2] as const).forEach((n) => {
          const dist = Math.abs(h[2] - h[n] - projected);
          if (dist < bestDist) {
            bestDist = dist;
            best = n;
          }
        });
        change(best);
        // Settle even when the index did not change.
        Animated.spring(translateY, { toValue: h[2] - h[best], useNativeDriver: true, bounciness: 0, speed: 16 }).start();
      },
    })
  ).current;

  const cycle = () => onIndexChange(index === 0 ? 1 : index === 1 ? 2 : 1);

  return (
    <Animated.View
      pointerEvents={visible ? 'auto' : 'none'}
      style={[styles.sheet, shadow.panel, { height: full, transform: [{ translateY }] }]}
    >
      <View {...pan.panHandlers} style={styles.header}>
        <Pressable
          onPress={cycle}
          accessibilityRole="button"
          accessibilityLabel={index === 2 ? 'Shrink panel' : 'Expand panel'}
          hitSlop={12}
          style={styles.handleZone}
        >
          <View style={styles.handle} />
        </Pressable>
        {header}
      </View>
      <ScrollView
        style={styles.body}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: full - heights[index] + insets.bottom + 32, paddingHorizontal: 20 }}
      >
        {children}
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.paper,
    borderTopLeftRadius: radius.lg + 4,
    borderTopRightRadius: radius.lg + 4,
    overflow: 'hidden',
  },
  header: { paddingHorizontal: 16, paddingBottom: 10 },
  handleZone: { alignItems: 'center', paddingTop: 8, paddingBottom: 8 },
  handle: { width: 44, height: 5, borderRadius: 3, backgroundColor: colors.lineStrong },
  body: { flex: 1 },
});
