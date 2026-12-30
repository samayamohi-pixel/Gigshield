export type Platform = {
  id: string;
  name: string;
  color: string;
  initials: string;
};

export const platforms: Platform[] = [
  { id: "swiggy", name: "Swiggy", color: "#F97316", initials: "S" },
  { id: "uber", name: "Uber", color: "#111827", initials: "U" },
  { id: "rapido", name: "Rapido", color: "#FACC15", initials: "R" },
  { id: "zomato", name: "Zomato", color: "#EF4444", initials: "Z" },
  { id: "blinkit", name: "Blinkit", color: "#EAB308", initials: "B" },
  { id: "ola", name: "Ola", color: "#16A34A", initials: "O" },
  { id: "urban-company", name: "Urban Company", color: "#2563EB", initials: "UC" },
  { id: "other", name: "Other", color: "#64748B", initials: "+" },
];

export const BASE_FARE = 40;

export const DISTANCE_RATES: Record<string, number> = {
  Cab: 8,
  "Food Delivery": 7,
  "Parcel Delivery": 7,
};

export const HOURLY_RATES: Record<string, number> = {
  "House Help": 250,
  Electrician: 450,
  Plumber: 500,
  Freelancer: 600,
};

export const workCategories = [
  "Food Delivery",
  "Cab",
  "Parcel Delivery",
  "House Help",
  "Electrician",
  "Plumber",
  "Freelancer",
] as const;

export const TIME_OF_DAY_OPTIONS = ["Morning", "Afternoon", "Evening", "Night"] as const;
export type TimeOfDay = (typeof TIME_OF_DAY_OPTIONS)[number];

export type GigJob = {
  id: string;
  platform: string;
  gig_type: string;
  role: string;
  payment: number;
  distance: number;
  hours_worked: number;
  date: string;
  time_of_day: TimeOfDay;
  location: string;
  notes?: string;
  expected_payment: number;
  community_average?: number | null;
  safety_score?: number;
  status: "Fair" | "Possible Underpayment";
  isSample?: boolean;
};

export type CommunityBenchmark = {
  gig_type: string;
  unit: "per_km" | "per_hour";
  seed_rate: number;
  logged_average_rate?: number | null;
  average_rate: number;
  sample_count: number;
  community_sample_count?: number;
  source?: "seeded_only" | "seeded_plus_local";
};

export type SavingsGoal = {
  id?: string;
  goal_name: string;
  goal_amount: number;
  current_saved: number;
};

export type WorkerProfile = {
  id?: string;
  full_name: string;
  email: string;
  phone: string;
  city: string;
  preferred_language: string;
  trusted_contact_name: string;
  trusted_contact_phone: string;
};

export const SEED_BENCHMARKS: CommunityBenchmark[] = [
  { gig_type: "Cab", unit: "per_km", seed_rate: 9, average_rate: 9, sample_count: 0 },
  { gig_type: "Food Delivery", unit: "per_km", seed_rate: 8, average_rate: 8, sample_count: 0 },
  { gig_type: "Parcel Delivery", unit: "per_km", seed_rate: 8, average_rate: 8, sample_count: 0 },
  { gig_type: "House Help", unit: "per_hour", seed_rate: 260, average_rate: 260, sample_count: 0 },
  { gig_type: "Electrician", unit: "per_hour", seed_rate: 470, average_rate: 470, sample_count: 0 },
  { gig_type: "Plumber", unit: "per_hour", seed_rate: 520, average_rate: 520, sample_count: 0 },
  { gig_type: "Freelancer", unit: "per_hour", seed_rate: 650, average_rate: 650, sample_count: 0 },
];

