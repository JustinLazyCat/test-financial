
export enum PaymentStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  REFUNDED = 'REFUNDED',
  PARTIALLY_REFUNDED = 'PARTIALLY_REFUNDED'
}

export enum PaymentMethod {
  CASH = 'CASH',
  POS = 'POS',
  ALIPAY = 'ALIPAY',
  WECHAT = 'WECHAT',
  MIXED = 'MIXED'
}

export interface CheckupItem {
  id: string;
  name: string;
  category: string; // 新增：收费分类
  originalPrice: number;
  discountPrice: number;
  selected?: boolean;
  refunded?: boolean;
}

export interface Patient {
  id: string;
  checkupNo: string;
  name: string;
  idCard: string;
  phone: string;
  type: 'INDIVIDUAL' | 'GROUP';
  groupName?: string;
}

export interface SettlementOrder {
  id: string;
  patientId: string;
  items: CheckupItem[];
  totalAmount: number;
  status: PaymentStatus;
  createdAt: string;
  paymentMethod?: PaymentMethod;
  transactionId?: string;
  invoiceId?: string;
  invoiceStatus?: 'NONE' | 'ISSUED' | 'VOIDED';
}

export interface TransactionHistory {
  id: string;
  orderId: string;
  patientName: string;
  amount: number;
  type: 'PAYMENT' | 'REFUND' | 'CORRECTION';
  method: PaymentMethod;
  timestamp: string;
  operator: string;
  invoiceId?: string;
}

export interface PrintJob {
  type: 'RECEIPT' | 'REFUND_SLIP' | 'INVOICE';
  order: SettlementOrder;
  patient: Patient;
  transaction?: TransactionHistory;
  timestamp: number;
}
