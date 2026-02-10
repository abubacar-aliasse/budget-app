export type Profile = {
  id: string;
  full_name: string | null;
  phone: string | null;
  currency: string | null;
  date_format: string | null;
  time_format: string | null;
  avatar_url: string | null;
};

export type Category = {
  id: string;
  user_id: string;
  name: string;
  created_at?: string;
};

export type Budget = {
  id: string;
  user_id: string;
  start_date: string;
  end_date: string;
  initial_amount: number;
  current_amount: number;
  created_at?: string;
};

export type Expense = {
  id: string;
  user_id: string;
  category_id: string | null;
  amount: number;
  description: string;
  date: string;
  expense_date?: string;
  created_at?: string;
  category?: Category;
};

export type ShoppingItem = {
  id: string;
  user_id: string;
  category_id: string | null;
  name: string;
  quantity: number;
  price: number | null;
  completed: boolean;
  month: string;
  created_at?: string;
};
