
import React, { useEffect } from 'react';
import { PrintJob } from '../types';

interface PrintModalProps {
  job: PrintJob;
  onClose: () => void;
}

const PrintModal: React.FC<PrintModalProps> = ({ job, onClose }) => {
  const { order, patient, transaction, type } = job;

  // Use useEffect to handle potential browser dialog blocking
  const handlePrint = () => {
    // Small timeout ensures the content is fully rendered before dialog opens
    setTimeout(() => {
      window.print();
    }, 100);
  };

  const renderReceipt = () => (
    <div id="print-content" className="bg-white p-6 w-[320px] shadow-sm font-mono text-[11px] leading-relaxed text-slate-900 border border-slate-100 mx-auto">
      <div className="text-center mb-4">
        <h2 className="text-sm font-black mb-1">XX省第二人民医院</h2>
        <p className="text-[10px] font-bold">健康体检收费凭条 (存根)</p>
      </div>
      
      <div className="border-t border-dashed border-slate-300 py-2">
        <p>流水号: {order.id}</p>
        <p>交易号: {transaction?.id || order.transactionId}</p>
        <p>日期: {new Date(transaction?.timestamp || order.createdAt).toLocaleString()}</p>
      </div>

      <div className="border-t border-dashed border-slate-300 py-2">
        <p><span className="font-bold">体检人:</span> {patient.name} ({patient.checkupNo})</p>
        <p><span className="font-bold">手机:</span> {patient.phone}</p>
        {patient.groupName && <p><span className="font-bold">单位:</span> {patient.groupName}</p>}
      </div>

      <div className="border-t border-dashed border-slate-300 py-2">
        <div className="flex justify-between font-bold mb-1">
          <span>检查项目</span>
          <span>金额</span>
        </div>
        <div className="space-y-1">
          {order.items.filter(i => i.selected !== false && !i.refunded).map(item => (
            <div key={item.id} className="flex justify-between">
              <span className="truncate flex-1 pr-2">{item.name}</span>
              <span>{item.discountPrice.toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-dashed border-slate-300 py-2 text-sm font-black">
        <div className="flex justify-between">
          <span>合计应收:</span>
          <span>¥ {(transaction?.amount || order.totalAmount).toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-[10px] text-slate-600 mt-1">
          <span>支付方式:</span>
          <span>{transaction?.method || order.paymentMethod}</span>
        </div>
      </div>

      <div className="mt-4 text-center">
        <div className="w-24 h-24 bg-white p-1 border border-slate-200 inline-block">
          <img 
            src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=INV_QR_${order.id}`} 
            alt="Invoice QR"
            className="w-full h-full grayscale"
          />
        </div>
        <p className="mt-2 text-[10px] text-slate-500 italic">扫码可自主开具/下载电子发票</p>
      </div>

      <div className="mt-6 border-t border-dashed border-slate-300 pt-2 text-[9px] text-slate-400">
        <p>操作员: {transaction?.operator || '王晓梅'}</p>
        <p>地址: 门诊综合楼一楼财务处</p>
        <p className="text-center mt-2">--- 感谢您的配合，祝您健康 ---</p>
      </div>
    </div>
  );

  const renderRefundSlip = () => (
    <div id="print-content" className="bg-white p-6 w-[320px] shadow-sm font-mono text-[11px] leading-relaxed text-slate-900 border border-red-100 mx-auto">
      <div className="text-center mb-4 text-red-600">
        <h2 className="text-sm font-black mb-1">XX省第二人民医院</h2>
        <p className="text-[10px] font-bold">【退费凭证】</p>
      </div>
      
      <div className="border-t border-dashed border-red-200 py-2">
        <p>原订单: {order.id}</p>
        <p>退费流水: {transaction?.id}</p>
        <p>日期: {new Date().toLocaleString()}</p>
      </div>

      <div className="border-t border-dashed border-red-200 py-2">
        <p className="font-bold">体检人: {patient.name}</p>
        <p className="text-[10px] text-red-500 font-bold uppercase mt-1">作废原结算金额: ¥ {Math.abs(order.totalAmount + (transaction?.amount || 0)).toFixed(2)}</p>
      </div>

      <div className="border-t border-dashed border-red-200 py-2">
        <p className="font-bold mb-1">退检项目:</p>
        {order.items.filter(i => i.refunded).map(item => (
          <div key={item.id} className="flex justify-between text-red-600">
            <span>- {item.name}</span>
            <span>{item.discountPrice.toFixed(2)}</span>
          </div>
        ))}
      </div>

      <div className="border-t-2 border-slate-900 my-4 pt-2">
        <div className="flex justify-between text-lg font-black">
          <span>应退金额:</span>
          <span className="text-red-600">¥ {Math.abs(transaction?.amount || 0).toFixed(2)}</span>
        </div>
      </div>

      <p className="text-[9px] text-slate-400 mt-4 text-center italic">
        * 请凭此凭据办理财务原路退回手续<br/>
        操作员: {transaction?.operator}
      </p>
    </div>
  );

  const renderInvoice = () => (
    <div id="print-content" className="bg-white p-8 w-[800px] shadow-lg text-slate-900 font-serif relative overflow-hidden border border-slate-200 mx-auto">
      {/* Red Stamp Overlay */}
      <div className="absolute top-2/3 right-12 w-32 h-32 border-4 border-red-500 rounded-full flex items-center justify-center opacity-40 rotate-12 pointer-events-none">
        <div className="text-red-500 font-black text-center text-[10px]">
          XX省第二人民医院<br/>
          收费专用章<br/>
          (电子签章)
        </div>
      </div>

      <div className="text-center mb-8 border-b-2 border-slate-900 pb-4">
        <h1 className="text-2xl font-black text-slate-900 tracking-widest">XX省第二人民医院统一收费票据 (电子)</h1>
        <div className="flex justify-between mt-4 text-xs">
          <span>票据代码: 12000213004</span>
          <span>票据号码: {order.invoiceId}</span>
          <span>日期: {new Date().toLocaleDateString()}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-8 gap-y-4 text-sm mb-6 border-b border-slate-200 pb-6">
        <div className="flex justify-between border-b border-slate-100 py-1">
          <span className="text-slate-500">付款人:</span>
          <span className="font-bold">{patient.name}</span>
        </div>
        <div className="flex justify-between border-b border-slate-100 py-1">
          <span className="text-slate-500">证件号:</span>
          <span className="font-bold">{patient.checkupNo}</span>
        </div>
        <div className="flex justify-between border-b border-slate-100 py-1">
          <span className="text-slate-500">纳税人识别号:</span>
          <span className="font-bold">{patient.type === 'GROUP' ? '91110108MA00XXXXXX' : '/'}</span>
        </div>
        <div className="flex justify-between border-b border-slate-100 py-1">
          <span className="text-slate-500">结算单号:</span>
          <span className="font-bold">{order.id}</span>
        </div>
      </div>

      <table className="w-full text-sm mb-8">
        <thead className="bg-slate-50 border-y border-slate-300">
          <tr>
            <th className="px-4 py-2 text-left">收费项目</th>
            <th className="px-4 py-2 text-center">单位</th>
            <th className="px-4 py-2 text-right">单价</th>
            <th className="px-4 py-2 text-right">金额</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {order.items.filter(i => !i.refunded).map(item => (
            <tr key={item.id}>
              <td className="px-4 py-3">{item.name}</td>
              <td className="px-4 py-3 text-center">次</td>
              <td className="px-4 py-3 text-right">{item.discountPrice.toFixed(2)}</td>
              <td className="px-4 py-3 text-right">{item.discountPrice.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="bg-slate-50 p-6 flex justify-between items-center border border-slate-200">
        <div>
          <span className="text-xs text-slate-500 font-bold mr-2 uppercase tracking-widest">合计金额 (大写):</span>
          <span className="text-sm font-bold">人民币 {numberToChinese(order.totalAmount)}</span>
        </div>
        <div className="text-right">
          <span className="text-xs text-slate-500 font-bold mr-2">合计 (小写):</span>
          <span className="text-2xl font-black">¥ {order.totalAmount.toFixed(2)}</span>
        </div>
      </div>

      <div className="mt-8 text-[10px] text-slate-500 grid grid-cols-3">
        <p>收款单位: XX省第二人民医院</p>
        <p className="text-center">操作员: 王晓梅</p>
        <p className="text-right">备注: 体检结算</p>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-slate-900/80 backdrop-blur-md p-8 overflow-auto">
      <div className="flex gap-4 mb-4 shrink-0 no-print">
        <button 
          onClick={handlePrint}
          className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold shadow-xl hover:bg-indigo-700 transition-all"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
          立即打印 (Print)
        </button>
        <button 
          onClick={onClose}
          className="px-6 py-3 bg-white border border-slate-300 text-slate-700 rounded-xl font-bold hover:bg-slate-50"
        >
          关闭预览
        </button>
      </div>

      <div className="animate-in zoom-in-95 duration-200">
        {type === 'RECEIPT' && renderReceipt()}
        {type === 'REFUND_SLIP' && renderRefundSlip()}
        {type === 'INVOICE' && renderInvoice()}
      </div>
      
      <p className="mt-6 text-slate-400 text-xs font-medium uppercase tracking-widest no-print">打印预览模式</p>
    </div>
  );
};

// Helper for Chinese currency conversion
function numberToChinese(num: number): string {
  const fraction = ['角', '分'];
  const digit = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖'];
  const unit = [['元', '万', '亿'], ['', '拾', '佰', '仟']];
  let s = '';
  for (let i = 0; i < fraction.length; i++) {
    s += (digit[Math.floor(num * 10 * Math.pow(10, i)) % 10] + fraction[i]).replace(/零./, '');
  }
  s = s || '整';
  num = Math.floor(num);
  for (let i = 0; i < unit[0].length && num > 0; i++) {
    let p = '';
    for (let j = 0; j < unit[1].length && num > 0; j++) {
      p = digit[num % 10] + unit[1][j] + p;
      num = Math.floor(num / 10);
    }
    s = p.replace(/(零.)*零$/, '').replace(/^$/, '零') + unit[0][i] + s;
  }
  return s.replace(/(零.)*零元/, '元').replace(/(零.)+/g, '零').replace(/^整$/, '零元整');
}

export default PrintModal;
