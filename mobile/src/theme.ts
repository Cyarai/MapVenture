import { Platform, StyleSheet } from 'react-native';

export const colors = {
  bg: '#ECE8DC',
  paper: '#FBFAF7',
  mist: '#F0ECE1',
  mist2: '#DDD6C5',
  ink: '#1F2A2E',
  mut: '#566266',
  line: '#E6E1D4',
  lineStrong: '#B9B2A0',
  lagoon: '#14656B',
  lagoonDark: '#0E4A4F',
  onLagoon: '#FFFFFF',
  pin: '#E0A21B',
  live: '#1B8F5A',
  danger: '#A33A2A',
  eat: '#C85A32',
  things: '#1B8F5A',
  scrim: 'rgba(31,42,46,0.45)',
};

export const radius = { lg: 16, md: 12, sm: 8, pill: 999 };

export const fonts = {
  head: Platform.select({ ios: 'AvenirNext-Bold', default: 'sans-serif-medium' }) as string,
  body: Platform.select({ ios: 'System', default: 'sans-serif' }) as string,
};

export const shadow = StyleSheet.create({
  panel: {
    shadowColor: '#1F2A2E',
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  tool: {
    shadowColor: '#1F2A2E',
    shadowOpacity: 0.16,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
});

export const text = StyleSheet.create({
  kicker: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', color: colors.lagoon },
  title: { fontFamily: fonts.head, fontSize: 34, lineHeight: 38, fontWeight: '700', color: colors.ink },
  h2: { fontFamily: fonts.head, fontSize: 22, lineHeight: 26, fontWeight: '700', color: colors.ink },
  body: { fontSize: 15, color: colors.ink },
  small: { fontSize: 13, color: colors.mut },
});

export const COLOR_BY_CATEGORY = { landmarks: colors.lagoon, eat: colors.eat, things: colors.things } as const;
