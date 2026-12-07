import { Pressable, StyleSheet, View, ActivityIndicator } from 'react-native';
import { colors, radius, shadow } from '../theme';
import { LayersIcon, LocateIcon, MinusIcon, PlusIcon, ResetIcon } from './icons';

interface Props {
  satellite: boolean;
  locating: boolean;
  onToggleStyle: () => void;
  onLocate: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
}

function Button({ label, onPress, children, active }: { label: string; onPress: () => void; children: React.ReactNode; active?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={active === undefined ? undefined : { selected: active }}
      style={({ pressed }) => [styles.btn, active && styles.btnActive, pressed && styles.btnPressed]}
    >
      {children}
    </Pressable>
  );
}

export default function MapControls({ satellite, locating, onToggleStyle, onLocate, onZoomIn, onZoomOut, onReset }: Props) {
  return (
    <View style={styles.col}>
      <Button label={satellite ? 'Switch to street map' : 'Switch to satellite'} onPress={onToggleStyle} active={satellite}>
        <LayersIcon color={satellite ? colors.onLagoon : colors.ink} />
      </Button>
      <Button label="Show my location" onPress={onLocate}>
        {locating ? <ActivityIndicator color={colors.lagoon} /> : <LocateIcon color={colors.lagoon} />}
      </Button>
      <View style={styles.group}>
        <Pressable onPress={onZoomIn} accessibilityRole="button" accessibilityLabel="Zoom in" style={({ pressed }) => [styles.groupBtn, pressed && styles.btnPressed]}>
          <PlusIcon />
        </Pressable>
        <View style={styles.divider} />
        <Pressable onPress={onZoomOut} accessibilityRole="button" accessibilityLabel="Zoom out" style={({ pressed }) => [styles.groupBtn, pressed && styles.btnPressed]}>
          <MinusIcon />
        </Pressable>
      </View>
      <Button label="Reset to world view" onPress={onReset}>
        <ResetIcon />
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  col: { gap: 10, alignItems: 'center' },
  btn: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.tool,
  },
  btnActive: { backgroundColor: colors.lagoon, borderColor: colors.lagoon },
  btnPressed: { opacity: 0.7 },
  group: { backgroundColor: colors.paper, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, ...shadow.tool },
  groupBtn: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  divider: { height: 1, backgroundColor: colors.line },
});
