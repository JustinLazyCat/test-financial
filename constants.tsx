
import { Patient, CheckupItem, SettlementOrder, PaymentStatus } from './types';

export const MOCK_ITEMS: CheckupItem[] = [
  { id: 'i1', name: '血常规', category: '检验费', originalPrice: 50, discountPrice: 45 },
  { id: 'i2', name: '心电图', category: '检查费', originalPrice: 120, discountPrice: 100 },
  { id: 'i3', name: '肝功能(10项)', category: '检验费', originalPrice: 200, discountPrice: 180 },
  { id: 'i4', name: '胸部DR正位', category: '放射费', originalPrice: 150, discountPrice: 135 },
  { id: 'i5', name: '腹部超声', category: '超声费', originalPrice: 300, discountPrice: 270 },
  { id: 'i6', name: '内外科一般检查', category: '一般检查费', originalPrice: 30, discountPrice: 20 },
  { id: 'i7', name: '肿瘤标志物筛选', category: '检验费', originalPrice: 450, discountPrice: 400 },
  { id: 'i8', name: '颈椎侧位片', category: '放射费', originalPrice: 180, discountPrice: 160 },
];

export const MOCK_PATIENTS: Patient[] = [
  { id: 'p1', checkupNo: 'TJ202310001', name: '张三', idCard: '440106199001011234', phone: '13800000001', type: 'INDIVIDUAL' },
  { id: 'p2', checkupNo: 'TJ202310002', name: '李四', idCard: '440106198502025678', phone: '13800000002', type: 'INDIVIDUAL' },
  // Alibaba Group
  { id: 'p3', checkupNo: 'AL2023001', name: '王五', idCard: '310115199203031111', phone: '13911112222', type: 'GROUP', groupName: '阿里巴巴' },
  { id: 'p6', checkupNo: 'AL2023002', name: '陈建国', idCard: '310115197805052222', phone: '13911112223', type: 'GROUP', groupName: '阿里巴巴' },
  { id: 'p7', checkupNo: 'AL2023003', name: '刘洋', idCard: '310115198808083333', phone: '13911112224', type: 'GROUP', groupName: '阿里巴巴' },
  // Tencent Group
  { id: 'p5', checkupNo: 'TN2023001', name: '孙七', idCard: '440301199509094444', phone: '15800000005', type: 'GROUP', groupName: '腾讯' },
  { id: 'p8', checkupNo: 'TN2023002', name: '周杰', idCard: '440301199110105555', phone: '15800000006', type: 'GROUP', groupName: '腾讯' },
  // ByteDance Group
  { id: 'p9', checkupNo: 'BD2023001', name: '林小婉', idCard: '110101199912126666', phone: '18822223333', type: 'GROUP', groupName: '字节跳动' },
  { id: 'p10', checkupNo: 'BD2023002', name: '郑毅', idCard: '110101199401017777', phone: '18822223334', type: 'GROUP', groupName: '字节跳动' },
  { id: 'p11', checkupNo: 'BD2023003', name: '吴磊', idCard: '110101199602028888', phone: '18822223335', type: 'GROUP', groupName: '字节跳动' },
  { id: 'p12', checkupNo: 'BD2023004', name: '冯志强', idCard: '110101198204049999', phone: '18822223336', type: 'GROUP', groupName: '字节跳动' },
  // Meituan Group
  { id: 'p13', checkupNo: 'MT2023001', name: '高明', idCard: '320102198905051010', phone: '17755556666', type: 'GROUP', groupName: '美团' },
  { id: 'p14', checkupNo: 'MT2023002', name: '徐悦', idCard: '320102199306062020', phone: '17755556667', type: 'GROUP', groupName: '美团' },
];

export const INITIAL_ORDERS: SettlementOrder[] = [
  // Existing Orders
  {
    id: 'ORD-101',
    patientId: 'p1',
    items: [MOCK_ITEMS[0], MOCK_ITEMS[1], MOCK_ITEMS[5]],
    totalAmount: 165,
    status: PaymentStatus.PENDING,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'ORD-102',
    patientId: 'p2',
    items: [MOCK_ITEMS[2], MOCK_ITEMS[3]],
    totalAmount: 315,
    status: PaymentStatus.PENDING,
    createdAt: new Date().toISOString(),
  },
  // Alibaba Pending
  {
    id: 'ORD-AL01',
    patientId: 'p3',
    items: [MOCK_ITEMS[0], MOCK_ITEMS[1], MOCK_ITEMS[2], MOCK_ITEMS[3], MOCK_ITEMS[4]],
    totalAmount: 730,
    status: PaymentStatus.PENDING,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'ORD-AL02',
    patientId: 'p6',
    items: [MOCK_ITEMS[0], MOCK_ITEMS[2], MOCK_ITEMS[5]],
    totalAmount: 245,
    status: PaymentStatus.PENDING,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'ORD-AL03',
    patientId: 'p7',
    items: [MOCK_ITEMS[1], MOCK_ITEMS[3], MOCK_ITEMS[4]],
    totalAmount: 505,
    status: PaymentStatus.PENDING,
    createdAt: new Date().toISOString(),
  },
  // Tencent Pending
  {
    id: 'ORD-TN01',
    patientId: 'p5',
    items: [MOCK_ITEMS[6], MOCK_ITEMS[7]],
    totalAmount: 560,
    status: PaymentStatus.PENDING,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'ORD-TN02',
    patientId: 'p8',
    items: [MOCK_ITEMS[0], MOCK_ITEMS[6]],
    totalAmount: 445,
    status: PaymentStatus.PENDING,
    createdAt: new Date().toISOString(),
  },
  // ByteDance Pending
  { id: 'ORD-BD01', patientId: 'p9', items: [MOCK_ITEMS[0], MOCK_ITEMS[5]], totalAmount: 65, status: PaymentStatus.PENDING, createdAt: new Date().toISOString() },
  { id: 'ORD-BD02', patientId: 'p10', items: [MOCK_ITEMS[0], MOCK_ITEMS[1], MOCK_ITEMS[2]], totalAmount: 325, status: PaymentStatus.PENDING, createdAt: new Date().toISOString() },
  { id: 'ORD-BD03', patientId: 'p11', items: [MOCK_ITEMS[3], MOCK_ITEMS[4]], totalAmount: 405, status: PaymentStatus.PENDING, createdAt: new Date().toISOString() },
  { id: 'ORD-BD04', patientId: 'p12', items: [MOCK_ITEMS[6], MOCK_ITEMS[7]], totalAmount: 560, status: PaymentStatus.PENDING, createdAt: new Date().toISOString() },
  // Meituan Pending
  { id: 'ORD-MT01', patientId: 'p13', items: [MOCK_ITEMS[2], MOCK_ITEMS[4]], totalAmount: 450, status: PaymentStatus.PENDING, createdAt: new Date().toISOString() },
  { id: 'ORD-MT02', patientId: 'p14', items: [MOCK_ITEMS[0], MOCK_ITEMS[3]], totalAmount: 180, status: PaymentStatus.PENDING, createdAt: new Date().toISOString() },
  
  // Historical Paid Order
  {
    id: 'ORD-HIST-01',
    patientId: 'p1',
    items: MOCK_ITEMS.slice(0, 3),
    totalAmount: 325,
    status: PaymentStatus.PAID,
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    paymentMethod: 'WECHAT' as any,
    invoiceStatus: 'ISSUED',
  }
];
