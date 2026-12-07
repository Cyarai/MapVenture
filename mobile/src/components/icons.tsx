import Svg, { Circle, Path } from 'react-native-svg';
import { colors } from '../theme';

interface IconProps {
  size?: number;
  color?: string;
}

function make(paths: string[], circles: [number, number, number][] = []) {
  return function Icon({ size = 20, color = colors.ink }: IconProps) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        {paths.map((d) => (
          <Path key={d} d={d} />
        ))}
        {circles.map(([cx, cy, r]) => (
          <Circle key={`${cx}-${cy}-${r}`} cx={cx} cy={cy} r={r} />
        ))}
      </Svg>
    );
  };
}

export const SearchIcon = make(['m20 20-3.5-3.5'], [[11, 11, 7]]);
export const CloseIcon = make(['M6 6l12 12M18 6 6 18']);
export const CameraIcon = make(['M4 8h3l2-3h6l2 3h3v11H4z'], [[12, 13, 3.5]]);
export const PlayIcon = make(['M7 4.5v15l12-7.5z']);
export const PauseIcon = make(['M8 5v14M16 5v14']);
export const ChevronLeftIcon = make(['m15 6-6 6 6 6']);
export const ChevronRightIcon = make(['m9 6 6 6-6 6']);
export const PlusIcon = make(['M12 5v14M5 12h14']);
export const MinusIcon = make(['M5 12h14']);
export const LocateIcon = make(['M12 2v3M12 19v3M2 12h3M19 12h3'], [[12, 12, 3], [12, 12, 7]]);
export const LayersIcon = make(['M12 3 3 8l9 5 9-5z', 'm3 13 9 5 9-5']);
export const ResetIcon = make(['M3 12a9 9 0 1 0 3-6.7', 'M3 4v5h5']);
export const DropIcon = make(['M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z']);
export const WindIcon = make(['M3 9h11a3 3 0 1 0-3-3', 'M3 15h15a3 3 0 1 1-3 3', 'M3 12h8']);
export const LandmarkIcon = make(['M3 21h18', 'M5 21V10M19 21V10M9 21V10M15 21V10', 'M12 3 3 8h18z']);
export const FoodIcon = make(['M7 3v8a2 2 0 0 0 2 2v8', 'M11 3v6a2 2 0 0 1-2 2', 'M3 3v6a2 2 0 0 0 2 2', 'M17 21V3c-2.5 1.5-3 5-3 8h3']);
export const TreeIcon = make(['M12 22v-6', 'M12 16a5 5 0 0 0 4-8 4 4 0 0 0-8 0 5 5 0 0 0 4 8z']);
export const ImageIcon = make(['m21 15-5-5L5 21'], [[8.5, 8.5, 1.5]]);

export function PinGlyph({ size = 44 }: { size?: number }) {
  return (
    <Svg width={size * 0.82} height={size} viewBox="0 0 36 44">
      <Path
        d="M18 43C9 31 2 25 2 16a16 16 0 0 1 32 0c0 9-7 15-16 27z"
        fill={colors.pin}
        stroke={colors.ink}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <Circle cx={18} cy={16} r={6} fill={colors.ink} />
    </Svg>
  );
}
