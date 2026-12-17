// Types for orders.js, so TypeScript files can import the plain JS data
// (the same job @types/* packages do for JS libraries).
export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'cancelled';

export interface Order {
  readonly id: number;
  readonly customer: string;
  readonly status: OrderStatus;
  readonly total: number;
  readonly items: number;
  readonly date: string;
}

export declare const orders: readonly Order[];
