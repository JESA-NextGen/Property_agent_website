// Demo content: premium properties across Kanyakumari district.
import { pathToFileURL } from 'node:url';
import { SCHEMA, exec, batch, insertStmt, val, setSettingStmt } from './db.js';

export const TOWNS = {
  Kanyakumari: [8.0883, 77.5385], Nagercoil: [8.1833, 77.4119], Muttom: [8.1214, 77.3197], Vattakottai: [8.1279, 77.5654],
  Kovalam: [8.095, 77.516], Manakudy: [8.087, 77.486], Thuckalay: [8.2475, 77.3087], Marthandam: [8.3075, 77.2213],
  Colachel: [8.1767, 77.2587], Kulasekaram: [8.3739, 77.3012], Kuzhithurai: [8.3167, 77.1922], Suchindram: [8.155, 77.4669],
  Pechiparai: [8.4473, 77.3138], Sanguthurai: [8.15, 77.385], Chothavilai: [8.105, 77.476],
  Eraniel: [8.2116, 77.3176], Aralvaimozhi: [8.2547, 77.5233], Thingalnagar: [8.2186, 77.3291], Rajakkamangalam: [8.1236, 77.3793],
};

const HL = {
  Villa: ['Private swimming pool', 'Landscaped garden', 'Solar power & backup', 'Home automation', 'Covered parking for 3', 'Staff quarters', 'Rainwater harvesting', 'CCTV & gated entry'],
  'Beach House': ['Direct beach access', 'Sea-facing master suite', 'Infinity pool', 'Outdoor shower & deck', 'Coconut grove', 'Salt-resistant finishes', 'Backup power', 'Caretaker cottage'],
  'Heritage Home': ['Restored nadumuttam courtyard', 'Teak & rosewood joinery', 'Laterite walls', 'Traditional pooja room', 'Modern kitchen & baths', 'Mango & jackfruit trees', 'Well with motor', 'Ample parking'],
  Apartment: ['Rooftop pool & lounge', 'Clubhouse & gym', 'Private lift lobby', 'Power backup', '24×7 security', 'Covered parking', 'Visitor lounge', 'Rainwater harvesting'],
  'Independent House': ['Modular kitchen', 'Car porch', 'Terrace garden', 'Borewell & corporation water', 'Solar water heater', 'Puja room', 'CCTV', 'Wide road frontage'],
  Plot: ['Clear title & patta', 'DTCP approved layout', 'Road frontage', 'EB line at site', 'Compound wall', 'Ready for registration'],
  'Farm Land': ['Yielding rubber & coconut', 'Perennial stream', 'Farm house', 'Labour sheds', 'Motorable road access', 'Clear title & patta'],
  'Office Space': ['Central air-conditioning', 'Lift & power backup', 'Dedicated parking', 'Fire safety systems', 'Conference room', 'Signage rights'],
  'Shop / Showroom': ['High street frontage', 'Central air-conditioning', 'Lift & power backup', 'Dedicated parking', 'Fire safety systems', 'Signage rights'],
  'Hotel / Resort': ['Licensed guest rooms', 'Restaurant & kitchen', 'Sea-view terrace', 'Pool', 'Staff quarters', 'Parking for 20'],
};

