
import React, { useState, useEffect, useMemo } from 'react';
import { INITIAL_ORDERS, MOCK_PATIENTS } from './constants';
import { SettlementOrder, PaymentStatus, Patient, TransactionHistory, PrintJob } from './types';
import PaymentModule from './components/PaymentModule';
import RefundModule from './components/RefundModule';
import InvoiceModule from './components/InvoiceModule';
import TransactionHistoryModule from './components/TransactionHistoryModule';
import Sidebar from './components/Sidebar';
import CustomerDisplay from './components/CustomerDisplay';
import PrintModal from './components/PrintModal';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'PAYMENT' | 'REFUND' | 'INVOICE' | 'TRANSACTIONS'>('PAYMENT');
  const [orders, setOrders] = useState<SettlementOrder[]>(INITIAL_ORDERS);
  const [transactions, setTransactions] = useState<TransactionHistory[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<SettlementOrder | null>(null);
  const [showCustomerSim, setShowCustomerSim] = useState(true);
  
  // Printing State
  const [printJob, setPrintJob] = useState<PrintJob | null>(null);

  // Initial mock history
  useEffect(() => {
    const mockHist: TransactionHistory[] = [
      {
        id: 'TXN-H001',
        orderId: 'ORD-HIST-01',
        patientName: '张三',
        amount: 325,
        type: 'PAYMENT',
        method: 'WECHAT' as any,
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        operator: '王晓梅',
        invoiceId: 'INV-12345678'
      }
    ];
    setTransactions(mockHist);
  }, []);

  const currentCustomerData = useMemo(() => {
    if (!selectedOrder) return null;

    if (selectedOrder.patientId === 'GROUP_ENTITY') {
      const groupName = selectedOrder.id.replace('GRP-TEMP-', '');
      return {
        orderNo: 'BATCH-' + groupName,
        name: groupName,
        idCard: '统一社会信用代码 / 团体结算',
        isGroup: true,
        items: selectedOrder.items,
        total: selectedOrder.totalAmount,
        status: selectedOrder.status,
      };
    }

    const patient = MOCK_PATIENTS.find(p => p.id === selectedOrder.patientId);
    return {
      orderNo: selectedOrder.id,
      name: patient?.name || '',
      idCard: patient?.idCard || 'N/A',
      isGroup: patient?.type === 'GROUP',
      items: selectedOrder.items.filter(i => i.selected !== false),
      total: selectedOrder.items
        .filter(i => i.selected !== false)
        .reduce((sum, item) => sum + item.discountPrice, 0),
      status: selectedOrder.status,
    };
  }, [selectedOrder]);

  const handleUpdateOrders = (newOrders: SettlementOrder[], newTxn?: TransactionHistory) => {
    setOrders(newOrders);
    if (newTxn) {
      setTransactions(prev => [newTxn, ...prev]);
      const order = newOrders.find(o => o.transactionId === newTxn.id);
      const patient = MOCK_PATIENTS.find(p => p.id === order?.patientId);
      if (order && patient) {
        handleManualPrint({ 
          type: 'RECEIPT', 
          order, 
          patient, 
          transaction: newTxn, 
          timestamp: Date.now() 
        });
      }
    }
  };

  const handleBulkTransactions = (newOrders: SettlementOrder[], newTxns: TransactionHistory[]) => {
    setOrders(newOrders);
    setTransactions(prev => [...newTxns, ...prev]);
    const blueTxn = newTxns.find(t => t.type === 'CORRECTION');
    const order = newOrders.find(o => o.transactionId === blueTxn?.id);
    const patient = MOCK_PATIENTS.find(p => p.id === order?.patientId);
    if (order && patient) {
      handleManualPrint({ 
        type: 'REFUND_SLIP', 
        order, 
        patient, 
        transaction: blueTxn, 
        timestamp: Date.now() 
      });
    }
  };

  const handleInvoiceChange = (newOrders: SettlementOrder[]) => {
    setOrders(newOrders);
    setTransactions(prev => prev.map(txn => {
      const linkedOrder = newOrders.find(o => o.transactionId === txn.id || o.id === txn.orderId);
      if (linkedOrder) {
        return { 
          ...txn, 
          invoiceId: (linkedOrder.invoiceStatus === 'ISSUED') ? linkedOrder.invoiceId : undefined 
        };
      }
      return txn;
    }));
  };

  const handleManualPrint = (job: PrintJob) => {
    setPrintJob(null);
    setTimeout(() => {
      setPrintJob({ ...job, timestamp: Date.now() });
    }, 50);
  };

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />

      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0">
          <h1 className="text-xl font-semibold text-slate-800">
            {activeTab === 'PAYMENT' && '收费管理'}
            {activeTab === 'REFUND' && '退费管理'}
            {activeTab === 'INVOICE' && '电子发票'}
            {activeTab === 'TRANSACTIONS' && '流水记录'}
          </h1>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setShowCustomerSim(!showCustomerSim)}
              className="text-xs font-medium px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-colors"
            >
              {showCustomerSim ? '隐藏顾客屏' : '显示顾客屏'}
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold">
                OP
              </div>
              <span className="text-sm font-medium text-slate-600">操作员: 王晓梅</span>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-6 relative">
          {activeTab === 'PAYMENT' && (
            <PaymentModule 
              orders={orders} 
              onAction={handleUpdateOrders} 
              onSelectOrder={setSelectedOrder}
            />
          )}
          {activeTab === 'REFUND' && (
            <RefundModule 
              orders={orders} 
              onRefund={handleBulkTransactions}
              onSelectOrder={setSelectedOrder}
            />
          )}
          {activeTab === 'INVOICE' && (
            <InvoiceModule 
              orders={orders} 
              onOrdersChange={handleInvoiceChange}
              onPrintRequest={handleManualPrint}
            />
          )}
          {activeTab === 'TRANSACTIONS' && (
            <TransactionHistoryModule 
              transactions={transactions} 
              orders={orders}
              onPrintRequest={(txn) => {
                const order = orders.find(o => o.transactionId === txn.id || o.id === txn.orderId);
                const patient = MOCK_PATIENTS.find(p => p.id === order?.patientId || p.name === txn.patientName);
                if (order && patient) {
                  handleManualPrint({ 
                    type: txn.type === 'REFUND' ? 'REFUND_SLIP' : 'RECEIPT', 
                    order, 
                    patient, 
                    transaction: txn,
                    timestamp: Date.now()
                  });
                }
              }}
            />
          )}
        </div>
      </main>

      {showCustomerSim && (
        <div className="fixed bottom-6 right-6 w-80 h-auto shadow-2xl z-50 animate-in slide-in-from-right-10 duration-500">
          <CustomerDisplay data={currentCustomerData} />
        </div>
      )}

      {printJob && (
        <PrintModal 
          job={printJob} 
          onClose={() => setPrintJob(null)} 
        />
      )}
    </div>
  );
};

export default App;
