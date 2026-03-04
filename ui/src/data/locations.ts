export type Division = {
  name: string;
  districts: { name: string; seats: number }[];
};

const divisions: Division[] = [
  {
    name: "Dhaka",
    districts: [
      { name: "Dhaka", seats: 20 },
      { name: "Tangail", seats: 8 },
      { name: "Gazipur", seats: 5 },
      { name: "Narsingdi", seats: 5 },
      { name: "Narayanganj", seats: 5 },
      { name: "Kishoreganj", seats: 6 },
      { name: "Faridpur", seats: 4 },
      { name: "Manikganj", seats: 3 },
      { name: "Munshiganj", seats: 3 },
      { name: "Gopalganj", seats: 3 },
      { name: "Madaripur", seats: 3 },
      { name: "Shariatpur", seats: 3 },
      { name: "Rajbari", seats: 2 },
    ],
  },
  {
    name: "Rajshahi",
    districts: [
      { name: "Bogura", seats: 7 },
      { name: "Naogaon", seats: 6 },
      { name: "Rajshahi", seats: 6 },
      { name: "Sirajganj", seats: 6 },
      { name: "Pabna", seats: 5 },
      { name: "Natore", seats: 4 },
      { name: "Chapai Nawabganj", seats: 3 },
      { name: "Joypurhat", seats: 2 },
    ],
  },
  {
    name: "Khulna",
    districts: [
      { name: "Jashore", seats: 6 },
      { name: "Khulna", seats: 6 },
      { name: "Kushtia", seats: 4 },
      { name: "Jhenaidah", seats: 4 },
      { name: "Bagerhat", seats: 4 },
      { name: "Satkhira", seats: 4 },
      { name: "Meherpur", seats: 2 },
      { name: "Chuadanga", seats: 2 },
      { name: "Magura", seats: 2 },
      { name: "Narail", seats: 2 },
    ],
  },
  {
    name: "Barishal",
    districts: [
      { name: "Barishal", seats: 6 },
      { name: "Patuakhali", seats: 4 },
      { name: "Bhola", seats: 4 },
      { name: "Pirojpur", seats: 3 },
      { name: "Barguna", seats: 2 },
      { name: "Jhalokati", seats: 2 },
    ],
  },
  {
    name: "Rangpur",
    districts: [
      { name: "Dinajpur", seats: 6 },
      { name: "Rangpur", seats: 6 },
      { name: "Panchagarh", seats: 2 },
      { name: "Gaibandha", seats: 5 },
      { name: "Kurigram", seats: 4 },
      { name: "Nilphamari", seats: 4 },
      { name: "Thakurgaon", seats: 3 },
      { name: "Lalmonirhat", seats: 3 },
    ],
  },
  {
    name: "Mymensingh",
    districts: [
      { name: "Mymensingh", seats: 11 },
      { name: "Jamalpur", seats: 5 },
      { name: "Netrokona", seats: 5 },
      { name: "Sherpur", seats: 3 },
    ],
  },
  {
    name: "Sylhet",
    districts: [
      { name: "Sylhet", seats: 6 },
      { name: "Sunamganj", seats: 5 },
      { name: "Moulvibazar", seats: 4 },
      { name: "Habiganj", seats: 4 },
    ],
  },
  {
    name: "Chattogram",
    districts: [
      { name: "Chattogram", seats: 16 },
      { name: "Cumilla", seats: 11 },
      { name: "Brahmanbaria", seats: 6 },
      { name: "Noakhali", seats: 6 },
      { name: "Chandpur", seats: 5 },
      { name: "Lakshmipur", seats: 4 },
      { name: "Cox's Bazar", seats: 4 },
      { name: "Feni", seats: 3 },
      { name: "Khagrachari", seats: 1 },
      { name: "Rangamati", seats: 1 },
      { name: "Bandarban", seats: 1 },
    ],
  },
];

const BOOTHS_PER_CONSTITUENCY = 40;

export const getDivisions = () => divisions;

export const getDistricts = (division?: string) => {
  if (!division) return [];
  return divisions.find((d) => d.name === division)?.districts ?? [];
};

export const getConstituencies = (division?: string, district?: string) => {
  if (!division || !district) return [];
  const dist = getDistricts(division).find((d) => d.name === district);
  if (!dist) return [];
  return Array.from({ length: dist.seats }, (_, i) => `${district}-${i + 1}`);
};

export const getBooths = (constituency?: string) => {
  if (!constituency) return [];
  return Array.from({ length: BOOTHS_PER_CONSTITUENCY }, (_, i) => `Booth-${i + 1}`);
};