// [title, tagline, type, category, town, locality, price, beds, baths, built, land, unit, furnishing, facing, year, parking, distance, images, status, featured]
const L = [
  ['Sunrise Point Villa', 'Watch the sun rise over three seas from your terrace', 'Sale', 'Villa', 'Kanyakumari', 'Sunrise Point Road', 48500000, 4, 5, 3800, 12, 'cents', 'Fully Furnished', 'East', 2023, 3, '600 m to Kanyakumari beach', ['villa-1', 'interior-1', 'interior-3', 'coast-aerial'], 'Available', 1],
  ['The Lighthouse Residence', 'A cliff-top beach house beside the Muttom lighthouse', 'Sale', 'Beach House', 'Muttom', 'Lighthouse Hill', 56000000, 4, 5, 4200, 22, 'cents', 'Fully Furnished', 'South', 2022, 3, '2 min walk to Muttom beach', ['villa-3', 'interior-5', 'interior-6', 'beach-palms'], 'Available', 1],
  ['Kovalam Cliff Villa', 'Five suites, an infinity pool and the Arabian Sea below', 'Sale', 'Villa', 'Kovalam', 'Kovalam Beach Road', 67500000, 5, 6, 5200, 30, 'cents', 'Fully Furnished', 'West', 2024, 4, '5 min to Kanyakumari town', ['villa-2', 'interior-4', 'interior-1', 'coast-aerial'], 'Available', 1],
  ['Vattakottai Bay House', 'Quiet bay-front living near the 18th-century fort', 'Sale', 'Beach House', 'Vattakottai', 'Fort Road', 32000000, 3, 4, 2900, 15, 'cents', 'Semi-Furnished', 'East', 2021, 2, '400 m to Vattakottai beach', ['villa-4', 'interior-2', 'interior-3', 'beach-palms'], 'Available', 1],
  ['Courtyard Nalukettu', 'A restored heritage home near Padmanabhapuram Palace', 'Sale', 'Heritage Home', 'Thuckalay', 'Padmanabhapuram', 39500000, 5, 5, 4600, 45, 'cents', 'Semi-Furnished', 'East', 1962, 3, '1.5 km to Padmanabhapuram Palace', ['villa-10', 'interior-4', 'interior-7', 'interior-2'], 'Available', 1],
  ['Palm Grove Estate', 'A planter’s villa on 3.2 acres of rubber and coconut', 'Sale', 'Farm Land', 'Kulasekaram', 'Thiruvattar Road', 27500000, 4, 4, 3200, 3.2, 'acres', 'Semi-Furnished', 'North', 2015, 4, '12 km to Thirparappu falls', ['villa-9', 'land-1', 'interior-2', 'interior-3'], 'Available', 0],
  ['Signature Penthouse, Vadasery', 'Nagercoil’s most coveted skyline address', 'Sale', 'Apartment', 'Nagercoil', 'Vadasery', 21000000, 4, 4, 3100, null, null, 'Fully Furnished', 'North-East', 2024, 2, '1 km to Vadasery bus stand', ['apartment-1', 'interior-1', 'interior-6', 'interior-5'], 'Available', 1],
  ['Parvathipuram Garden Villa', 'Contemporary family villa with a 5,000 sq.ft garden', 'Sale', 'Villa', 'Nagercoil', 'Parvathipuram', 26500000, 4, 4, 3400, 10, 'cents', 'Semi-Furnished', 'East', 2022, 2, '800 m to NH-944', ['villa-5', 'interior-4', 'interior-3', 'interior-7'], 'Available', 0],
  ['Asaripallam Contemporary Home', 'Clean lines, natural light, minutes from the medical college', 'Sale', 'Independent House', 'Nagercoil', 'Asaripallam', 14500000, 3, 3, 2450, 6, 'cents', 'Semi-Furnished', 'North', 2023, 2, '1.2 km to Govt. Medical College', ['modern-house', 'interior-2', 'interior-6'], 'Available', 0],
  ['Kottar Townhouse', 'A refined townhouse in the heart of old Nagercoil', 'Sale', 'Independent House', 'Nagercoil', 'Kottar', 11800000, 3, 3, 2100, 5, 'cents', 'Unfurnished', 'West', 2019, 1, 'Walk to Kottar market', ['villa-7', 'interior-7', 'interior-3'], 'Sold', 0],
  ['Manakudy Backwater Retreat', 'Where the river meets the sea, framed by mangroves', 'Sale', 'Villa', 'Manakudy', 'Estuary Road', 24000000, 3, 3, 2600, 20, 'cents', 'Fully Furnished', 'South', 2021, 2, 'Backwater frontage', ['villa-6', 'interior-5', 'interior-1', 'beach-palms'], 'Available', 0],
  ['Marthandam Grand Residence', 'A stately four-bedroom home on the western highway', 'Sale', 'Independent House', 'Marthandam', 'Kuzhithurai Road', 22000000, 4, 4, 3600, 12, 'cents', 'Semi-Furnished', 'East', 2020, 2, '1 km to Marthandam junction', ['villa-8', 'interior-4', 'interior-2'], 'Available', 0],
  ['Colachel Harbour View Villa', 'Sea breeze and harbour views from every bedroom', 'Sale', 'Villa', 'Colachel', 'Harbour Road', 23500000, 4, 4, 3000, 14, 'cents', 'Semi-Furnished', 'West', 2022, 2, '700 m to Colachel beach', ['villa-4', 'interior-3', 'interior-6', 'coast-aerial'], 'Under Offer', 0],
  ['Kuzhithurai Riverside Home', 'Calm riverside living on the Thamirabarani', 'Sale', 'Independent House', 'Kuzhithurai', 'Riverside Lane', 12500000, 3, 3, 2300, 8, 'cents', 'Unfurnished', 'North', 2018, 2, 'River frontage', ['villa-5', 'interior-7', 'interior-2'], 'Available', 0],
  ['Chothavilai Beachfront Plot', 'A rare 25-cent beachfront parcel with clear title', 'Sale', 'Plot', 'Chothavilai', 'Beach Road', 19000000, null, null, null, 25, 'cents', null, 'South', null, null, 'Direct beach frontage', ['beach-palms', 'coast-aerial', 'land-1'], 'Available', 1],
  ['Sanguthurai Sea-View Plot', 'Build your sea-view home on a quiet coastal lane', 'Sale', 'Plot', 'Sanguthurai', 'Coastal Lane', 9800000, null, null, null, 18, 'cents', null, 'East', null, null, '300 m to Sanguthurai beach', ['coast-aerial', 'land-1'], 'Available', 0],
  ['Suchindram Temple-Town Plot', 'Residential plot in a serene, well-connected layout', 'Sale', 'Plot', 'Suchindram', 'Temple Car Street extension', 5400000, null, null, null, 12, 'cents', null, 'East', null, null, '1 km to Thanumalayan Temple', ['land-1'], 'Under Offer', 0],
  ['Pechiparai Hillside Estate', 'Six acres of misty hillside near the reservoir', 'Sale', 'Farm Land', 'Pechiparai', 'Dam Road', 16500000, 2, 2, 1200, 6, 'acres', 'Unfurnished', 'West', 2010, 3, '2 km to Pechiparai reservoir', ['land-1', 'villa-9'], 'Available', 0],
  ['Sunset Deck Villa', 'Fully serviced sea-view villa, available for long stays', 'Rent', 'Villa', 'Kanyakumari', 'Sunset Point', 120000, 3, 4, 2800, 10, 'cents', 'Fully Furnished', 'West', 2022, 2, '500 m to Sunset Point', ['villa-6', 'interior-1', 'interior-5'], 'Available', 1],
  ['Vadasery Luxury Apartment', 'A turnkey three-bedroom with skyline views', 'Rent', 'Apartment', 'Nagercoil', 'Vadasery', 48000, 3, 3, 2050, null, null, 'Fully Furnished', 'North-East', 2024, 1, '1 km to Vadasery bus stand', ['apartment-1', 'interior-6', 'interior-3'], 'Available', 0],
  ['Ramanputhur Family Villa', 'Spacious four-bedroom villa in a gated enclave', 'Rent', 'Villa', 'Nagercoil', 'Ramanputhur', 65000, 4, 4, 3200, 8, 'cents', 'Semi-Furnished', 'East', 2021, 2, '2 km to Nagercoil Jn. railway station', ['villa-5', 'interior-4', 'interior-7'], 'Available', 0],
  ['Lighthouse Lane Cottage', 'A charming two-bedroom cottage steps from the sea', 'Rent', 'Beach House', 'Muttom', 'Lighthouse Lane', 42000, 2, 2, 1400, 6, 'cents', 'Fully Furnished', 'South', 2020, 1, '150 m to Muttom beach', ['villa-3', 'interior-2', 'beach-palms'], 'Available', 0],
  ['Perumalpuram Executive Home', 'Elegant independent home for executives & doctors', 'Rent', 'Independent House', 'Nagercoil', 'Perumalpuram', 38000, 3, 3, 2200, 5, 'cents', 'Semi-Furnished', 'North', 2020, 1, '1.5 km to Court Road', ['modern-house', 'interior-7', 'interior-3'], 'Available', 0],
  ['Chettikulam Penthouse', 'Top-floor living with a private terrace garden', 'Rent', 'Apartment', 'Nagercoil', 'Chettikulam', 55000, 3, 3, 2400, null, null, 'Fully Furnished', 'East', 2023, 2, 'Walk to Chettikulam junction', ['apartment-1', 'interior-5', 'interior-1'], 'Rented', 0],
  ['Thuckalay Heritage Stay', 'Live in a restored courtyard home, fully staffed', 'Rent', 'Heritage Home', 'Thuckalay', 'Palace Road', 70000, 4, 4, 3600, 30, 'cents', 'Fully Furnished', 'East', 1970, 2, '1 km to Padmanabhapuram Palace', ['villa-10', 'interior-4', 'interior-2'], 'Available', 0],
  ['Court Road Corporate Floor', 'Grade-A office floor on Nagercoil’s business boulevard', 'Lease', 'Office Space', 'Nagercoil', 'Court Road', 390000, null, 4, 6500, null, null, 'Warm Shell', 'North', 2022, 12, 'On Court Road', ['office-1', 'apartment-1'], 'Available', 1],
  ['KP Road Flagship Showroom', 'Double-height retail frontage on KP Road', 'Lease', 'Shop / Showroom', 'Nagercoil', 'KP Road', 260000, null, 2, 3200, null, null, 'Bare Shell', 'East', 2021, 6, 'High-street frontage', ['office-1', 'modern-house'], 'Available', 0],
  ['Cape Boutique Hotel', 'An 18-key boutique hotel minutes from the Vivekananda Rock ferry', 'Lease', 'Hotel / Resort', 'Kanyakumari', 'Beach Road', 650000, 18, 20, 14500, 40, 'cents', 'Fully Furnished', 'East', 2019, 20, '700 m to the ferry point', ['resort-1', 'interior-1', 'interior-3', 'coast-aerial'], 'Available', 1],
  ['Marthandam Junction Retail Block', 'Ground + 2 retail block at the busiest junction in the west', 'Lease', 'Shop / Showroom', 'Marthandam', 'Main Junction', 220000, null, 3, 4800, null, null, 'Bare Shell', 'South', 2018, 8, 'At Marthandam junction', ['office-1'], 'Available', 0],
  ['Beach Road Café Space', 'Sea-facing café or gallery space on the promenade', 'Lease', 'Shop / Showroom', 'Kanyakumari', 'Beach Road', 110000, null, 1, 1400, null, null, 'Warm Shell', 'East', 2020, 2, 'Facing the sea', ['beach-palms', 'interior-6'], 'Available', 0],
];