const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export const initialSeedJobs: Omit<GigJob, "expected_payment" | "status" | "community_average" | "safety_score">[] = [
  {
    id: "seed-1",
    platform: "Swiggy",
    gig_type: "Food Delivery",
    role: "Food delivery",
    payment: 145,
    distance: 22,
    hours_worked: 4,
    date: daysAgo(0),
    time_of_day: "Night",
    location: "Electronic City",
    notes: "Late night rain shift",
  },
  {
    id: "seed-2",
    platform: "Rapido",
    gig_type: "Cab",
    role: "Bike taxi",
    payment: 420,
    distance: 32,
    hours_worked: 5,
    date: daysAgo(0),
    time_of_day: "Afternoon",
    location: "Indiranagar",
    notes: "Back-to-back office rides",
  },
  {
    id: "seed-3",
    platform: "Uber",
    gig_type: "Cab",
    role: "Auto ride",
    payment: 210,
    distance: 28,
    hours_worked: 4,
    date: daysAgo(1),
    time_of_day: "Night",
    location: "Whitefield",
    notes: "Surge promised but not paid",
  },
  {
    id: "seed-4",
    platform: "Zomato",
    gig_type: "Food Delivery",
    role: "Food delivery",
    payment: 680,
    distance: 58,
    hours_worked: 6,
    date: daysAgo(2),
    time_of_day: "Evening",
    location: "Koramangala",
    notes: "Dinner rush orders",
  },
  {
    id: "seed-5",
    platform: "Blinkit",
    gig_type: "Parcel Delivery",
    role: "Grocery delivery",
    payment: 240,
    distance: 20,
    hours_worked: 3,
    date: daysAgo(3),
    time_of_day: "Morning",
    location: "Jayanagar",
    notes: "Quick grocery drops",
  },
  {
    id: "seed-6",
    platform: "Urban Company",
    gig_type: "Electrician",
    role: "Switchboard repair",
    payment: 1350,
    distance: 4,
    hours_worked: 3,
    date: daysAgo(4),
    time_of_day: "Afternoon",
    location: "MG Road",
    notes: "Home wiring check",
  },
  {
    id: "seed-7",
    platform: "Swiggy",
    gig_type: "Food Delivery",
    role: "Food delivery",
    payment: 810,
    distance: 62,
    hours_worked: 7,
    date: daysAgo(5),
    time_of_day: "Evening",
    location: "Koramangala",
    notes: "Weekend bonus included",
  },
  // Previous week records so week-over-week comparison works out of the box
  {
    id: "seed-prev-1",
    platform: "Swiggy",
    gig_type: "Food Delivery",
    role: "Food delivery",
    payment: 1450,
    distance: 90,
    hours_worked: 7,
    date: daysAgo(8),
    time_of_day: "Evening",
    location: "Koramangala",
    notes: "High demand weekend last week",
  },
  {
    id: "seed-prev-2",
    platform: "Uber",
    gig_type: "Cab",
    role: "Cab trip",
    payment: 1850,
    distance: 110,
    hours_worked: 8,
    date: daysAgo(10),
    time_of_day: "Afternoon",
    location: "Indiranagar",
    notes: "Airport trips last week",
  },
  {
    id: "seed-prev-3",
    platform: "Zomato",
    gig_type: "Food Delivery",
    role: "Food delivery",
    payment: 1090,
    distance: 78,
    hours_worked: 6,
    date: daysAgo(12),
    time_of_day: "Evening",
    location: "MG Road",
    notes: "Mid-week dinner orders",
  },
];

export const savings: SavingsGoal = {
  goal_name: "Buy a New Phone",
  current_saved: 12000,
  goal_amount: 20000,
};

export const complaintTypes = [
  "Payment Issue",
  "Unfair Deduction",
  "Missing Surge / Bonus",
  "Account Blocked",
  "Customer Misbehaviour",
  "Other",
];

export const safetyAreas = [
  "Indiranagar",
  "Koramangala",
  "MG Road",
  "Jayanagar",
  "Whitefield",
  "Electronic City",
  "Hebbal",
  "Marathahalli",
  "Andheri",
  "Bandra",
  "Kurla",
  "Connaught Place",
  "Noida",
  "Gurgaon",
  "Gachibowli",
];

export const user: WorkerProfile = {
  id: "demo-user",
  full_name: "Ravi Kumar",
  email: "ravi.kumar@example.com",
  phone: "+91 98765 43210",
  city: "Bengaluru",
  preferred_language: "en",
  trusted_contact_name: "Asha Kumar",
  trusted_contact_phone: "+91 98765 00000",
};

export const formatINR = (value: number) =>
  `₹${Math.round(Number(value) || 0).toLocaleString("en-IN")}`;
