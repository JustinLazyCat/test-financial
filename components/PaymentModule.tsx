
import React, { useState, useEffect, useMemo } from 'react';
import { SettlementOrder, PaymentStatus, Patient, PaymentMethod, TransactionHistory } from '../types';
import { MOCK_PATIENTS } from '../constants';

interface PaymentModuleProps {
  orders: SettlementOrder[];
  onAction: (orders: SettlementOrder[], txn?: TransactionHistory) => void;
  onSelectOrder: (order: SettlementOrder | null) => void;
}

const PaymentModule: React.FC<PaymentModuleProps> = ({ orders, onAction, onSelectOrder }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchType, setSearchType] = useState<'INDIVIDUAL' | 'GROUP'>('INDIVIDUAL');
  const [selectedId, setSelectedId] = useState<string | null>(null); // patientId or groupName
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.WECHAT);
  const [cashReceived, setCashReceived] = useState<string>('');
  const [hoveredPersonItems, setHoveredPersonItems] = useState<{name: string, items: any[]} | null>(null);
  const [popoverPos, setPopoverPos] = useState({ x: 0, y: 0 });
  
  const pendingOrders = useMemo(() => orders.filter(o => o.status === PaymentStatus.PENDING), [orders]);
  
  const availableGroups = useMemo(() => {
    const groups = new Set<string>();
    pendingOrders.forEach(order => {
      const patient = MOCK_PATIENTS.find(p => p.id === order.patientId);
      if (patient?.type === 'GROUP' && patient.groupName) {
        groups.add(patient.groupName);
      }
    });
    return Array.from(groups).sort();
  }, [pendingOrders]);

  const filteredItems = useMemo(() => {
    const term = searchTerm.toLowerCase();
    if (searchType === 'INDIVIDUAL') {
      return pendingOrders.filter(o => {
        const patient = MOCK_PATIENTS.find(p => p.id === o.patientId);
        if (!patient) return false;
        return patient.name.toLowerCase().includes(term) || 
               patient.phone.includes(term) || 
               o.id.toLowerCase().includes(term);
      });
    } else {
      return availableGroups.filter(g => g.toLowerCase().includes(term));
    }
  }, [searchType, searchTerm, pendingOrders, availableGroups]);

  const activeOrders = useMemo(() => {
    if (!selectedId) return [];
    if (searchType === 'INDIVIDUAL') {
      return pendingOrders.filter(o => o.id === selectedId);
    } else {
      return pendingOrders.filter(o => {
        const patient = MOCK_PATIENTS.find(p => p.id === o.patientId);
        return patient?.groupName === selectedId;
      });
    }
  }, [selectedId, searchType, pendingOrders]);

  // 分类统计逻辑 (用于个人收费或团体收费)
  const categorySummary = useMemo(() => {
    const summary = new Map<string, { category: string, count: number, total: number }>();
    
    activeOrders.forEach(o => {
      o.items.forEach(i => {
        // 只有选中的项目才参与分类统计 (如果是团体则全选)
        if (searchType === 'GROUP' || i.selected !== false) {
          const existing = summary.get(i.category) || { category: i.category, count: 0, total: 0 };
          summary.set(i.category, {
            ...existing,
            count: existing.count + 1,
            total: existing.total + i.discountPrice
          });
        }
      });
    });
    
    return Array.from(summary.values()).sort((a, b) => b.total - a.total);
  }, [activeOrders, searchType]);

  const groupProjectSummary = useMemo(() => {
    if (searchType !== 'GROUP') return [];
    const summary = new Map<string, { name: string, count: number, price: number }>();
    activeOrders.forEach(o => {
      o.items.forEach(i => {
        const existing = summary.get(i.name) || { name: i.name, count: 0, price: i.discountPrice };
        summary.set(i.name, { ...existing, count: existing.count + 1 });
      });
    });
    return Array.from(summary.values());
  }, [activeOrders, searchType]);

  useEffect(() => {
    if (searchType === 'GROUP' && selectedId && activeOrders.length > 0) {
      const allItems = activeOrders.flatMap(o => o.items);
      const total = allItems.reduce((s, i) => s + i.discountPrice, 0);
      onSelectOrder({
        id: `GRP-TEMP-${selectedId}`,
        patientId: 'GROUP_ENTITY',
        status: PaymentStatus.PENDING,
        createdAt: new Date().toISOString(),
        items: allItems,
        totalAmount: total
      } as any);
    } else {
      onSelectOrder(activeOrders[0] || null);
    }
  }, [activeOrders, searchType, selectedId, onSelectOrder]);

  const toggleItemSelection = (orderId: string, itemId: string) => {
    if (searchType === 'GROUP') return;
    const updatedOrders = orders.map(o => {
      if (o.id === orderId) {
        return {
          ...o,
          items: o.items.map(i => i.id === itemId ? { ...i, selected: i.selected === false ? true : false } : i)
        };
      }
      return o;
    });
    onAction(updatedOrders);
  };

  const calculateSubtotal = () => {
    if (searchType === 'GROUP') {
      return activeOrders.reduce((total, order) => {
        return total + order.items.reduce((sum, item) => sum + item.discountPrice, 0);
      }, 0);
    }
    return activeOrders.reduce((total, order) => {
      return total + order.items
        .filter(i => i.selected !== false)
        .reduce((sum, item) => sum + item.discountPrice, 0);
    }, 0);
  };

  const handleSettle = () => {
    if (activeOrders.length === 0) return;
    setIsPaymentModalOpen(true);
  };

  const confirmPayment = () => {
    if (activeOrders.length === 0) return;
    const amount = calculateSubtotal();
    const timestamp = new Date().toISOString();
    const batchId = `BATCH-${Math.random().toString(36).substring(7).toUpperCase()}`;

    const updatedOrders = orders.map(o => {
      const activeOrder = activeOrders.find(ao => ao.id === o.id);
      if (activeOrder) {
        return {
          ...o,
          status: PaymentStatus.PAID,
          paymentMethod,
          transactionId: batchId,
          createdAt: timestamp
        };
      }
      return o;
    });

    const txn: TransactionHistory = {
      id: batchId,
      orderId: searchType === 'GROUP' ? `GRP-${selectedId}` : activeOrders[0].id,
      patientName: searchType === 'GROUP' ? `${selectedId} (团体单位)` : MOCK_PATIENTS.find(p => p.id === activeOrders[0].patientId)?.name || '未知',
      amount: amount,
      type: 'PAYMENT',
      method: paymentMethod,
      timestamp: timestamp,
      operator: '王晓梅'
    };
    
    onAction(updatedOrders, txn);
    setIsPaymentModalOpen(false);
    setSelectedId(null);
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
      {/* 左侧搜索列表 */}
      <div className="w-80 flex flex-col bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden shrink-0">
        <div className="p-4 border-b border-slate-100 space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-slate-800 tracking-tight">收费检索定位</h2>
            <div className="flex bg-slate-100 p-1 rounded-lg">
              <button 
                onClick={() => { setSearchType('INDIVIDUAL'); setSelectedId(null); }}
                className={`text-[10px] px-3 py-1 rounded-md font-bold transition-all ${searchType === 'INDIVIDUAL' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}
              >个人</button>
              <button 
                onClick={() => { setSearchType('GROUP'); setSelectedId(null); }}
                className={`text-[10px] px-3 py-1 rounded-md font-bold transition-all ${searchType === 'GROUP' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}
              >团体</button>
            </div>
          </div>
          <div className="relative">
            <input 
              type="text"
              placeholder={searchType === 'INDIVIDUAL' ? "姓名/手机号/体检号" : "搜索单位名称(如:腾讯/阿里)"}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-100 border-none rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all outline-none"
            />
            <svg className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </div>
        </div>
        
        <div className="flex-1 overflow-auto divide-y divide-slate-50">
          {searchType === 'INDIVIDUAL' ? (
            (filteredItems as SettlementOrder[]).map(order => {
              const patient = MOCK_PATIENTS.find(p => p.id === order.patientId);
              return (
                <div 
                  key={order.id}
                  onClick={() => setSelectedId(order.id)}
                  className={`p-4 cursor-pointer hover:bg-slate-50 transition-colors ${selectedId === order.id ? 'bg-indigo-50 border-l-4 border-indigo-600' : 'border-l-4 border-transparent'}`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="font-bold text-slate-900">{patient?.name}</span>
                    <span className="text-xs font-bold text-indigo-600 font-mono">¥{order.totalAmount.toFixed(2)}</span>
                  </div>
                  <div className="text-[10px] text-slate-500 space-y-0.5">
                    <p>{patient?.checkupNo}</p>
                    <p>{patient?.phone}</p>
                  </div>
                </div>
              );
            })
          ) : (
            (filteredItems as string[]).map(groupName => {
              const members = pendingOrders.filter(o => MOCK_PATIENTS.find(p => p.id === o.patientId)?.groupName === groupName);
              const groupTotal = members.reduce((s, m) => s + m.totalAmount, 0);
              return (
                <div 
                  key={groupName}
                  onClick={() => setSelectedId(groupName)}
                  className={`p-4 cursor-pointer hover:bg-slate-50 transition-colors ${selectedId === groupName ? 'bg-indigo-50 border-l-4 border-indigo-600' : 'border-l-4 border-transparent'}`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-slate-900">{groupName}</span>
                    <span className="bg-indigo-600 text-white text-[10px] px-2 py-0.5 rounded font-black">
                      {members.length} 人待结
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-400 italic">待收总额</span>
                    <span className="text-slate-900 font-bold">¥{groupTotal.toFixed(2)}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 右侧收费详情 */}
      <div className="flex-1 flex flex-col bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden min-w-0">
        {activeOrders.length > 0 ? (
          <>
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm ${searchType === 'GROUP' ? 'bg-indigo-600' : 'bg-emerald-500'}`}>
                   {searchType === 'GROUP' ? '团' : '个'}
                </div>
                <div>
                  <h2 className="font-black text-slate-900 leading-tight">
                    {searchType === 'INDIVIDUAL' ? '个人收费明细' : `团体结算: ${selectedId}`}
                  </h2>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                    {searchType === 'INDIVIDUAL' ? `Order: ${activeOrders[0].id}` : `共 ${activeOrders.length} 名参检人员`}
                  </p>
                </div>
              </div>
              {searchType === 'GROUP' && (
                <span className="text-[9px] bg-amber-100 text-amber-700 font-black px-2.5 py-1 rounded-full border border-amber-200">
                  统一结算模式
                </span>
              )}
            </div>
            
            <div className="flex-1 overflow-hidden">
              {searchType === 'INDIVIDUAL' ? (
                <div className="flex h-full divide-x divide-slate-100">
                  {/* 个人收费项目统计 */}
                  <div className="w-3/5 flex flex-col">
                    <div className="p-3 bg-slate-100/50 text-[10px] font-black text-slate-500 uppercase tracking-widest sticky top-0 z-10 border-b border-slate-100">
                      1. 收费项目统计
                    </div>
                    <div className="flex-1 overflow-auto">
                      <table className="w-full text-xs">
                        <thead className="text-slate-400 text-[9px] uppercase font-bold tracking-widest bg-white border-b border-slate-50 sticky top-0 z-20">
                          <tr>
                            <th className="px-4 py-3 text-left w-12">收费</th>
                            <th className="px-2 py-3 text-left">体检项目</th>
                            <th className="px-4 py-3 text-right">标价</th>
                            <th className="px-4 py-3 text-right">折后价</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {activeOrders[0].items.map(item => (
                            <tr key={item.id} className="group hover:bg-indigo-50/30">
                              <td className="px-4 py-3 text-center">
                                <input 
                                  type="checkbox" 
                                  checked={item.selected !== false}
                                  onChange={() => toggleItemSelection(activeOrders[0].id, item.id)}
                                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                                />
                              </td>
                              <td className="px-2 py-3">
                                <p className="font-bold text-slate-700">{item.name}</p>
                                <p className="text-[9px] text-slate-400 uppercase tracking-tighter">{item.category}</p>
                              </td>
                              <td className="px-4 py-3 text-right text-slate-300 line-through font-mono">¥{item.originalPrice.toFixed(2)}</td>
                              <td className="px-4 py-3 text-right font-black text-slate-900 font-mono">
                                {item.selected !== false ? `¥${item.discountPrice.toFixed(2)}` : '¥0.00'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* 个人收费分类统计 */}
                  <div className="flex-1 flex flex-col bg-slate-50/20">
                    <div className="p-3 bg-slate-100/50 text-[10px] font-black text-slate-500 uppercase tracking-widest sticky top-0 z-10 border-b border-slate-100">
                      2. 收费分类统计
                    </div>
                    <div className="p-4 space-y-3">
                      {categorySummary.map((sum, idx) => (
                        <div key={idx} className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                          <div>
                            <p className="text-[10px] text-slate-400 font-bold uppercase mb-0.5">大类名称</p>
                            <p className="font-black text-slate-800 text-sm">{sum.category}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[10px] text-slate-400 font-bold uppercase mb-0.5">共 {sum.count} 项</p>
                            <p className="font-mono font-black text-indigo-600 text-sm">¥{sum.total.toFixed(2)}</p>
                          </div>
                        </div>
                      ))}
                      {categorySummary.length === 0 && (
                        <div className="py-12 text-center text-slate-400 italic text-xs">
                          未勾选任何项目
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                /* 团体收费详情保留原有双面板布局，但分类统计逻辑复用 */
                <div className="flex h-full divide-x divide-slate-100">
                  <div className="w-2/5 flex flex-col bg-slate-50/30">
                    <div className="p-3 bg-slate-100 text-[10px] font-black text-slate-500 uppercase tracking-widest sticky top-0 z-10">
                      参检人员清单 (Hover查明细)
                    </div>
                    <div className="p-4 space-y-2 flex-1 overflow-auto">
                      {activeOrders.map(o => {
                        const p = MOCK_PATIENTS.find(pt => pt.id === o.patientId);
                        return (
                          <div 
                            key={o.id} 
                            onMouseEnter={(e) => handlePersonHover(e, o)}
                            onMouseLeave={() => setHoveredPersonItems(null)}
                            className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm flex items-center justify-between transition-all hover:border-indigo-400 hover:shadow-md cursor-default"
                          >
                            <div>
                              <p className="font-bold text-slate-800 text-xs">{p?.name}</p>
                              <p className="text-[9px] text-slate-400 font-mono">{p?.checkupNo}</p>
                            </div>
                            <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">¥{o.totalAmount.toFixed(2)}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex-1 flex flex-col">
                    <div className="p-3 bg-slate-100 text-[10px] font-black text-slate-500 uppercase tracking-widest sticky top-0 z-10">
                      团体项目/分类汇总
                    </div>
                    <div className="flex-1 overflow-auto">
                       {/* 分类快速汇总区域 */}
                       <div className="p-4 grid grid-cols-2 gap-3 border-b border-slate-100 bg-slate-50/50">
                          {categorySummary.slice(0, 4).map((sum, i) => (
                            <div key={i} className="bg-white px-3 py-2 rounded-lg border border-slate-200 flex justify-between items-center">
                              <span className="text-[10px] font-bold text-slate-500">{sum.category}</span>
                              <span className="text-xs font-black text-slate-900 font-mono">¥{sum.total.toFixed(2)}</span>
                            </div>
                          ))}
                       </div>
                       
                       <table className="w-full text-xs">
                        <thead className="bg-white border-b border-slate-100 text-[9px] text-slate-400 font-black tracking-widest uppercase">
                          <tr>
                            <th className="px-4 py-3 text-left">项目名称</th>
                            <th className="px-4 py-3 text-center">人次</th>
                            <th className="px-4 py-3 text-right">合计</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {groupProjectSummary.map((item, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/50">
                              <td className="px-4 py-3 font-bold text-slate-700">{item.name}</td>
                              <td className="px-4 py-3 text-center">
                                <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded font-black text-[9px]">x{item.count}</span>
                              </td>
                              <td className="px-4 py-3 text-right font-black text-slate-900 font-mono">¥{(item.price * item.count).toFixed(2)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 底部收银操作栏 */}
            <div className="p-4 bg-slate-900 border-t border-slate-800 text-white shadow-2xl shrink-0">
              <div className="flex justify-between items-center gap-6">
                <div className="flex gap-8 items-center">
                  <div className="flex flex-col">
                    <p className="text-slate-500 text-[9px] font-black uppercase tracking-widest mb-0.5">结算主体</p>
                    <p className="font-black text-sm text-white truncate max-w-[120px]">
                      {searchType === 'GROUP' ? selectedId : MOCK_PATIENTS.find(p => p.id === activeOrders[0].patientId)?.name}
                    </p>
                  </div>
                  <div className="h-8 w-px bg-slate-800"></div>
                  <div className="flex flex-col">
                    <p className="text-slate-500 text-[9px] font-black uppercase tracking-widest mb-0.5">
                      {searchType === 'GROUP' ? '应收合计' : '勾选实收'}
                    </p>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-indigo-400 font-bold text-xs">¥</span>
                      <span className="text-3xl font-black tracking-tighter text-indigo-400 font-mono">
                        {calculateSubtotal().toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
                
                <button 
                  onClick={handleSettle}
                  disabled={calculateSubtotal() === 0}
                  className="flex-1 max-w-[240px] py-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-xl font-black text-lg transition-all flex items-center justify-center gap-2 shadow-xl shadow-indigo-600/10 active:scale-[0.98]"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                  结算收费
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-12 text-center bg-slate-50/40">
            <h3 className="font-black text-slate-800 text-xl mb-2">选择结算主体</h3>
            <p className="text-sm text-slate-500">点击左侧列表中的记录进行结算</p>
          </div>
        )}
      </div>

      {/* 悬浮明细 Popover (团体收费时使用) */}
      {hoveredPersonItems && (
        <div 
          className="fixed z-[999] bg-slate-800 text-white rounded-xl shadow-2xl p-4 border border-slate-700 w-64 animate-in fade-in zoom-in-95 pointer-events-none"
          style={{ left: popoverPos.x, top: popoverPos.y - 10, transform: 'translateY(-100%)' }}
        >
          <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-2 border-b border-slate-700 pb-1">
            {hoveredPersonItems.name} 的项目明细
          </p>
          <div className="space-y-1.5">
            {hoveredPersonItems.items.map(item => (
              <div key={item.id} className="flex justify-between text-[11px] items-center">
                <span className="truncate pr-4 text-slate-300">· {item.name}</span>
                <span className="font-mono font-bold">¥{item.discountPrice.toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 pt-2 border-t border-slate-700 flex justify-between items-center">
            <span className="text-[9px] font-bold text-slate-500">小计</span>
            <span className="text-xs font-black text-indigo-400">¥{hoveredPersonItems.items.reduce((s,i) => s + i.discountPrice, 0).toFixed(2)}</span>
          </div>
        </div>
      )}

      {/* 收银台模态框 */}
      {isPaymentModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-md">
          <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/80">
              <h3 className="text-xl font-black text-slate-900">医疗收费结算收银台</h3>
              <button onClick={() => setIsPaymentModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-2">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            
            <div className="p-10">
              <div className="text-center mb-10">
                <div className="text-slate-400 text-xs mb-3 uppercase tracking-widest font-black">Final Payment Amount</div>
                <div className="text-7xl font-black text-slate-900 tracking-tighter font-mono">
                   <span className="text-3xl font-normal text-slate-300 mr-2">¥</span>
                   {calculateSubtotal().toFixed(2)}
                </div>
                <div className="inline-block px-4 py-2 bg-indigo-50 text-indigo-700 text-xs font-black rounded-full mt-6 border border-indigo-100">
                  {searchType === 'GROUP' ? `团体单位: ${selectedId}` : `体检人: ${MOCK_PATIENTS.find(p => p.id === activeOrders[0].patientId)?.name}`}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-10">
                {[
                  { id: PaymentMethod.WECHAT, label: '微信支付', icon: '🟢' },
                  { id: PaymentMethod.ALIPAY, label: '支付宝支付', icon: '🔵' },
                  { id: PaymentMethod.CASH, label: '现金', icon: '💴' },
                  { id: PaymentMethod.POS, label: '银行卡 POS', icon: '💳' },
                ].map((method) => (
                  <button
                    key={method.id}
                    onClick={() => setPaymentMethod(method.id)}
                    className={`flex items-center gap-4 p-6 rounded-3xl border-2 transition-all ${
                      paymentMethod === method.id ? 'border-indigo-600 bg-indigo-50 shadow-sm' : 'border-slate-100 bg-slate-50'
                    }`}
                  >
                    <span className="text-3xl">{method.icon}</span>
                    <span className="font-black text-slate-800">{method.label}</span>
                  </button>
                ))}
              </div>

              {paymentMethod === PaymentMethod.CASH && (
                <div className="p-8 bg-slate-900 rounded-[2.5rem] mb-10 border border-slate-800">
                  <div className="flex gap-8 items-end">
                    <div className="flex-1">
                      <label className="block text-[10px] font-black text-slate-500 mb-2 uppercase tracking-widest">实收现金</label>
                      <input 
                        type="number" 
                        value={cashReceived}
                        onChange={(e) => setCashReceived(e.target.value)}
                        placeholder="0.00"
                        className="w-full text-4xl font-black bg-transparent text-white border-b-2 border-slate-700 pb-3 outline-none font-mono"
                      />
                    </div>
                    <div className="w-48 text-right">
                      <div className="text-[10px] font-black text-slate-500 mb-2 uppercase tracking-widest">找零</div>
                      <div className="text-4xl font-black text-emerald-400 font-mono">
                        ¥ {(Math.max(0, Number(cashReceived) - calculateSubtotal())).toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <button 
                onClick={confirmPayment}
                className="w-full py-6 bg-slate-900 hover:bg-black text-white rounded-[1.5rem] font-black text-2xl shadow-2xl transition-all flex items-center justify-center gap-3 active:scale-[0.98]"
              >
                确认支付
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentModule;