const DESC = {
  Villa: (l) => `${l.title} is a ${l.bedrooms}-bedroom residence set on ${l.land_area} ${l.land_unit} in ${l.locality}, ${l.town}. Expansive living spaces open onto deep verandahs and a landscaped garden, with every room drawing in light and the coastal breeze.\n\nCompleted in ${l.year_built} to an exacting specification: imported fittings, engineered timber floors, a chef’s kitchen and a private pool. The home is ${l.furnishing.toLowerCase()}, and JESA’s concierge team can arrange interiors, staff and upkeep.`,
  'Beach House': (l) => `A ${l.bedrooms}-bedroom beach house in ${l.locality}, ${l.town}, set on ${l.land_area} ${l.land_unit} of coastal land. Wide decks, salt-resistant finishes and a sea-facing master suite make it as practical as it is beautiful.\n\nIdeal as a family retreat or a premium holiday home. JESA can arrange property management and rental programmes for times you are away.`,
  'Heritage Home': (l) => `A traditional courtyard home, carefully restored, with its central nadumuttam, teak pillars and laterite walls intact. Built around ${l.year_built} and sensitively updated with modern kitchens and bathrooms.\n\nSet on ${l.land_area} ${l.land_unit} of mature garden with mango and jackfruit trees in ${l.locality}, ${l.town}. A rare piece of the region’s architectural heritage.`,
  Apartment: (l) => `A ${l.bedrooms}-bedroom ${l.built_area.toLocaleString('en-IN')} sq.ft residence in ${l.locality}, one of Nagercoil’s most sought-after neighbourhoods. Floor-to-ceiling glazing frames views of the Western Ghats, and the residence is ${l.furnishing.toLowerCase()}.\n\nResidents enjoy a rooftop pool, clubhouse, gym and round-the-clock security, with schools, hospitals and the railway station a short drive away.`,
  'Independent House': (l) => `A well-crafted ${l.bedrooms}-bedroom independent home of ${l.built_area.toLocaleString('en-IN')} sq.ft on ${l.land_area} ${l.land_unit} in ${l.locality}, ${l.town}. Generous rooms, a modular kitchen and a private terrace make it a superb family home.\n\nThe property has a clear title and is ${l.furnishing.toLowerCase()}. Our team can arrange a private viewing at your convenience.`,
  Plot: (l) => `${l.land_area} ${l.land_unit} of residential land in ${l.locality}, ${l.town} (${l.distance_note.toLowerCase()}). The title is clear with patta in the seller’s name, and the plot is ready for immediate registration.\n\nA rare opportunity to build a bespoke home in one of the district’s most scenic locations. JESA can introduce trusted architects and builders.`,
  'Farm Land': (l) => `${l.land_area} ${l.land_unit} of productive land in ${l.locality}, ${l.town}, with a ${l.bedrooms}-bedroom farmhouse. The estate has mature, yielding plantations, its own water source and motorable access.\n\nAn exceptional lifestyle and income asset in the green hinterland of Kanyakumari district.`,
  'Shop / Showroom': (l) => `${l.built_area.toLocaleString('en-IN')} sq.ft of premium commercial space on ${l.locality}, ${l.town}, delivered ${l.furnishing.toLowerCase()} with ${l.parking} dedicated parking bays. Excellent visibility, power backup and modern fire safety systems.\n\nSuited to banks, brands, clinics and corporate offices. Flexible lease terms are available for the right tenant.`,
  'Hotel / Resort': (l) => `A fully operational ${l.bedrooms}-key boutique hotel on ${l.locality}, ${l.town}, with a restaurant, pool and sea-view terrace. Licensed, furnished and ready for an operator to take over.\n\nKanyakumari welcomes visitors all year round, making this a strong hospitality opportunity.`,
};

