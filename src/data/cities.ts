import type { City } from '@/lib/types';

/**
 * Seed data: 8 curated cities from the Phase 1 prototype.
 * Restaurant and landmark names come from general knowledge and are unverified.
 * Phase 3 replaces this with real API data.
 */
export const CITIES: City[] = [
  {
    name: 'Paris',
    country: 'France',
    lat: 48.86,
    lng: 2.35,
    landmarks: [
      { name: 'Eiffel Tower', description: 'The iron icon of the skyline' },
      { name: 'Louvre Museum', description: 'Home of the Mona Lisa' },
      { name: 'Notre-Dame', description: 'Gothic cathedral on the Île de la Cité' },
    ],
    restaurants: [
      { name: 'Café de Flore', description: 'Classic Saint-Germain café' },
      { name: 'Bouillon Chartier', description: 'Historic, affordable French dining' },
    ],
    activities: ['Stroll along the Seine', 'Sunset at Montmartre'],
  },
  {
    name: 'Tokyo',
    country: 'Japan',
    lat: 35.68,
    lng: 139.69,
    landmarks: [
      { name: 'Senso-ji', description: "Tokyo's oldest temple, in Asakusa" },
      { name: 'Shibuya Crossing', description: 'The famous busy scramble crossing' },
      { name: 'Tokyo Skytree', description: 'Tall tower with city views' },
    ],
    restaurants: [
      { name: 'Ichiran Ramen', description: 'Solo-booth tonkotsu ramen' },
      { name: 'Tsukiji Outer Market', description: 'Street food and fresh seafood' },
    ],
    activities: ['Meiji Shrine walk', 'Akihabara arcades'],
  },
  {
    name: 'New York',
    country: 'USA',
    lat: 40.71,
    lng: -74.01,
    landmarks: [
      { name: 'Statue of Liberty', description: 'Ferry from Battery Park' },
      { name: 'Central Park', description: 'Huge green park in Manhattan' },
      { name: 'Brooklyn Bridge', description: 'Walk across for skyline views' },
    ],
    restaurants: [
      { name: "Katz's Delicatessen", description: 'Famous pastrami sandwiches' },
      { name: "Joe's Pizza", description: 'Classic New York slice' },
    ],
    activities: ['Broadway show', 'High Line walk'],
  },
  {
    name: 'Rome',
    country: 'Italy',
    lat: 41.9,
    lng: 12.5,
    landmarks: [
      { name: 'Colosseum', description: 'Ancient Roman amphitheatre' },
      { name: 'Trevi Fountain', description: 'Toss a coin and make a wish' },
      { name: 'Pantheon', description: 'Ancient temple with a giant dome' },
    ],
    restaurants: [
      { name: 'Roscioli', description: 'Well-known deli and Roman restaurant' },
      { name: 'Da Enzo al 29', description: 'Cosy Trastevere trattoria' },
    ],
    activities: ['Vatican Museums', 'Evening walk in Trastevere'],
  },
  {
    name: 'Manila',
    country: 'Philippines',
    lat: 14.6,
    lng: 120.98,
    landmarks: [
      { name: 'Intramuros', description: 'Spanish-era walled city' },
      { name: 'Rizal Park', description: 'Historic park and national monument' },
      { name: 'Manila Cathedral', description: 'Landmark church in Intramuros' },
    ],
    restaurants: [
      { name: 'Aristocrat Restaurant', description: 'Known for chicken barbecue' },
      { name: "Barbara's Heritage Restaurant", description: 'Filipino food with a show, in Intramuros' },
    ],
    activities: ['Fort Santiago', 'Manila Bay sunset'],
  },
  {
    name: 'Cairo',
    country: 'Egypt',
    lat: 30.04,
    lng: 31.24,
    landmarks: [
      { name: 'Pyramids of Giza', description: 'The last standing Wonder of the Ancient World' },
      { name: 'Egyptian Museum', description: 'Huge collection of antiquities' },
      { name: 'Khan el-Khalili', description: 'Old bazaar full of crafts' },
    ],
    restaurants: [
      { name: 'Koshary Abou Tarek', description: 'Famous koshari spot' },
      { name: 'Felfela', description: 'Long-running Egyptian restaurant' },
    ],
    activities: ['Nile felucca ride', 'Islamic Cairo walk'],
  },
  {
    name: 'Sydney',
    country: 'Australia',
    lat: -33.87,
    lng: 151.21,
    landmarks: [
      { name: 'Sydney Opera House', description: 'Sail-roofed harbour icon' },
      { name: 'Sydney Harbour Bridge', description: 'Climb it or walk across' },
      { name: 'Bondi Beach', description: 'Famous surf beach' },
    ],
    restaurants: [
      { name: "Harry's Café de Wheels", description: 'Legendary meat pies since 1938' },
      { name: 'Quay', description: 'Fine dining with harbour views' },
    ],
    activities: ['Bondi to Coogee coastal walk', 'Ferry to Manly'],
  },
  {
    name: 'Rio de Janeiro',
    country: 'Brazil',
    lat: -22.91,
    lng: -43.17,
    landmarks: [
      { name: 'Christ the Redeemer', description: 'Statue atop Corcovado' },
      { name: 'Sugarloaf Mountain', description: 'Cable car with bay views' },
      { name: 'Copacabana', description: 'Iconic beachfront' },
    ],
    restaurants: [
      { name: 'Confeitaria Colombo', description: 'Grand historic café' },
      { name: 'Bar do Mineiro', description: 'Local favourite in Santa Teresa' },
    ],
    activities: ['Lapa arches', 'Tijuca Forest hike'],
  },
];

