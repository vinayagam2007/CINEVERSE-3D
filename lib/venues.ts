export interface Venue {
  id: string;
  name: string;
  short: string;
  area: string;
  screens: string;
}

/**
 * Chennai cinemas. **Real, publicly known names are used for recognition only —
 * this is a demo booking app, not a partner integration.** Showtimes, screen
 * names and seat inventory are simulated, independent per venue (show IDs
 * include the venue id), and not affiliated with PVR, Mayajal, Sathyam/SPI,
 * INOX, Cinepolis or any other cinema. This is a curated sample, not an
 * exhaustive list of every Chennai theatre; verify real listings on the
 * cinema's own site before travelling.
 */
export const VENUES: Venue[] = [
  {
    id: "anna-nagar",
    name: "PVR LULU Mall Chennai",
    short: "PVR LULU",
    area: "LULU Mall, Chennai",
    screens: "Multiple screens · RealD 3D / IMAX Laser (demo)",
  },
  {
    id: "pvr-koyambedu",
    name: "PVR Koyambedu",
    short: "PVR Koyambedu",
    area: "Koyambedu, Chennai",
    screens: "Multiple screens · RealD 3D (demo)",
  },
  {
    id: "velachery",
    name: "PVR Phoenix Marketcity, Velachery",
    short: "PVR Velachery",
    area: "Phoenix Marketcity, Velachery",
    screens: "Multiple screens · IMAX Laser (demo)",
  },
  {
    id: "sathyam-spi",
    name: "Sathyam Cinemas / SPI Cinemas",
    short: "Sathyam / SPI",
    area: "Royapettah, Chennai",
    screens: "Multiple screens · Dolby Atmos (demo)",
  },
  {
    id: "inox",
    name: "INOX Chennai",
    short: "INOX",
    area: "Chennai",
    screens: "Multiple screens · RealD 3D (demo)",
  },
  {
    id: "cinepolis",
    name: "Cinepolis Chennai",
    short: "Cinepolis",
    area: "Chennai",
    screens: "Multiple screens · RealD 3D (demo)",
  },
  {
    id: "mayajal",
    name: "Mayajal Theatre",
    short: "Mayajal",
    area: "East Coast Road, Chennai",
    screens: "Single-screen arthouse (demo)",
  },
  {
    id: "omr",
    name: "Cinepolis OMR, Thoraipakkam",
    short: "OMR",
    area: "Thoraipakkam, Old Mahabalipuram Road",
    screens: "Multiple screens · RealD 3D (demo)",
  },
];

export const DEFAULT_VENUE_ID = VENUES[0].id;

export function getVenue(id: string | undefined | null): Venue {
  return VENUES.find((venue) => venue.id === id) ?? VENUES[0];
}
