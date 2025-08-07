declare global {
  interface Window {
    electronAPI: {
      dbQuery: (query: string, params?: any[]) => Promise<any[]>;
      dbRun: (query: string, params?: any[]) => Promise<{ lastID: number; changes: number }>;
      authenticateUser: (username: string, password: string) => Promise<{ success: boolean; user?: any; message?: string }>;
      createUser: (userData: any) => Promise<{ success: boolean; id?: number }>;
      onNewOrder: (callback: () => void) => void;
      checkDbStatus: () => Promise<boolean>;
      openKitchenDisplay: () => Promise<void>;
      openWaiterTerminal: () => Promise<void>;
    };
  }
}

export interface User {
  id: number;
  username: string;
  role: string;
  full_name?: string;
  email?: string;
  phone?: string;
  active?: boolean;
}

export interface MenuItem {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  available: boolean;
  prep_time?: number;
  allergens?: string;
  image_path?: string;
  created_at: string;
}

export interface Table {
  id: number;
  table_number: string;
  capacity: number;
  section?: string;
  status: string;
  created_at: string;
}

export interface Order {
  id: number;
  table_id: number;
  customer_id?: number;
  waiter_id?: number;
  status: string;
  subtotal: number;
  tax_amount: number;
  discount_amount?: number;
  tip_amount?: number;
  total_amount: number;
  payment_method?: string;
  payment_status?: string;
  notes?: string;
  created_at: string;
  completed_at?: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  menu_item_id: number;
  quantity: number;
  price: number;
  notes?: string;
  status: string;
  started_at?: string;
  completed_at?: string;
}

export interface Customer {
  id: number;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  loyalty_points: number;
  total_visits: number;
  total_spent: number;
  created_at: string;
}

export interface InventoryItem {
  id: number;
  item_name: string;
  quantity: number;
  unit: string;
  cost_per_unit: number;
  reorder_level: number;
  supplier?: string;
  category?: string;
  last_updated: string;
}

export interface Shift {
  id: number;
  user_id: number;
  start_time: string;
  end_time?: string;
  total_sales: number;
  total_orders: number;
  status: string;
}

export interface Payment {
  id: number;
  order_id: number;
  amount: number;
  method: string;
  status: string;
  transaction_id?: string;
  processed_at: string;
}

export {};