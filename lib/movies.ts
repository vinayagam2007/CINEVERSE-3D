import type { ShowFormat } from "./types";

export interface Movie {
  id: string;
  title: string;
  tagline: string;
  synopsis: string;
  genres: string[];
  languages: string[];
  certificate: string;
  duration: number;
  rating: number;
  director: string;
  cast: string[];
  release: string;
  accent: string;
  accent2: string;
  trailer: string;
  formats: ShowFormat[];
  posterVariant: 0 | 1 | 2 | 3;
  badge?: string;
  featured?: boolean;
  comingSoon?: boolean;
  comingSoonDate?: string;
}

export const MOVIES: Movie[] = [
  {
    id: "ramayana",
    title: "Ramayana",
    tagline: "The epic, reimagined for the big screen.",
    synopsis:
      "A mythological retelling of the Ramayana. This is a DEMO listing — not the actual film; artwork and trailer are placeholders, showtimes are simulated, and no cinema or filmmaker is affiliated. Verify the real film and real screenings on official sites.",
    genres: ["Mythology", "Drama", "Fantasy"],
    languages: ["Tamil", "Telugu", "Hindi", "English"],
    certificate: "U/A",
    duration: 150,
    rating: 0,
    director: "",
    cast: [],
    release: "Demo listing",
    accent: "#ff7a3d",
    accent2: "#ffd24b",
    trailer: "/trailers/flower.mp4",
    formats: ["3D", "IMAX 3D", "2D"],
    posterVariant: 0,
    badge: "Now showing (demo)",
  },
  {
    id: "neon-rift",
    title: "Neon Rift",
    tagline: "The city never sleeps. Neither does the heist.",
    synopsis:
      "In 2087 Chennai, a crew of memory thieves attempt the impossible — cracking a neural vault buried inside the tower that owns the skyline. The vault has other plans, because it remembers every single one of them.",
    genres: ["Sci-Fi", "Heist", "Thriller"],
    languages: ["Tamil", "Telugu", "Hindi", "English"],
    certificate: "U/A",
    duration: 148,
    rating: 8.7,
    director: "A. R. Karthik",
    cast: ["Vikram Rajan", "Ananya Iyer", "Fahadh Noor", "Priya Menon"],
    release: "27 Nov 2026",
    accent: "#ff5b3d",
    accent2: "#ffc24b",
    trailer: "/trailers/sintel.mp4",
    formats: ["3D", "IMAX 3D", "2D"],
    posterVariant: 0,
    badge: "Blockbuster",
    featured: true,
  },
  {
    id: "vettai-the-hunt",
    title: "Vettai: The Hunt",
    tagline: "One forest. Two hunters. No way out.",
    synopsis:
      "A suspended forest ranger and a poacher with nothing left to lose are trapped inside a burning reserve with a man-eater on the prowl. By sunrise, only one story will walk out of the trees.",
    genres: ["Action", "Thriller"],
    languages: ["Tamil", "Telugu", "Kannada"],
    certificate: "A",
    duration: 132,
    rating: 8.4,
    director: "S. Vetrivel",
    cast: ["Karthi Dev", "Trisha Nair", "Arjun Das", "Bala Saravanan"],
    release: "28 Nov 2026",
    accent: "#c6ff3d",
    accent2: "#2f8f5b",
    trailer: "/trailers/bunny.mp4",
    formats: ["3D", "2D"],
    posterVariant: 1,
    badge: "Trending",
  },
  {
    id: "aurora-7",
    title: "Aurora 7",
    tagline: "Six light-years from home. One way back.",
    synopsis:
      "When the research station Aurora 7 loses contact with Earth, its six-member crew discovers that the signal they have been chasing for years is coming from inside the ship. A slow-burn space survival story told in real time.",
    genres: ["Sci-Fi", "Survival", "Drama"],
    languages: ["English", "Hindi"],
    certificate: "U/A",
    duration: 141,
    rating: 8.9,
    director: "Mira Sol",
    cast: ["Elena Voss", "Rahul Khanna", "David Okafor", "Mei Lin"],
    release: "25 Nov 2026",
    accent: "#46c7ff",
    accent2: "#7a5cff",
    trailer: "/trailers/sintel.mp4",
    formats: ["IMAX 3D", "3D", "2D"],
    posterVariant: 2,
    badge: "IMAX",
  },
  {
    id: "monsoon-heist",
    title: "Monsoon Heist",
    tagline: "When the rain comes, the city looks away.",
    synopsis:
      "Four crooked accountants, one flooded bank vault and exactly forty minutes of power cut. A slick, funny heist caper set in a Mumbai that is about to be underwater.",
    genres: ["Heist", "Crime", "Comedy"],
    languages: ["Hindi", "Tamil", "Marathi"],
    certificate: "U/A",
    duration: 127,
    rating: 8.1,
    director: "Nakul Bhatt",
    cast: ["Rohan Mehta", "Kavya Rao", "Sandeep Kulkarni", "Zoya Sheikh"],
    release: "29 Nov 2026",
    accent: "#ff9d2e",
    accent2: "#ff3d6e",
    trailer: "/trailers/bunny.mp4",
    formats: ["2D", "3D"],
    posterVariant: 3,
  },
  {
    id: "kadal-nights",
    title: "Kadal Nights",
    tagline: "The sea keeps every secret you give it.",
    synopsis:
      "A marine biologist returns to her coastal hometown to sell the family lighthouse, and finds the boy she left behind still waiting at the same shore. A tender, rain-soaked romance about the tides we can't outrun.",
    genres: ["Romance", "Drama"],
    languages: ["Tamil", "Malayalam"],
    certificate: "U",
    duration: 118,
    rating: 8.3,
    director: "Kavitha Selvam",
    cast: ["Aditi Raghavan", "Surya Prakash", "Leela Krishnan", "Venu Nair"],
    release: "30 Nov 2026",
    accent: "#ff5f9e",
    accent2: "#6a4dff",
    trailer: "/trailers/flower.mp4",
    formats: ["2D", "3D"],
    posterVariant: 1,
  },
  {
    id: "silent-signal",
    title: "Silent Signal",
    tagline: "Some frequencies should stay lost.",
    synopsis:
      "A midnight radio host starts receiving calls from a listener who died in the building seventy years ago. The signal grows stronger every night, and it is learning her name.",
    genres: ["Horror", "Mystery"],
    languages: ["English", "Tamil"],
    certificate: "A",
    duration: 106,
    rating: 7.9,
    director: "Joel D'Souza",
    cast: ["Nithya Raman", "Arvind Swamy", "Maya Kapoor"],
    release: "27 Nov 2026",
    accent: "#79ffd4",
    accent2: "#0f8f7a",
    trailer: "/trailers/sintel.mp4",
    formats: ["3D", "2D"],
    posterVariant: 2,
    badge: "Late Night",
  },
  {
    id: "the-last-orbit",
    title: "The Last Orbit",
    tagline: "Every ending is a launch window.",
    synopsis:
      "The final crew of a decommissioned space station has one orbit left before re-entry. A father, his estranged daughter and a fading AI share the last sunrise above Earth.",
    genres: ["Sci-Fi", "Drama"],
    languages: ["English", "Hindi", "Tamil"],
    certificate: "U/A",
    duration: 152,
    rating: 8.6,
    director: "Ira Banerjee",
    cast: ["Aamir Qureshi", "Nandita Sen", "Leo Park"],
    release: "26 Nov 2026",
    accent: "#5c7cff",
    accent2: "#b03dff",
    trailer: "/trailers/sintel.mp4",
    formats: ["IMAX 3D", "3D"],
    posterVariant: 0,
    badge: "Critics' Pick",
  },
  {
    id: "thirai",
    title: "Thirai",
    tagline: "Four screens. Four lives. One theatre.",
    synopsis:
      "An anthology set inside a crumbling single-screen cinema on its final night. A ticket collector, a runaway bride, a projectionist and a child watch their own stories flicker on the screen.",
    genres: ["Drama", "Anthology"],
    languages: ["Tamil"],
    certificate: "U/A",
    duration: 124,
    rating: 8.2,
    director: "T. Manikandan",
    cast: ["Vijay Sethupathi", "Revathi", "Soubin Shahir", "Iyal"],
    release: "30 Nov 2026",
    accent: "#f2d16b",
    accent2: "#c25a2e",
    trailer: "/trailers/flower.mp4",
    formats: ["2D", "3D"],
    posterVariant: 3,
  },
];

