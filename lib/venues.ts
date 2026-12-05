export interface Venue {
  id: string;
  name: string;
  short: string;
  area: string;
  screens: string;
}

/**
 * One brand, three houses. Every venue runs the same programming with its own
 * seat inventory (show IDs include the venue), so a seat sold in Anna Nagar
 * never blocks the same seat in Velachery.
 */
export const VENUES: Venue[] = [
  {
    id: "anna-nagar",
    name: "CINEVERSE Anna Nagar",
    short: "Anna Nagar",
    area: "2nd Avenue, Anna Nagar",
    screens: "Audi 01–03 · Dolby Atmos",
  },
  {
    id: "velachery",
    name: "CINEVERSE Velachery",
    short: "Velachery",
    area: "Phoenix Marketcity, Velachery",
    screens: "Audi 01–04 · IMAX Laser",
  },
  {
    id: "omr",
    name: "CINEVERSE OMR",
    short: "OMR",
    area: "Thoraipakkam, Old Mahabalipuram Road",
    screens: "Audi 01–05 · RealD 3D",
  },
];

export const DEFAULT_VENUE_ID = VENUES[0].id;

export function getVenue(id: string | undefined | null): Venue {
  return VENUES.find((venue) => venue.id === id) ?? VENUES[0];
}
