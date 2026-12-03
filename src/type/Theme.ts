import { Platform } from 'react-native';

// Shared look for the whole internal app:
// white backgrounds, near-black text, blue and orange only as small accents.
export const COLORS = {
  // Brand
  blue: '#1a5fb4', // main accent: icons, links, primary buttons, header line
  blueTint: '#EAF2FC', // light tile behind blue icons, selected rows
  blueLight: '#63A1D8', // logo blue: decorative use only (white text is hard to read on it)
  orange: '#F48221', // logo orange: highlights, badges, one key action per screen
  orangeTint: '#FFF1E3', // light tile behind orange icons
  orangeDark: '#B85400', // orange text on white

  // Neutrals
  bg: '#ffffff',
  surface: '#ffffff',
  surfaceAlt: '#f1f3f7', // small gray buttons and chips
  border: '#e6e9ef',
  text: '#111111',
  muted: '#6b778a',

  // Status (meaning only, never decoration)
  success: '#2e7d32',
  successTint: '#e8f5e9',
  warning: '#f9a825',
  warningTint: '#fff8e1',
  error: '#c62828',
  errorTint: '#fdecea',
};

export const LAYOUT = {
  MAX_CONTENT_WIDTH: 600, // keeps layout tidy on tablets
  H_PADDING: 5,
  GAP: 10,
  RADIUS: 12,
};

// Very light shadow for cards on white
export const cardShadow = Platform.select({
  ios: {
    shadowColor: '#0b1b33',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 },
  },
  android: { elevation: 1 },
  default: {},
});
