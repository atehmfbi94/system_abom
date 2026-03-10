export interface Team {
  id: number;
  name: string;
  leader: string;
  assistant: string;
}

export interface Staff {
  id: number;
  name: string;
  phone: string;
  role: 'Leader' | 'Assistant';
  team_id: number;
  team_name?: string;
}

export interface Booking {
  id: number;
  customer_name: string;
  phone: string;
  location: string;
  event_date: string;
  event_time: string;
  event_type: string;
  pax: number;
  package_type: string;
  price: number;
  pieces?: number;
  team_id: number;
  team_name?: string;
  notes?: string;
  status: 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled';
  created_at: string;
}

export interface SalesStat {
  month: string;
  total_revenue: number;
  total_bookings: number;
}

export interface PackageStat {
  package_type: string;
  count: number;
  revenue: number;
}
