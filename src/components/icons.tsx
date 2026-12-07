import type { ReactNode } from 'react';

function Icon({ children, size = 20 }: { children: ReactNode; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const SearchIcon = () => (
  <Icon>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </Icon>
);

export const CloseIcon = () => (
  <Icon size={18}>
    <path d="M18 6 6 18M6 6l12 12" />
  </Icon>
);

export const PlusIcon = () => (
  <Icon>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);

export const MinusIcon = () => (
  <Icon>
    <path d="M5 12h14" />
  </Icon>
);

export const ResetIcon = () => (
  <Icon>
    <path d="M3 12a9 9 0 1 0 3-6.7" />
    <path d="M3 4v5h5" />
  </Icon>
);

export const LocateIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    <circle cx="12" cy="12" r="7" />
  </Icon>
);

export const CompassIcon = () => (
  <Icon>
    <polygon points="12 3 15.5 12 12 21 8.5 12 12 3" />
  </Icon>
);

export const MapLayerIcon = () => (
  <Icon size={17}>
    <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21 3 6" />
    <path d="M9 3v15M15 6v15" />
  </Icon>
);

export const SatelliteIcon = () => (
  <Icon size={17}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3.6 9h16.8M3.6 15h16.8" />
    <path d="M12 3a14.5 14.5 0 0 0 0 18 14.5 14.5 0 0 0 0-18" />
  </Icon>
);

export const PanelToggleIcon = () => (
  <Icon size={18}>
    <rect x="3" y="4" width="18" height="16" rx="3" />
    <path d="M9 4v16" />
  </Icon>
);

export const PinIcon = () => (
  <Icon size={16}>
    <path d="M12 21s-6-5.4-6-10a6 6 0 1 1 12 0c0 4.6-6 10-6 10z" />
    <circle cx="12" cy="11" r="2" />
  </Icon>
);

export const CameraIcon = () => (
  <Icon>
    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </Icon>
);

export const DropIcon = () => (
  <Icon>
    <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" />
  </Icon>
);

export const WindIcon = () => (
  <Icon>
    <path d="M3 9h11a3 3 0 1 0-3-3" />
    <path d="M3 15h15a3 3 0 1 1-3 3" />
    <path d="M3 12h8" />
  </Icon>
);

export const LandmarkIcon = () => (
  <Icon size={24}>
    <path d="M3 21h18" />
    <path d="M5 21V10M19 21V10M9 21V10M15 21V10" />
    <path d="M12 3 3 8h18z" />
  </Icon>
);

export const FoodIcon = () => (
  <Icon size={24}>
    <path d="M7 3v8a2 2 0 0 0 2 2v8" />
    <path d="M11 3v6a2 2 0 0 1-2 2" />
    <path d="M3 3v6a2 2 0 0 0 2 2" />
    <path d="M17 21V3c-2.5 1.5-3 5-3 8h3" />
  </Icon>
);

export const TreeIcon = () => (
  <Icon size={24}>
    <path d="M12 22v-6" />
    <path d="M12 16a5 5 0 0 0 4-8 4 4 0 0 0-8 0 5 5 0 0 0 4 8z" />
  </Icon>
);

export const PlayIcon = () => (
  <Icon size={20}>
    <path d="M7 4.5v15l12-7.5z" />
  </Icon>
);

export const PauseIcon = () => (
  <Icon size={20}>
    <path d="M8 5v14M16 5v14" />
  </Icon>
);

export const ChevronLeftIcon = () => (
  <Icon size={20}>
    <path d="m15 6-6 6 6 6" />
  </Icon>
);

export const ChevronRightIcon = () => (
  <Icon size={20}>
    <path d="m9 6 6 6-6 6" />
  </Icon>
);