DESC['Office Space'] = DESC['Shop / Showroom'];

export const DEFAULT_CONTENT = {
  brand: 'JESA Estates',
  tagline: 'Premium Real Estate · Kanyakumari',
  hero_eyebrow: 'Kanyakumari District’s own property portal',
  hero_title: 'Find your perfect property in Kanyakumari',
  hero_subtitle: 'Verified homes, plots and commercial spaces from owners, agents and builders across Nagercoil, Kanyakumari, Marthandam and 15+ towns.',
  intro_title: 'Private real estate advisory for the southern tip of India',
  intro_text: 'For over a decade, JESA Estates has guided families, NRIs and investors to exceptional properties across Kanyakumari district. Every home we represent is personally inspected and its documents are verified. Each one is presented with the attention it deserves.',
  phone: '+91 4652 400 123',
  whatsapp: '+91 98400 00000',
  email: 'concierge@jesaestates.demo',
  address: 'JESA Estates, Court Road, Nagercoil, Kanyakumari District 629001',
  hours: 'Mon – Sat · 9:30 AM – 7:00 PM',
  testimonials: [
    { name: 'Dr. Anand Krishnan', role: 'Bought a villa in Kanyakumari', text: 'From the first viewing to registration, JESA handled everything with remarkable professionalism. They knew every title detail and every street.' },
    { name: 'Meera & Joseph Raj', role: 'NRI family, Dubai', text: 'We bought our beach house in Muttom without flying in more than twice. Video walkthroughs, legal checks and handover were seamless.' },
    { name: 'Suresh Pillai', role: 'Leased a showroom on KP Road', text: 'They found us a high-street location in three weeks and negotiated terms that worked for our brand. Truly a premium service.' },
  ],
};

// ---------------------------------------------------------------------------
// Everyday listings (flats, houses, plots, shops) so the portal feels like a
// real marketplace. Deterministic, so every reseed produces the same data.
// ---------------------------------------------------------------------------
export const LOCALITIES = {
  Nagercoil: ['Vadasery', 'Kottar', 'Parvathipuram', 'Asaripallam', 'Ramanputhur', 'Perumalpuram', 'Chettikulam', 'Meenakshipuram', 'Vetturnimadam', 'Krishnancoil', 'Ozhuginasery', 'Punnainagar', 'WCC Road', 'Court Road', 'KP Road'],
  Kanyakumari: ['Sunrise Point Road', 'Kovalam Road', 'Beach Road', 'Vivekanandapuram', 'Sunset Point'],
  Marthandam: ['Pammam', 'Kuzhithurai Road', 'Main Junction', 'Nallur'],
  Thuckalay: ['Padmanabhapuram', 'Mettukadai', 'Kumarakovil Road', 'Palace Road'],
  Colachel: ['Harbour Road', 'Kottilpadu'],
  Kuzhithurai: ['Riverside Lane', 'Market Road'],
  Kulasekaram: ['Thiruvattar Road', 'Ponmanai Road'],
  Suchindram: ['Temple Car Street', 'Asramam'],
  Eraniel: ['Railway Station Road', 'Neyyoor Road'],
  Aralvaimozhi: ['NH Bypass', 'Thovalai Road'],
  Thingalnagar: ['Main Road', 'Kandanvilai'],
  Rajakkamangalam: ['Beach Road', 'Ganapathipuram'],
};
// built-up rate (₹ per sq.ft) by town; rents and land rates are derived from it
const RATE = { Nagercoil: 5200, Kanyakumari: 5800, Marthandam: 4300, Thuckalay: 3600, Colachel: 3800, Kuzhithurai: 3500, Kulasekaram: 3000, Suchindram: 4100, Eraniel: 3300, Aralvaimozhi: 2900, Thingalnagar: 3400, Rajakkamangalam: 3300 };
const TOWN_W = ['Nagercoil', 'Nagercoil', 'Nagercoil', 'Nagercoil', 'Nagercoil', 'Kanyakumari', 'Kanyakumari', 'Marthandam', 'Marthandam', 'Thuckalay', 'Colachel', 'Kuzhithurai', 'Kulasekaram', 'Suchindram', 'Eraniel', 'Aralvaimozhi', 'Thingalnagar', 'Rajakkamangalam'];