export const COMING_SOON: Movie[] = [
  {
    id: "dragon-pulse",
    title: "Dragon Pulse",
    tagline: "The bloodline wakes up.",
    synopsis: "A martial-arts fantasy set across three generations of a family that can hear the pulse of a sleeping dragon.",
    genres: ["Action", "Fantasy"],
    languages: ["Tamil", "Hindi"],
    certificate: "U/A",
    duration: 135,
    rating: 0,
    director: "Rathnam Bose",
    cast: ["Anbarasan", "Kriti Desai"],
    release: "Jan 2027",
    accent: "#ff6b3d",
    accent2: "#ffd24b",
    trailer: "/trailers/bunny.mp4",
    formats: ["3D", "IMAX 3D"],
    posterVariant: 1,
    comingSoon: true,
    comingSoonDate: "15 Jan 2027",
  },
  {
    id: "echoes-of-mars",
    title: "Echoes of Mars",
    tagline: "We were not the first visitors.",
    synopsis: "A rescue mission to a silent Mars colony finds a city beneath the dust that has been waiting for humans.",
    genres: ["Sci-Fi", "Mystery"],
    languages: ["English", "Hindi"],
    certificate: "U/A",
    duration: 146,
    rating: 0,
    director: "Mira Sol",
    cast: ["Elena Voss", "Rahul Khanna"],
    release: "Feb 2027",
    accent: "#ff5d7a",
    accent2: "#ff9d2e",
    trailer: "/trailers/sintel.mp4",
    formats: ["IMAX 3D", "3D"],
    posterVariant: 2,
    comingSoon: true,
    comingSoonDate: "12 Feb 2027",
  },
  {
    id: "velli-nila",
    title: "Velli Nila",
    tagline: "A love story written in moonlight.",
    synopsis: "Two strangers meet every full moon on the same train platform, and fall in love one night at a time.",
    genres: ["Romance"],
    languages: ["Tamil"],
    certificate: "U",
    duration: 112,
    rating: 0,
    director: "Kavitha Selvam",
    cast: ["Aditi Raghavan", "Surya Prakash"],
    release: "Mar 2027",
    accent: "#b8c7ff",
    accent2: "#ff5f9e",
    trailer: "/trailers/flower.mp4",
    formats: ["2D", "3D"],
    posterVariant: 0,
    comingSoon: true,
    comingSoonDate: "05 Mar 2027",
  },
];

export const ALL_MOVIES = [...MOVIES, ...COMING_SOON];

export function getMovie(id: string): Movie | undefined {
  return ALL_MOVIES.find((m) => m.id === id);
}
