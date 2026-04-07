
import React from 'react';
import { PaymentStatus } from '../types';

interface CustomerDisplayProps {
  data: {
    orderNo: string;
    name: string;
    idCard: string;
    items: any[];
    total: number;
    status: PaymentStatus;
    isGroup?: boolean;
  } | null;
}

const CustomerDisplay: React.FC<CustomerDisplayProps> = ({ data }) => {
  return (
    <div className="bg-slate-900 text-white rounded-3xl border-4 border-slate-800 shadow-2xl overflow-hidden flex flex-col h-[500px] w-full relative font-sans">
      {/* Background Subtle Elements */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 blur-[80px] rounded-full pointer-events-none -mr-32 -mt-32"></div>
      <div className="absolute bottom-0 left-0 w-48 h-48 bg-emerald-500/5 blur-[60px] rounded-full pointer-events-none -ml-24 -mb-24"></div>

      {/* Terminal Header */}
      <div className="p-3 bg-indigo-600 flex items-center justify-between relative z-10 shrink-0">
        <div className="flex items-center gap-2">
           <svg className="w-4 h-4 text-indigo-100" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
           <span className="text-[9px] font-black tracking-widest uppercase text-white/90">智能结算交互终端</span>
        </div>
        <div className="flex items-center gap-2">
           <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></div>
           <span className="text-[9px] text-emerald-200 font-bold">服务终端就绪</span>
        </div>
      </div>

      {data ? (
        <div className="flex-1 flex flex-col relative z-10 overflow-hidden">
          {/* Order Identity Info */}
          <div className="p-4 bg-slate-800/50 border-b border-slate-700 shrink-0">
            <div className="flex justify-between items-start mb-2">
              <div>
                <p className="text-[8px] text-slate-500 font-black uppercase tracking-widest mb-0.5">结算单号</p>
                <p className="text-[10px] font-mono font-bold text-indigo-400">{data.orderNo}</p>
              </div>
              <div className={`px-2 py-0.5 rounded-full border text-[8px] font-black tracking-wider ${data.status === PaymentStatus.PAID ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-amber-500/10 border-amber-500/30 text-amber-400'}`}>
                {data.status === PaymentStatus.PAID ? '已支付' : '待付款'}
              </div>
            </div>

            <div className="space-y-1">
              <div>
                <p className="text-[8px] text-slate-500 font-black uppercase tracking-widest mb-0.5">{data.isGroup ? '结算单位' : '体检姓名'}</p>
                <h2 className="text-xl font-black tracking-tight text-white truncate">
                  {data.name}
                </h2>
              </div>
              <div>
                <p className="text-[8px] text-slate-500 font-black uppercase tracking-widest mb-0.5">{data.isGroup ? '代码' : '身份证号'}</p>
                <p className="text-xs font-mono font-bold text-slate-300">
                  {data.idCard.length > 10 ? `${data.idCard.slice(0, 6)}**********${data.idCard.slice(-4)}` : data.idCard}
                </p>
              </div>
            </div>
          </div>

          {/* Payment Hub - Scrollable area */}
          <div className="flex-1 overflow-auto p-4 flex flex-col items-center justify-center min-h-[160px]">
            <div className="relative group mb-4">
              <div className={`absolute -inset-4 rounded-[2rem] blur-xl opacity-20 transition-all duration-700 ${data.status === PaymentStatus.PAID ? 'bg-emerald-500' : 'bg-indigo-500 animate-pulse'}`}></div>
              <div className="w-32 h-32 bg-white p-2 rounded-2xl shadow-xl relative overflow-hidden flex items-center justify-center">
                {data.status === PaymentStatus.PAID ? (
                  <div className="flex flex-col items-center justify-center text-emerald-600">
                    <svg className="w-16 h-16 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
                    <span className="font-black text-[10px] uppercase tracking-widest">SUCCESS</span>
                  </div>
                ) : (
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=MOCK_PAYMENT_${data.total}&color=1e1b4b`} 
                    alt="Payment QR" 
                    className="w-full h-full"
                  />
                )}
              </div>
            </div>
            {!data.status.includes('PAID') && (
              <p className="text-slate-400 text-[9px] font-black uppercase tracking-[0.2em] text-center">请扫描二维码支付</p>
            )}
          </div>

          {/* Footer Billing Summary */}
          <div className="p-4 bg-slate-900 border-t border-slate-800 shrink-0">
            <div className="flex justify-between items-end">
              <div>
                <p className="text-slate-500 text-[9px] font-black uppercase tracking-widest mb-0.5">应缴合计</p>
                <div className="flex items-baseline gap-1">
                  <span className="text-sm font-medium text-indigo-500">¥</span>
                  <span className="text-3xl font-black text-white tracking-tighter font-mono">
                    {data.total.toFixed(2)}
                  </span>
                </div>
              </div>
              <div className="text-right pb-1">
                <span className="text-[9px] bg-indigo-900/50 text-indigo-400 font-black px-2 py-1 rounded-lg border border-indigo-500/20">
                  {data.items.length} 项
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Default Welcome Screen */
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-20 h-20 rounded-2xl bg-slate-800 flex items-center justify-center mb-6 border border-slate-700">
             <svg className="w-10 h-10 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
          </div>
          <h3 className="text-2xl font-black text-white tracking-tight mb-2">欢迎光临<br/>体检中心</h3>
          <p className="text-slate-400 text-xs font-medium leading-relaxed">
            请配合窗口导诊人员核对信息
          </p>
          <div className="mt-8 flex flex-col items-center gap-2">
            <div className="flex gap-1">
              <div className="w-1 h-1 rounded-full bg-indigo-600 animate-bounce"></div>
              <div className="w-1 h-1 rounded-full bg-indigo-600 animate-bounce delay-150"></div>
              <div className="w-1 h-1 rounded-full bg-indigo-600 animate-bounce delay-300"></div>
            </div>
            <p className="text-[8px] text-slate-600 font-black uppercase tracking-[0.3em]">待机中</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerDisplay;
