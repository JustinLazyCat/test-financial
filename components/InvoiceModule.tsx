import React, { useState, useMemo } from 'react';
import { SettlementOrder, PaymentStatus, PrintJob } from '../types';
import { MOCK_PATIENTS } from '../constants';

interface InvoiceModuleProps {
  orders: SettlementOrder[];
  onOrdersChange: (orders: SettlementOrder[]) => void;
  onPrintRequest: (job: PrintJob) => void;
}

const InvoiceModule: React.FC<InvoiceModuleProps> = ({ orders, onOrdersChange, onPrintRequest }) => {
  const [activeTab, setActiveTab] = useState<'ISSUED' | 'NOT_ISSUED' | 'VOIDED'>('NOT_ISSUED');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTxnId, setSelectedTxnId] = useState<string | null>(null);
  const [invoiceType, setInvoiceType] = useState<'INDIVIDUAL' | 'COMPANY'>('INDIVIDUAL');
  const [taxId, setTaxId] = useState('');
  const [companyHeader, setCompanyHeader] = useState('');

  // 对流水进行分组，方便以“交易”为单位管理发票
  const txns = useMemo(() => {
    const txMap = new Map<string, SettlementOrder[]>();
    orders.forEach(o => {
      // 只有具有流水号且已支付或部分退费的订单才有资格参与发票管理
      if (o.transactionId && (o.status === PaymentStatus.PAID || o.status === PaymentStatus.PARTIALLY_REFUNDED)) {
        const existing = txMap.get(o.transactionId) || [];
        txMap.set(o.transactionId, [...existing, o]);
      }
    });
    return Array.from(txMap.entries());
  }, [orders]);

  // 根据当前选项卡过滤交易
  const filteredTxns = txns.filter(([_, groupOrders]) => {
    const firstOrder = groupOrders[0];
    if (activeTab === 'ISSUED') return firstOrder.invoiceStatus === 'ISSUED';
    if (activeTab === 'VOIDED') return firstOrder.invoiceStatus === 'VOIDED';
    // 待开票：既不是已开也不是已作废
    return firstOrder.invoiceStatus !== 'ISSUED' && firstOrder.invoiceStatus !== 'VOIDED';
  });

  const handleOpenModal = (txId: string, groupOrders: SettlementOrder[]) => {
    setSelectedTxnId(txId);
    const patient = MOCK_PATIENTS.find(p => p.id === groupOrders[0].patientId);
    if (patient?.type === 'GROUP') {
      setInvoiceType('COMPANY');
      setCompanyHeader(patient.groupName || '');
    } else {
      setInvoiceType('INDIVIDUAL');
      setCompanyHeader(patient?.name || '');
    }
    setIsModalOpen(true);
  };

  /**
   * 修复后的作废发票功能
   * 增加严格的确认交互和事件拦截，确保逻辑能够正确触发
   */
  const handleVoidInvoice = (e: React.MouseEvent, txId: string) => {
    // 显式阻止默认行为和事件冒泡，防止表格行点击等潜在冲突
    e.preventDefault();
    e.stopPropagation();

    // 查找目标发票信息用于提示
    const targetGroup = txns.find(([id]) => id === txId)?.[1];
    if (!targetGroup || targetGroup.length === 0) {
      alert('错误：未能找到对应的交易记录，无法作废。');
      return;
    }

    const firstOrder = targetGroup[0];
    const invoiceNo = firstOrder.invoiceId || '未知票号';

    // 严谨的确认提示
    const confirmMessage = `【重要：发票作废确认】\n\n` +
                           `您确定要作废电子发票：${invoiceNo} 吗？\n\n` +
                           `注意事项：\n` +
                           `1. 作废后该发票将失效，无法再作为财务报销凭证。\n` +
                           `2. 电子发票平台将同步该票据的作废状态。\n` +
                           `3. 此操作不可撤销。\n\n` +
                           `确认执行作废操作？`;

    if (window.confirm(confirmMessage)) {
      console.log(`正在作废交易流水: ${txId}, 发票号: ${invoiceNo}`);

      const updatedOrders = orders.map(o => {
        if (o.transactionId === txId) {
          return { 
            ...o, 
            invoiceStatus: 'VOIDED' as const,
          };
        }
        return o;
      });
      
      // 更新全局订单状态
      onOrdersChange(updatedOrders);
      
      // 视觉反馈：成功后跳转到作废记录选项卡
      setTimeout(() => {
        setActiveTab('VOIDED');
      }, 300);
    }
  };

  const handleGenerateInvoice = () => {
    if (!selectedTxnId) return;
    const currentOrders = txns.find(([id]) => id === selectedTxnId)?.[1] || [];
    const newInvoiceId = `INV-${Math.floor(Math.random() * 90000000 + 10000000)}`;
    
    const updatedOrders = orders.map(o => {
      if (o.transactionId === selectedTxnId) {
        return {
          ...o,
          invoiceStatus: 'ISSUED' as const,
          invoiceId: newInvoiceId
        };
      }
      return o;
    });
    
    onOrdersChange(updatedOrders);
    setIsModalOpen(false);
    
    const patient = MOCK_PATIENTS.find(p => p.id === currentOrders[0].patientId);
    if (patient) {
      const aggregateOrder: SettlementOrder = {
        ...currentOrders[0],
        items: currentOrders.flatMap(o => o.items.filter(i => !i.refunded)),
        totalAmount: currentOrders.reduce((s, o) => s + o.totalAmount, 0),
        invoiceStatus: 'ISSUED' as const,
        invoiceId: newInvoiceId
      };
      onPrintRequest({ type: 'INVOICE', order: aggregateOrder, patient, timestamp: Date.now() });
    }
  };

  const handleRePrint = (groupOrders: SettlementOrder[]) => {
    const patient = MOCK_PATIENTS.find(p => p.id === groupOrders[0].patientId);
    if (patient) {
      const aggregateOrder: SettlementOrder = {
        ...groupOrders[0],
        items: groupOrders.flatMap(o => o.items.filter(i => !i.refunded)),
        totalAmount: groupOrders.reduce((s, o) => s + o.totalAmount, 0),
        invoiceStatus: groupOrders[0].invoiceStatus,
        invoiceId: groupOrders[0].invoiceId
      };
      onPrintRequest({ type: 'INVOICE', order: aggregateOrder, patient, timestamp: Date.now() });
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full">
      {/* 顶部选项卡 */}
      <div className="flex border-b border-slate-100 bg-slate-50">
        <button 
          onClick={() => setActiveTab('NOT_ISSUED')}
          className={`px-8 py-4 font-bold text-sm transition-all border-b-2 ${activeTab === 'NOT_ISSUED' ? 'border-indigo-600 text-indigo-600 bg-white' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
        >
          待开票
        </button>
        <button 
          onClick={() => setActiveTab('ISSUED')}
          className={`px-8 py-4 font-bold text-sm transition-all border-b-2 ${activeTab === 'ISSUED' ? 'border-indigo-600 text-indigo-600 bg-white' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
        >
          已开票
        </button>
        <button 
          onClick={() => setActiveTab('VOIDED')}
          className={`px-8 py-4 font-bold text-sm transition-all border-b-2 ${activeTab === 'VOIDED' ? 'border-red-600 text-red-600 bg-white' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
        >
          作废记录
        </button>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-sm">
          <thead className="text-slate-500 bg-slate-50 border-b border-slate-100 sticky top-0 z-10">
            <tr>
              <th className="px-6 py-4 text-left font-black uppercase tracking-widest text-[10px]">结算日期</th>
              <th className="px-6 py-4 text-left font-black uppercase tracking-widest text-[10px]">体检客户</th>
              <th className="px-6 py-4 text-left font-black uppercase tracking-widest text-[10px]">流水/发票号</th>
              <th className="px-6 py-4 text-right font-black uppercase tracking-widest text-[10px]">开票金额</th>
              <th className="px-6 py-4 text-center font-black uppercase tracking-widest text-[10px]">管理操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredTxns.map(([txId, groupOrders]) => {
              const patient = MOCK_PATIENTS.find(p => p.id === groupOrders[0].patientId);
              const total = groupOrders.reduce((s, o) => s + o.totalAmount, 0);
              const firstOrder = groupOrders[0];
              return (
                <tr key={txId} className="hover:bg-slate-50/50 group transition-colors">
                  <td className="px-6 py-4 text-slate-500">{new Date(firstOrder.createdAt).toLocaleDateString()}</td>
                  <td className="px-6 py-4 font-bold text-slate-900">
                    {patient?.type === 'GROUP' ? patient.groupName : patient?.name}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="text-xs text-slate-400 font-mono">流水: {txId.slice(-8)}</span>
                      {firstOrder.invoiceId && (
                        <span className={`text-xs font-bold font-mono ${firstOrder.invoiceStatus === 'VOIDED' ? 'text-red-400 line-through' : 'text-indigo-600'}`}>
                          发票: {firstOrder.invoiceId}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right font-black text-slate-900">¥{total.toFixed(2)}</td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex items-center justify-center gap-4">
                      {activeTab === 'NOT_ISSUED' && (
                        <button 
                          onClick={() => handleOpenModal(txId, groupOrders)}
                          className="px-4 py-1.5 bg-slate-900 text-white text-[10px] font-black rounded-lg hover:bg-black transition-all shadow-md active:scale-95"
                        >
                          立即开票
                        </button>
                      )}
                      {activeTab === 'ISSUED' && (
                        <>
                          <button 
                            onClick={() => handleRePrint(groupOrders)}
                            className="text-indigo-600 text-xs font-bold hover:text-indigo-800 transition-colors"
                          >
                            补打
                          </button>
                          <button 
                            onClick={(e) => handleVoidInvoice(e, txId)}
                            className="text-red-500 text-xs font-bold hover:text-red-700 transition-all active:scale-90 flex items-center gap-1"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                            作废
                          </button>
                        </>
                      )}
                      {activeTab === 'VOIDED' && (
                        <button 
                          onClick={() => handleOpenModal(txId, groupOrders)}
                          className="px-4 py-1.5 bg-indigo-600 text-white text-[10px] font-black rounded-lg hover:bg-indigo-700 transition-all shadow-md"
                        >
                          重开新票
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {filteredTxns.length === 0 && (
              <tr>
                <td colSpan={5} className="py-24 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center text-slate-200">
                       <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                    </div>
                    <p className="text-slate-400 font-medium">暂无{activeTab === 'ISSUED' ? '已开票' : activeTab === 'VOIDED' ? '作废' : '待开票'}记录</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* 电子发票开具模态框 */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-black text-slate-900">电子发票开具申请</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              <div className="flex bg-slate-100 p-1 rounded-xl">
                <button 
                  onClick={() => setInvoiceType('INDIVIDUAL')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${invoiceType === 'INDIVIDUAL' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}
                >个人/非企业</button>
                <button 
                  onClick={() => setInvoiceType('COMPANY')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${invoiceType === 'COMPANY' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}
                >企业单位</button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">发票抬头名称</label>
                  <input 
                    type="text" 
                    value={companyHeader}
                    onChange={(e) => setCompanyHeader(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                  />
                </div>
                {invoiceType === 'COMPANY' && (
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">纳税人识别号</label>
                    <input 
                      type="text" 
                      placeholder="统一社会信用代码"
                      value={taxId}
                      onChange={(e) => setTaxId(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                    />
                  </div>
                )}
              </div>

              <button 
                onClick={handleGenerateInvoice}
                className="w-full py-4 bg-slate-900 hover:bg-black text-white rounded-xl font-black text-sm shadow-xl transition-all active:scale-[0.98]"
              >
                生成电子发票 (PDF)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InvoiceModule;