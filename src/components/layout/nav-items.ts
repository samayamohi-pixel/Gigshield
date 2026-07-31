import {
  LayoutDashboard,
  PlusCircle,
  History,
  Bot,
  PiggyBank,
  FileText,
  ShieldAlert,
  BarChart3,
  User,
} from "lucide-react";

export const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/add-work", label: "Add Work", icon: PlusCircle },
  { to: "/history", label: "Job History", icon: History },
  { to: "/assistant", label: "AI Assistant", icon: Bot },
  { to: "/savings", label: "Savings", icon: PiggyBank },
  { to: "/complaint", label: "Complaint Generator", icon: FileText },
  { to: "/unsafe-report", label: "Unsafe Report", icon: ShieldAlert },
  { to: "/weekly-summary", label: "Weekly Summary", icon: BarChart3 },
  { to: "/profile", label: "Profile", icon: User },
] as const;

export const mobileNavItems = [
  navItems[0],
  navItems[1],
  navItems[3],
  navItems[4],
  navItems[8],
];