export const AMENITIES = ['Lift', 'Power Backup', 'Car Parking', 'Security', 'CCTV', 'Gated Community', 'Swimming Pool', 'Gym', 'Club House', 'Garden', 'Children Play Area', 'Rainwater Harvesting', 'Water Storage', 'Borewell', 'Solar Water Heater', 'Intercom', 'Vaastu Compliant', 'Sea View'];
const AM = {
  Apartment: ['Lift', 'Power Backup', 'Car Parking', 'Security', 'CCTV', 'Intercom', 'Water Storage', 'Gym', 'Children Play Area', 'Rainwater Harvesting'],
  'Independent House': ['Car Parking', 'Borewell', 'Water Storage', 'Solar Water Heater', 'Vaastu Compliant', 'Garden', 'CCTV', 'Rainwater Harvesting'],
  Villa: ['Gated Community', 'Swimming Pool', 'Garden', 'Car Parking', 'Security', 'CCTV', 'Power Backup', 'Club House', 'Vaastu Compliant', 'Solar Water Heater'],
  'Beach House': ['Sea View', 'Swimming Pool', 'Garden', 'Car Parking', 'Power Backup', 'Security', 'Borewell'],
  'Heritage Home': ['Garden', 'Car Parking', 'Borewell', 'Vaastu Compliant', 'Water Storage'],
  Plot: ['Gated Community', 'Security', 'Water Storage'],
  'Farm Land': ['Borewell', 'Water Storage'],
  'Office Space': ['Lift', 'Power Backup', 'Car Parking', 'Security', 'CCTV', 'Intercom'],
  'Shop / Showroom': ['Power Backup', 'Car Parking', 'CCTV', 'Security'],
  'Hotel / Resort': ['Swimming Pool', 'Power Backup', 'Car Parking', 'Security', 'CCTV', 'Garden', 'Sea View', 'Lift'],
};
const IMG = {
  Apartment: ['apartment-1', 'interior-6', 'interior-2', 'interior-3', 'interior-5'],
  'Independent House': ['modern-house', 'villa-5', 'villa-7', 'villa-8', 'villa-4'],
  Villa: ['villa-1', 'villa-2', 'villa-6', 'villa-5', 'villa-8'],
  Plot: ['land-1', 'coast-aerial', 'beach-palms'],
  'Farm Land': ['land-1', 'villa-9'],
  'Office Space': ['office-1', 'apartment-1'],
  'Shop / Showroom': ['office-1', 'modern-house'],
};
const INTERIORS = ['interior-1', 'interior-2', 'interior-3', 'interior-4', 'interior-5', 'interior-6', 'interior-7'];
const OWNERS = ['Selvaraj M', 'Jeya Kumar', 'Anitha R', 'Murugan S', 'Christopher J', 'Lalitha Devi', 'Prakash N', 'Beulah S', 'Ravi Shankar', 'Sheela P', 'Vincent Raj', 'Kalaiselvi K', 'Gnana Sekar', 'Mary Jasmine'];
const BUILDERS = [['Cape Crest Builders', 'Cape Crest Residency'], ['Tri-Sea Developers', 'Tri-Sea Towers'], ['Southern Star Constructions', 'Southern Star Enclave'], ['Green Ghats Promoters', 'Palm Meadows Villas']];
const HEAD = {
  Apartment: ['Well-ventilated flat with balcony', 'East-facing family apartment', 'Spacious corner flat', 'Bright flat close to schools', 'Modern flat with covered parking', 'Ready-to-move apartment'],
  'Independent House': ['Independent house with car porch', 'Vaastu-compliant family home', 'Corner house on a wide road', 'New independent house with terrace', 'Peaceful home near the temple'],
  Villa: ['Gated-community villa', 'Contemporary villa with garden', 'Duplex villa in a quiet enclave'],
  Plot: ['DTCP-approved residential plot', 'Corner plot with road frontage', 'Residential plot near the main road', 'Patta plot ready for registration'],
  'Farm Land': ['Coconut & rubber farm land', 'Agricultural land with well'],
  'Office Space': ['Furnished office space', 'Office floor with lift'],
  'Shop / Showroom': ['Ground-floor shop on the main road', 'Showroom space with frontage', 'Commercial shop near the bus stand'],
};
const LANDMARK = { Nagercoil: ['Vadasery bus stand', 'Nagercoil Jn. railway station', 'Anna bus stand', 'Govt. Medical College', 'Court Road'], Kanyakumari: ['Kanyakumari beach', 'Vivekananda Rock ferry', 'Kanyakumari railway station'], Marthandam: ['Marthandam junction', 'Marthandam bus stand'], Thuckalay: ['Padmanabhapuram Palace', 'Thuckalay bus stand'], Colachel: ['Colachel beach', 'Colachel port'], Kuzhithurai: ['Kuzhithurai railway station'], Kulasekaram: ['Kulasekaram market'], Suchindram: ['Thanumalayan Temple'], Eraniel: ['Eraniel railway station'], Aralvaimozhi: ['NH-44'], Thingalnagar: ['Thingalnagar junction'], Rajakkamangalam: ['Rajakkamangalam beach'] };

