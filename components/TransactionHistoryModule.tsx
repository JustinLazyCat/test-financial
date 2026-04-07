
import React, { useState } from 'react';
import { TransactionHistory, SettlementOrder } from '../types';

interface TransactionHistoryModuleProps {
  transactions: TransactionHistory[];
  orders: SettlementOrder[];
  onPrintRequest: (txn: TransactionHistory) => void;
}

const TransactionHistoryModule: React.FC<TransactionHistoryModuleProps> = ({ transactions, orders, onPrintRequest }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = transactions.filter(t => 
    t.patientName.toLowerCase().includes(searchTerm.toLowerCase()) || 
    t.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.orderId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (t.invoiceId && t.invoiceId.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full">
      <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
        <div className="flex items-center gap-4 flex-1 max-w-md">
          <div className="relative w-full">
            <input 
              type="text"
              placeholder="搜索流水号 / 姓名 / 发票号"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
            />
            <svg className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-sm">
          <thead className="text-slate-500 bg-slate-50 sticky top-0 z-10 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 text-left font-bold">时间</th>
              <th className="px-4 py-3 text-left font-bold">流水/发票</th>
              <th className="px-4 py-3 text-left font-bold">类型</th>
              <th className="px-4 py-3 text-left font-bold">体检方</th>
              <th className="px-4 py-3 text-right font-bold">金额</th>
              <th className="px-4 py-3 text-center font-bold">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map(txn => {
              const linkedOrder = orders.find(o => o.transactionId === txn.id || o.id === txn.orderId);
              const displayInvoiceId = linkedOrder?.invoiceStatus === 'ISSUED' ? linkedOrder.invoiceId : null;

              return (
                <tr key={txn.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-4 text-slate-500 whitespace-nowrap text-xs">
                    {new Date(txn.timestamp).toLocaleString()}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-col">
                      <span className="font-mono text-[10px] text-slate-400">TXN: {txn.id.slice(-8)}</span>
                      {displayInvoiceId && (
                        <span className="font-mono text-[11px] font-bold text-indigo-600">INV: {displayInvoiceId}</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    {txn.type === 'PAYMENT' && <span className="text-[10px] bg-emerald-100 text-emerald-700 font-black px-2 py-1 rounded">收款</span>}
                    {txn.type === 'REFUND' && <span className="text-[10px] bg-red-100 text-red-700 font-black px-2 py-1 rounded">冲红</span>}
                    {txn.type === 'CORRECTION' && <span className="text-[10px] bg-blue-100 text-blue-700 font-black px-2 py-1 rounded">蓝补</span>}
                  </td>
                  <td className="px-4 py-4 font-bold text-slate-800">{txn.patientName}</td>
                  <td className={`px-4 py-4 text-right font-black ${txn.amount < 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                    {txn.amount < 0 ? '-' : '+'} ¥{Math.abs(txn.amount).toFixed(2)}
                  </td>
                  <td className="px-4 py-4 text-center">
                    <button 
                      onClick={() => onPrintRequest(txn)}
                      className="text-indigo-600 font-bold hover:underline text-xs"
                    >
                      补打凭证
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TransactionHistoryModule;
