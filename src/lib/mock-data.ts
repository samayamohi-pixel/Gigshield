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
];

export type Job = {
  id: string;
  day: string;
  role: string;
  hours: number;
  amount: number;
};

export type PlatformHistory = {
  platformId: string;
  total: number;
  jobs: Job[];
};

export const jobHistory: PlatformHistory[] = [
  {
    platformId: "swiggy",
    total: 6850,
    jobs: [
      { id: "s1", day: "Today", role: "Food delivery", hours: 5, amount: 720 },
      { id: "s2", day: "Yesterday", role: "Food delivery", hours: 6, amount: 810 },
      { id: "s3", day: "21 Jul", role: "Food delivery", hours: 4.5, amount: 640 },
      { id: "s4", day: "20 Jul", role: "Food delivery", hours: 7, amount: 980 },
    ],
  },
  {
    platformId: "uber",
    total: 5430,
    jobs: [
      { id: "u1", day: "Today", role: "Bike ride", hours: 3, amount: 460 },
      { id: "u2", day: "19 Jul", role: "Auto ride", hours: 6, amount: 870 },
      { id: "u3", day: "18 Jul", role: "Bike ride", hours: 5, amount: 700 },
    ],
  },
  {
    platformId: "rapido",
    total: 11200,
    jobs: [
      { id: "r1", day: "Yesterday", role: "Bike taxi", hours: 8, amount: 1150 },
      { id: "r2", day: "21 Jul", role: "Bike taxi", hours: 7, amount: 990 },
      { id: "r3", day: "17 Jul", role: "Parcel", hours: 4, amount: 520 },
    ],
  },
  {
    platformId: "zomato",
    total: 3120,
    jobs: [
      { id: "z1", day: "20 Jul", role: "Food delivery", hours: 5, amount: 640 },
      { id: "z2", day: "16 Jul", role: "Food delivery", hours: 6, amount: 780 },
    ],
  },
  {
    platformId: "blinkit",
    total: 2480,
    jobs: [
      { id: "b1", day: "18 Jul", role: "Grocery delivery", hours: 4, amount: 480 },
      { id: "b2", day: "15 Jul", role: "Grocery delivery", hours: 5, amount: 610 },
    ],
  },
];

export const weeklyEarnings = [
  { day: "Mon", amount: 520 },
  { day: "Tue", amount: 680 },
  { day: "Wed", amount: 610 },
  { day: "Thu", amount: 840 },
  { day: "Fri", amount: 720 },
  { day: "Sat", amount: 430 },
  { day: "Sun", amount: 820 },
];

export const savings = {
  goalName: "Buy a New Phone",
  current: 12000,
  goal: 20000,
};

export const workCategories = [
  "Delivery",
  "Ride",
  "Freelance",
  "House Help",
  "Other",
];

export const complaintTypes = [
  "Payment Issue",
  "Unfair Deduction",
  "Account Blocked",
  "Customer Misbehaviour",
  "Other",
];

export const user = {
  name: "Ravi Kumar",
  email: "ravi.kumar@example.com",
  phone: "+91 98765 43210",
};

export const formatINR = (value: number) =>
  `₹${value.toLocaleString("en-IN")}`;
