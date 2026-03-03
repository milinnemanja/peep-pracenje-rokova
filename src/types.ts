export interface Product {
  id: number;
  code: string;
  name: string;
  quantity: number;
  expiryDate: string; // ISO format YYYY-MM-DD
}

export type ExpiryStatus = 'green' | 'orange' | 'red';

export interface ProductWithStatus extends Product {
  daysRemaining: number;
  status: ExpiryStatus;
}

export interface ProductTemplate {
  id: number;
  code: string;
  name: string;
}