function rng(seed) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const round = (n, to) => Math.round(n / to) * to;

// [listing_type, category, posted_by mix]
const TPL = [
  ['Rent', 'Apartment'], ['Sale', 'Apartment'], ['Sale', 'Independent House'], ['Rent', 'Independent House'], ['Sale', 'Plot'],
  ['Rent', 'Apartment'], ['Sale', 'Villa'], ['Rent', 'Shop / Showroom'], ['Sale', 'Plot'], ['Lease', 'Office Space'],
  ['Sale', 'Independent House'], ['Rent', 'Apartment'], ['Sale', 'Farm Land'], ['Sale', 'Apartment'], ['Rent', 'Independent House'],
];

function generate(count) {
  const r = rng(2026);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const between = (a, b) => a + r() * (b - a);
  const out = [];
  for (let i = 0; i < count; i++) {
    const [type, cat] = TPL[i % TPL.length];
    const town = pick(TOWN_W);
    const locality = pick(LOCALITIES[town]);
    const rate = RATE[town] * between(0.9, 1.12);
    const rentRate = rate / 360;
    const centRate = rate * 0.3 * 435.6;
    const l = { listing_type: type, category: cat, town, locality, furnishing: pick(['Unfurnished', 'Semi-Furnished', 'Semi-Furnished', 'Fully Furnished']), facing: pick(['East', 'North', 'North-East', 'West', 'South', 'East']) };
    const residential = ['Apartment', 'Independent House', 'Villa'].includes(cat);
    // who is posting
    const roll = r();
    let posted_by = roll < 0.45 ? 'Owner' : 'Agent';
    if ((cat === 'Villa' || (cat === 'Apartment' && type === 'Sale' && roll > 0.55)) ) posted_by = 'Builder';
    if (cat === 'Villa' && type === 'Sale') posted_by = 'Builder';
    const builder = BUILDERS[i % BUILDERS.length];
    l.posted_by = posted_by;
    l.poster_name = posted_by === 'Owner' ? pick(OWNERS) : posted_by === 'Builder' ? builder[0] : 'JESA Estates';
    l.poster_phone = posted_by === 'Owner' ? `+91 9${String(Math.floor(between(100000000, 999999999)))}` : null;
    l.verified = posted_by === 'Owner' ? (r() < 0.5 ? 1 : 0) : 1;
    if (posted_by === 'Builder') l.project = cat === 'Villa' ? 'Palm Meadows Villas' : builder[1];

    if (cat === 'Apartment') {
      l.bedrooms = type === 'Sale' ? pick([2, 2, 3, 3]) : pick([1, 2, 2, 3]);
      l.bathrooms = Math.max(1, l.bedrooms - (r() < 0.4 ? 1 : 0));
      l.built_area = round(450 + l.bedrooms * 380 + between(-60, 160), 10);
      l.total_floors = pick([4, 5, 6, 8]); l.floor_no = 1 + Math.floor(r() * l.total_floors);
      l.balconies = pick([1, 1, 2]); l.parking = 1;
    } else if (cat === 'Independent House') {
      l.bedrooms = type === 'Sale' ? pick([2, 3, 3, 4]) : pick([2, 2, 3]);
      l.bathrooms = Math.max(1, l.bedrooms - (r() < 0.5 ? 1 : 0));
      l.built_area = round(500 + l.bedrooms * 420 + between(-80, 260), 10);
      l.land_area = pick([3, 4, 5, 6, 8]); l.land_unit = 'cents';
      l.total_floors = pick([1, 2, 2]); l.floor_no = 0; l.balconies = pick([0, 1, 2]); l.parking = pick([1, 1, 2]);
    } else if (cat === 'Villa') {
      l.bedrooms = pick([3, 3, 4]); l.bathrooms = l.bedrooms; l.built_area = round(1600 + l.bedrooms * 260 + between(0, 300), 10);
      l.land_area = pick([4, 5, 6]); l.land_unit = 'cents'; l.total_floors = 2; l.floor_no = 0; l.balconies = 2; l.parking = 2;
    } else if (cat === 'Plot') {
      l.land_area = pick([3, 4, 5, 5, 6, 8, 10, 12, 15]); l.land_unit = 'cents'; l.furnishing = null;
    } else if (cat === 'Farm Land') {
      l.land_area = pick([1, 1.5, 2, 3, 4.5]); l.land_unit = 'acres'; l.furnishing = null;
    } else {
      l.built_area = cat === 'Office Space' ? round(between(800, 3200), 50) : round(between(180, 900), 10);
      l.bathrooms = cat === 'Office Space' ? 2 : 1; l.parking = cat === 'Office Space' ? pick([2, 4, 6]) : pick([0, 1, 2]);
      l.total_floors = pick([2, 3, 4]); l.floor_no = cat === 'Office Space' ? 1 + Math.floor(r() * (l.total_floors - 1)) : 0;
      l.furnishing = pick(['Bare Shell', 'Warm Shell', 'Fully Furnished']);
    }

    // price
    if (type === 'Sale') {
      if (cat === 'Plot') l.price = round(l.land_area * centRate, 50000);
      else if (cat === 'Farm Land') l.price = round(l.land_area * 100 * centRate * 0.22, 100000);
      else if (cat === 'Independent House') l.price = round(l.built_area * rate * 0.95 + l.land_area * centRate * 0.55, 100000);
      else if (cat === 'Villa') l.price = round(l.built_area * rate * 1.25 + l.land_area * centRate * 0.5, 100000);
      else l.price = round(l.built_area * rate * 1.05, 100000);
    } else {
      const k = { Apartment: 1, 'Independent House': 0.95, 'Office Space': 1.6, 'Shop / Showroom': 2.4 }[cat] || 1;
      l.price = round(l.built_area * rentRate * k, 500);
      l.deposit = l.price * (cat === 'Office Space' || cat === 'Shop / Showroom' ? 6 : pick([3, 5, 10]));
    }

    // possession & transaction
    const underConstruction = posted_by === 'Builder' && r() < 0.5;
    l.possession = cat === 'Plot' || cat === 'Farm Land' ? 'Ready to Move' : underConstruction ? 'Under Construction' : 'Ready to Move';
    l.possession_date = underConstruction ? pick(['Jun 2027', 'Dec 2027', 'Mar 2028']) : null;
    l.transaction_type = type !== 'Sale' ? null : posted_by === 'Builder' ? 'New Property' : 'Resale';
    l.year_built = residential || l.built_area ? (underConstruction ? null : 2026 - pick([0, 1, 2, 3, 5, 8, 12])) : null;
    l.carpet_area = l.built_area ? round(l.built_area * 0.82, 10) : null;
    l.amenities = (AM[cat] || []).filter(() => r() < 0.7);
    const lm = pick(LANDMARK[town]);
    l.distance_note = `${pick(['300 m', '500 m', '800 m', '1 km', '1.5 km', '2 km'])} to ${lm}`;
    const head = pick(HEAD[cat]);
    l.title = l.project || head;
    l.tagline = l.project ? `${head} by ${l.poster_name}` : `${head} in ${locality}`;
    const pool = IMG[cat];
    const cover = pool[i % pool.length];
    l.images = residential ? [cover, INTERIORS[i % 7], INTERIORS[(i + 3) % 7]] : [cover, ...pool.filter((x) => x !== cover).slice(0, 1)];
    l.description = genDesc(l, lm);
    l.highlights = (HL[cat] || []).slice(0, 5);
    l.status = i % 17 === 5 ? (type === 'Sale' ? 'Under Offer' : 'Rented') : 'Available';
    l.featured = 0;
    out.push(l);
  }
  return out;
}
function genDesc(l, lm) {
  const n = (x) => Number(x).toLocaleString('en-IN');
  const by = l.posted_by === 'Owner' ? 'Posted directly by the owner.' : l.posted_by === 'Builder' ? `A ${l.possession === 'Under Construction' ? 'new launch' : 'ready project'} by ${l.poster_name}.` : 'Listed and verified by JESA Estates.';
  if (l.category === 'Plot') return `${l.land_area} cents of residential land in ${l.locality}, ${l.town}, about ${l.distance_note.replace(/^[\d.]+ k?m to /, '')} away. Clear title with patta, EB connection nearby and good road access.\n\n${by} Ideal for building your own home.`;
  if (l.category === 'Farm Land') return `${l.land_area} acres of agricultural land in ${l.locality}, ${l.town} with coconut and rubber, a well and motorable access.\n\n${by} Documents are available for verification.`;
  if (l.category === 'Office Space' || l.category === 'Shop / Showroom') return `${n(l.built_area)} sq.ft ${l.category === 'Office Space' ? 'office space' : 'commercial shop'} in ${l.locality}, ${l.town}, ${l.distance_note}. Delivered ${String(l.furnishing).toLowerCase()} with ${l.parking || 'shared'} parking.\n\n${by} Suitable for clinics, banks, retail and service businesses.`;
  const home = l.category === 'Apartment' ? 'flat' : l.category === 'Villa' ? 'villa' : 'independent house';
  return `${l.bedrooms} BHK ${home} of ${n(l.built_area)} sq.ft in ${l.locality}, ${l.town}${l.floor_no ? ` on floor ${l.floor_no} of ${l.total_floors}` : ''}. ${l.furnishing}, ${l.facing.toLowerCase()}-facing, with ${l.bathrooms} bathroom${l.bathrooms > 1 ? 's' : ''}${l.balconies ? ` and ${l.balconies} balcon${l.balconies > 1 ? 'ies' : 'y'}` : ''}.\n\nLocated ${l.distance_note}, with schools, hospitals and shops close by. ${by}`;
}

