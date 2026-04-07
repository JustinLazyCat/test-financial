
import React, { useState, useMemo } from 'react';
import { SettlementOrder, PaymentStatus, Patient, PaymentMethod, TransactionHistory } from '../types';
import { MOCK_PATIENTS } from '../constants';

interface RefundModuleProps {
  orders: SettlementOrder[];
  onRefund: (orders: SettlementOrder[], txns: TransactionHistory[]) => void;
  onSelectOrder: (order: SettlementOrder | null) => void;
}

const RefundModule: React.FC<RefundModuleProps> = ({ orders, onRefund, onSelectOrder }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTxnId, setSelectedTxnId] = useState<string | null>(null);
  const [itemsToRefund, setItemsToRefund] = useState<Set<string>>(new Set());
  const [hoveredPersonItems, setHoveredPersonItems] = useState<{name: string, items: any[]} | null>(null);
  const [popoverPos, setPopoverPos] = useState({ x: 0, y: 0 });

  const paidTransactions = useMemo(() => {
    const txMap = new Map<string, SettlementOrder[]>();
    orders.forEach(o => {
      if (o.transactionId && (o.status === PaymentStatus.PAID || o.status === PaymentStatus.PARTIALLY_REFUNDED)) {
        const existing = txMap.get(o.transactionId) || [];
        txMap.set(o.transactionId, [...existing, o]);
      }
    });
    return Array.from(txMap.entries());
  }, [orders]);

  const filteredTxns = paidTransactions.filter(([txId, groupOrders]) => {
    const patient = MOCK_PATIENTS.find(p => p.id === groupOrders[0].patientId);
    const term = searchTerm.toLowerCase();
    const isGroup = patient?.type === 'GROUP';
    const payerName = isGroup ? patient?.groupName : patient?.name;
    return payerName?.toLowerCase().includes(term) || txId.toLowerCase().includes(term);
  });

  const activeTxnOrders = selectedTxnId ? paidTransactions.find(([id]) => id === selectedTxnId)?.[1] || [] : [];
  const isGroupTxn = activeTxnOrders.length > 0 && MOCK_PATIENTS.find(p => p.id === activeTxnOrders[0].patientId)?.type === 'GROUP';
  const groupName = isGroupTxn ? MOCK_PATIENTS.find(p => p.id === activeTxnOrders[0].patientId)?.groupName : null;

  const groupProjectSummary = useMemo(() => {
    if (!isGroupTxn) return [];
    const summary = new Map<string, { name: string, count: number, price: number }>();
    activeTxnOrders.forEach(o => {
      o.items.forEach(i => {
        const existing = summary.get(i.name) || { name: i.name, count: 0, price: i.discountPrice };
        summary.set(i.name, { ...existing, count: existing.count + 1 });
      });
    });
    return Array.from(summary.values());
  }, [activeTxnOrders, isGroupTxn]);

  const toggleItemForRefund = (itemId: string) => {
    if (isGroupTxn) return;
    const newSet = new Set(itemsToRefund);
    if (newSet.has(itemId)) newSet.delete(itemId);
    else newSet.add(itemId);
    setItemsToRefund(newSet);
  };

  const executeRefund = () => {
    if (activeTxnOrders.length === 0) return;

    const timestamp = new Date().toISOString();
    const originalPaidTotal = activeTxnOrders.reduce((s, o) => s + o.totalAmount, 0);
    
    const refundAmountTotal = isGroupTxn 
      ? originalPaidTotal 
      : Array.from(itemsToRefund).reduce<number>((sum, id) => {
          const item = activeTxnOrders.flatMap(o => o.items).find(i => i.id === id);
          return sum + (item?.discountPrice || 0);
        }, 0);
        
    const newAmountTotal = originalPaidTotal - refundAmountTotal;

    const redTxn: TransactionHistory = {
      id: `TXN-RED-${Math.random().toString(36).substring(7).toUpperCase()}`,
      orderId: selectedTxnId!,
      patientName: groupName ? `${groupName} (团体整体退费)` : (MOCK_PATIENTS.find(p => p.id === activeTxnOrders[0].patientId)?.name || '未知'),
      amount: -originalPaidTotal,
      type: 'REFUND',
      method: activeTxnOrders[0].paymentMethod || PaymentMethod.CASH,
      timestamp: timestamp,
      operator: '王晓梅'
    };

    const blueTxn: TransactionHistory = {
      id: `TXN-BLUE-${Math.random().toString(36).substring(7).toUpperCase()}`,
      orderId: selectedTxnId!,
      patientName: groupName ? `${groupName} (团体退费后重结)` : (MOCK_PATIENTS.find(p => p.id === activeTxnOrders[0].patientId)?.name || '未知'),
      amount: newAmountTotal,
      type: 'CORRECTION',
      method: activeTxnOrders[0].paymentMethod || PaymentMethod.CASH,
      timestamp: timestamp,
      operator: '王晓梅'
    };

    const updatedOrders = orders.map(o => {
      if (o.transactionId === selectedTxnId) {
        const orderAllRefunded = isGroupTxn || o.items.every(i => itemsToRefund.has(i.id) || i.refunded);
        return {
          ...o,
          status: orderAllRefunded ? PaymentStatus.REFUNDED : PaymentStatus.PARTIALLY_REFUNDED,
          items: o.items.map(i => (isGroupTxn || itemsToRefund.has(i.id)) ? { ...i, refunded: true } : i),
          transactionId: blueTxn.id,
          totalAmount: isGroupTxn ? 0 : o.items.filter(i => !itemsToRefund.has(i.id) && !i.refunded).reduce((s, i) => s + i.discountPrice, 0),
          invoiceStatus: 'VOIDED' as any
        };
      }
      return o;
    });

    onRefund(updatedOrders, [redTxn, blueTxn]);
    setSelectedTxnId(null);
    setItemsToRefund(new Set());
  };

  const handlePersonHover = (e: React.MouseEvent, order: SettlementOrder) => {
    const patient = MOCK_PATIENTS.find(p => p.id === order.patientId);
    setHoveredPersonItems({
      name: patient?.name || '',
      items: order.items
    });
    setPopoverPos({ x: e.clientX + 10, y: e.clientY });
  };

  return (
    <div className="h-full flex gap-6 relative">
      <div className="w-80 flex flex-col bg-white rounded-xl border border-slate-200 shadow-sm shrink-0">
        <div className="p-4 border-b border-slate-100">
          <h2 className="font-bold text-slate-800 mb-3 text-sm">统一结算流水查询</h2>
          <div className="relative">
            <input 
              type="text"
              placeholder="搜索单位名 / 姓名 / 交易ID"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-100 border-none rounded-lg text-xs outline-none focus:ring-2 focus:ring-red-500/20"
            />
            <svg className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </div>
        </div>
        <div className="flex-1 overflow-auto divide-y divide-slate-50">
          {filteredTxns.map(([txId, groupOrders]) => {
            const patient = MOCK_PATIENTS.find(p => p.id === groupOrders[0].patientId);
            const isGroup = patient?.type === 'GROUP';
            const total = groupOrders.reduce((s, o) => s + o.totalAmount, 0);
            return (
              <div 
                key={txId}
                onClick={() => { setSelectedTxnId(txId); setItemsToRefund(new Set()); }}
                className={`p-4 cursor-pointer hover:bg-slate-50 transition-colors ${selectedTxnId === txId ? 'bg-red-50 border-l-4 border-red-600' : 'border-l-4 border-transparent'}`}
              >
                <div className="flex justify-between items-center mb-1">
                  <span className="font-bold text-slate-900 text-sm">{isGroup ? patient?.groupName : patient?.name}</span>
                  <span className="text-red-600 font-bold text-sm">¥{total.toFixed(2)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase ${isGroup ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200 text-slate-600'}`}>
                    {isGroup ? 'Group' : 'Indiv'}
                  </span>
                  <span className="text-[9px] text-slate-400 font-mono">#{txId.slice(-8)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex-1 flex flex-col bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {selectedTxnId ? (
          <div className="flex flex-col h-full">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-slate-800 flex items-center gap-2">
                  <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 15v-1a4 4 0 00-4-4H8m0 0l3 3m-3-3l3-3m9 14V5a2 2 0 00-2-2H6a2 2 0 00-2 2v16l4-2 4 2 4-2 4 2z" /></svg>
                  红冲蓝补：{isGroupTxn ? '团体冲红明细' : '个人分项退费'}
                </h2>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Transaction Ref: {selectedTxnId}</p>
              </div>
              {isGroupTxn && (
                <div className="px-3 py-1 bg-red-100 text-red-700 text-[9px] font-black rounded-full border border-red-200 flex items-center gap-2">
                  整体全额退费模式
                </div>
              )}
            </div>

            <div className="flex-1 overflow-auto">
              {isGroupTxn ? (
                <div className="flex h-full divide-x divide-slate-100">
                  <div className="w-1/3 flex flex-col bg-slate-50/30">
                    <div className="p-3 bg-slate-100 text-[10px] font-black text-slate-500 uppercase tracking-widest sticky top-0 z-10">
                      人员统计 (Hover查明细)
                    </div>
                    <div className="p-3 space-y-2">
                      {activeTxnOrders.map(o => {
                        const p = MOCK_PATIENTS.find(pt => pt.id === o.patientId);
                        return (
                          <div 
                            key={o.id} 
                            onMouseEnter={(e) => handlePersonHover(e, o)}
                            onMouseLeave={() => setHoveredPersonItems(null)}
                            className="bg-white p-2.5 rounded-lg border border-slate-200 shadow-sm flex items-center justify-between transition-all hover:border-red-400 cursor-default"
                          >
                            <div>
                              <p className="font-bold text-slate-800 text-xs">{p?.name}</p>
                              <p className="text-[9px] text-slate-400 font-mono">{p?.checkupNo}</p>
                            </div>
                            <span className="text-[9px] font-black text-red-600 bg-red-50 px-2 py-0.5 rounded">¥{o.totalAmount.toFixed(2)}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex-1 flex flex-col">
                    <div className="p-3 bg-slate-100 text-[10px] font-black text-slate-500 uppercase tracking-widest sticky top-0 z-10">
                      项目汇总统计
                    </div>
                    <table className="w-full text-xs">
                      <thead className="bg-white border-b border-slate-100 text-[9px] text-slate-400 font-black tracking-widest uppercase">
                        <tr>
                          <th className="px-6 py-4 text-left">项目名称</th>
                          <th className="px-4 py-4 text-center">人次</th>
                          <th className="px-6 py-4 text-right">分项合计</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {/* Corrected fixed syntax error on line 345: replaced misplaced </thead> with proper closing map and map-body logic */}
                        {groupProjectSummary.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="px-6 py-4 font-bold text-slate-700">{item.name}</td>
                            <td className="px-4 py-4 text-center">
                              <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded font-black text-[9px]">x{item.count}</span>
                            </td>
                            <td className="px-6 py-4 text-right font-black text-slate-900 font-mono">¥{(item.price * item.count).toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <table className="w-full text-xs">
                  <thead className="bg-white border-b border-slate-100 text-slate-400 uppercase font-black tracking-widest sticky top-0 z-10">
                    <tr>
                      <th className="px-6 py-4 text-left">参检人/体检明细</th>
                      <th className="px-4 py-4 text-right">金额</th>
                      <th className="px-6 py-4 text-center">退费勾选</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {activeTxnOrders.map(order => (
                      <React.Fragment key={order.id}>
                        {order.items.map(item => (
                          <tr key={item.id} className={`${item.refunded ? 'opacity-40 italic' : ''} transition-colors group`}>
                            <td className="px-6 py-3.5 text-slate-700 font-medium">
                              {item.name}
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-900">¥{item.discountPrice.toFixed(2)}</td>
                            <td className="px-6 py-3.5 text-center">
                              {item.refunded ? (
                                <span className="text-[10px] text-slate-400 uppercase font-black">已退费</span>
                              ) : (
                                <input 
                                  type="checkbox"
                                  checked={itemsToRefund.has(item.id)}
                                  onChange={() => toggleItemForRefund(item.id)}
                                  className="w-5 h-5 rounded text-red-600 focus:ring-red-500"
                                />
                              )}
                            </td>
                          </tr>
                        ))}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="p-4 bg-slate-900 border-t border-slate-800 shadow-2xl shrink-0">
               <div className="flex justify-between items-center gap-6">
                 <div className="flex gap-8 items-center">
                   <div className="flex flex-col">
                     <p className="text-slate-500 text-[9px] font-black uppercase tracking-widest mb-0.5">退费对象</p>
                     <p className="font-black text-sm text-white truncate max-w-[120px]">{groupName || MOCK_PATIENTS.find(p => p.id === activeTxnOrders[0].patientId)?.name}</p>
                   </div>
                   <div className="h-8 w-px bg-slate-800"></div>
                   <div className="flex flex-col">
                      <p className="text-slate-500 text-[9px] font-black uppercase tracking-widest mb-0.5">红冲总额 (冲红金额)</p>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-red-500 font-bold text-xs">¥</span>
                        <span className="text-3xl font-black text-red-500 font-mono tracking-tighter">
                          {isGroupTxn 
                            ? activeTxnOrders.reduce((s, o) => s + o.totalAmount, 0).toFixed(2)
                            : Array.from(itemsToRefund).reduce<number>((s, id) => s + (activeTxnOrders.flatMap(o => o.items).find(i => i.id === id)?.discountPrice || 0), 0).toFixed(2)
                          }
                        </span>
                      </div>
                   </div>
                 </div>
                 
                 <button 
                  onClick={executeRefund}
                  disabled={!isGroupTxn && itemsToRefund.size === 0}
                  className="flex-1 max-w-[240px] py-3 bg-red-600 hover:bg-red-500 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-xl font-black text-lg shadow-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                 >
                   <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M16 15v-1a4 4 0 00-4-4H8m0 0l3 3m-3-3l3-3m9 14V5a2 2 0 00-2-2H6a2 2 0 00-2 2v16l4-2 4 2 4-2 4 2z" /></svg>
                   执行退费红冲
                 </button>
               </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-12 text-center bg-slate-50/30">
            <h3 className="font-black text-slate-800 text-xl mb-2">请选择待退费流水</h3>
            <p className="text-sm">点击左侧列表中的支付记录进行处理</p>
          </div>
        )}
      </div>

      {/* Floating Detail Popover */}
      {hoveredPersonItems && (
        <div 
          className="fixed z-[999] bg-slate-800 text-white rounded-xl shadow-2xl p-4 border border-slate-700 w-64 animate-in fade-in zoom-in-95 pointer-events-none"
          style={{ left: popoverPos.x, top: popoverPos.y - 10, transform: 'translateY(-100%)' }}
        >
          <p className="text-[10px] font-black text-red-400 uppercase tracking-widest mb-2 border-b border-slate-700 pb-1">
            {hoveredPersonItems.name} 的项目明细
          </p>
          <div className="space-y-1.5">
            {hoveredPersonItems.items.map(item => (
              <div key={item.id} className={`flex justify-between text-[11px] items-center ${item.refunded ? 'text-slate-500 line-through' : ''}`}>
                <span className="truncate pr-4 text-slate-300">· {item.name}</span>
                <span className="font-mono font-bold">¥{item.discountPrice.toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 pt-2 border-t border-slate-700 flex justify-between items-center">
            <span className="text-[9px] font-bold text-slate-500">分项小计</span>
            <span className="text-xs font-black text-red-400">¥{hoveredPersonItems.items.reduce((s,i) => s + i.discountPrice, 0).toFixed(2)}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default RefundModule;
