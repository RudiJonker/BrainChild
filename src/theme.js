// Brain Child theme: all colours, fonts and sizes live here.
// Change a value here and it changes everywhere in the app.

export const colors = {
  background: '#14172B', // screen background
  card: '#1E2240', // cards and buttons
  border: '#2C3158', // borders and secondary buttons
  text: '#F3F1EA', // main text
  muted: '#A3A6C2', // muted / secondary text
  accent: '#FFC845', // main buttons, highlights
  onAccent: '#14172B', // text on top of the accent colour
  chip: '#7FD1C7', // category chip text
  timesUp: '#F49A7A', // "Time's up" text
};

// Player colours, used in this order (and repeated if there are more players).
export const playerColors = ['#FFC845', '#7FD1C7', '#F49A7A', '#A9B8FF', '#E3A6E8'];

export function playerColor(index) {
  return playerColors[index % playerColors.length];
}

// Font names. These must match the fonts loaded in app/_layout.js.
export const fonts = {
  heading: 'SpaceGrotesk_700Bold', // titles, big numbers, big buttons
  headingMedium: 'SpaceGrotesk_500Medium',
  body: 'Inter_400Regular', // normal text
  bodyMedium: 'Inter_500Medium',
  bodyBold: 'Inter_600SemiBold',
};

// Corner rounding
export const radius = {
  sm: 12,
  md: 16,
  lg: 20,
  pill: 999,
};

// Spacing steps, so gaps look consistent
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

// Smallest comfortable size for anything you tap
export const touchTarget = 44;