export async function seed() {
  await exec('DROP TABLE IF EXISTS listings; DROP TABLE IF EXISTS enquiries; DROP TABLE IF EXISTS settings;' + SCHEMA);
  const now = Date.now();
  const stmts = [];
  const insert = (table, obj) => stmts.push(insertStmt(table, obj));
  const rows = [];
  // premium collection, represented by JESA
  L.forEach((r, i) => {
    const [title, tagline, listing_type, category, town, locality, price, bedrooms, bathrooms, built_area, land_area, land_unit, furnishing, facing, year_built, parking, distance_note, imgs, status, featured] = r;
    const l = { title, tagline, listing_type, category, town, locality, price, bedrooms, bathrooms, built_area, land_area, land_unit, furnishing, facing, year_built, parking, distance_note };
    const apt = category === 'Apartment';
    rows.push({
      ...l, description: DESC[category](l), highlights: HL[category].slice(0, 6 + (i % 3)), images: imgs,
      posted_by: 'Agent', poster_name: 'JESA Estates', verified: 1, possession: 'Ready to Move',
      transaction_type: listing_type === 'Sale' ? (year_built >= 2024 ? 'New Property' : 'Resale') : null,
      floor_no: apt ? 12 : built_area ? 0 : null, total_floors: apt ? 12 : built_area ? (category === 'Office Space' ? 5 : 2) : null,
      balconies: bedrooms && built_area ? Math.min(3, Math.ceil(bedrooms / 2)) : null, carpet_area: built_area ? Math.round(built_area * 0.85 / 10) * 10 : null,
      deposit: listing_type === 'Sale' ? null : price * (listing_type === 'Lease' ? 10 : 3), amenities: (AM[category] || []).slice(0, 6 + (i % 4)),
      status, featured, premium: true,
    });
  });
  const gen = generate(62);
  const all = [...rows, ...gen];
  {
    stmts.push(setSettingStmt('content', DEFAULT_CONTENT));
    all.forEach((l, i) => {
      const [lat, lng] = TOWNS[l.town];
      const days = l.premium ? ((i * 37) % 90) + 3 : ((i * 13) % 45) + 0.2;
      const created = new Date(now - days * 864e5 - i * 3600e3).toISOString();
      const { premium, images, highlights, amenities, ...rest } = l;
      insert('listings', {
        ref: `JE-${1001 + i}`, ...rest, images: JSON.stringify(images.map((x) => `/images/${x}.jpg`)),
        highlights: JSON.stringify(highlights || []), amenities: JSON.stringify(amenities || []),
        lat: lat + ((i * 7) % 10 - 5) * 0.002, lng: lng + ((i * 3) % 10 - 5) * 0.002,
        views: (premium ? 120 : 15) + ((i * 97) % (premium ? 900 : 260)), created_at: created, updated_at: created,
      });
    });
    // two owner submissions waiting for approval in the admin
    const pend = [
      { title: 'Independent house near Vetturnimadam', listing_type: 'Sale', category: 'Independent House', town: 'Nagercoil', locality: 'Vetturnimadam', price: 7800000, bedrooms: 3, bathrooms: 2, built_area: 1650, land_area: 4, land_unit: 'cents', furnishing: 'Semi-Furnished', facing: 'East', poster_name: 'Joseph Antony', poster_phone: '+91 94422 31876' },
      { title: '2 BHK flat for rent', listing_type: 'Rent', category: 'Apartment', town: 'Marthandam', locality: 'Pammam', price: 11000, bedrooms: 2, bathrooms: 2, built_area: 1050, furnishing: 'Unfurnished', facing: 'North', floor_no: 2, total_floors: 4, poster_name: 'Rajeswari T', poster_phone: '+91 98431 77420' },
    ];
    pend.forEach((p, k) => {
      const [lat, lng] = TOWNS[p.town];
      const t = new Date(now - (k + 1) * 5 * 3600e3).toISOString();
      insert('listings', { ref: `JE-${1001 + all.length + k}`, ...p, tagline: null, posted_by: 'Owner', verified: 0, possession: 'Ready to Move', transaction_type: p.listing_type === 'Sale' ? 'Resale' : null, description: 'Submitted through Post Property. Awaiting review.', highlights: '[]', amenities: JSON.stringify(['Car Parking', 'Water Storage']), images: JSON.stringify(['/images/' + (p.category === 'Apartment' ? 'apartment-1' : 'modern-house') + '.jpg']), lat, lng, status: 'Pending', featured: 0, views: 0, created_at: t, updated_at: t });
    });
    const E = [
      [1, 'Private Viewing', 'Arjun Menon', '+91 98450 11223', 'arjun.menon@example.com', 'We are relocating from Bengaluru and would like to see the villa this weekend.', 'Viewing Scheduled', 2],
      [7, 'Enquiry', 'Lakshmi Narayanan', '+91 94430 55678', null, 'Is the penthouse price negotiable? Looking for a home near my clinic.', 'Contacted', 3],
      [3, 'Callback', 'Rahul Varma', '+971 50 123 4567', 'rahul.v@example.com', 'NRI in Dubai, please call after 7 PM IST.', 'New', 0],
      [26, 'Enquiry', 'Priya Shankar', '+91 90030 99887', 'priya@brightdental.example', 'Looking for 5,000–6,500 sq.ft for a multi-specialty dental clinic.', 'New', 1],
      [31, 'Contact Owner', 'Santhosh Kumar', '+91 97861 22340', null, 'Is the flat still available? Can I visit on Sunday?', 'New', 0],
      [33, 'Get Phone', 'Nisha George', '+91 90437 66512', null, null, 'Contacted', 1],
      [null, 'Contact', 'Daniel Joseph', '+91 97890 44556', null, 'Want to sell my ancestral property in Colachel. Need valuation.', 'New', 0],
    ];
    E.forEach(([lid, kind, name, phone, email, message, status, daysAgo], i) => {
      const t = new Date(now - daysAgo * 864e5 - i * 5400e3).toISOString();
      insert('enquiries', { ref: `EQ-${24001 + i}`, listing_id: lid, kind, name, phone, email, message, status, created_at: t, updated_at: t, preferred_date: kind === 'Private Viewing' ? new Date(now + 2 * 864e5).toISOString().slice(0, 10) : null, preferred_time: kind === 'Private Viewing' ? '11:00' : null });
    });
  }
  await batch(stmts);
  return val('SELECT COUNT(*) FROM listings');
}
export const isSeeded = async () => ((await val('SELECT COUNT(*) FROM listings')) || 0) > 0;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(`Seeded ${await seed()} listings.`);
}
