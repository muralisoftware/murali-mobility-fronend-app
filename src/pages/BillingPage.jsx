import React from 'react';
import DataTable from '../DataTable';

export default function BillingPage({
  bookings,
  triggerInvoiceDownload
}) {
  const billingData = bookings.filter(b => b.invoices.length > 0);

  const invoiceCols = [
    { header: 'Invoice Number', accessor: 'invoices.0.invoice_no', render: (b) => <strong>{b.invoices[0]?.invoice_no}</strong> },
    { header: 'Booking Ref', accessor: 'id', render: (b) => `#${b.id} (${b.booking_type})` },
    { header: 'Subtotal Base', accessor: 'invoices.0.total_amount', render: (b) => `₹${b.invoices[0]?.total_amount.toFixed(2)}` },
    { header: 'GST (5%)', accessor: 'invoices.0.tax_amount', render: (b) => `₹${b.invoices[0]?.tax_amount.toFixed(2)}` },
    { header: 'Tolls/Parking', accessor: 'invoices.0.toll_charge', render: (b) => `₹${(b.invoices[0]?.toll_charge + b.invoices[0]?.parking_charge).toFixed(2)}` },
    { header: 'Grand Total', accessor: 'invoices.0.total_payable', render: (b) => <strong>₹{b.invoices[0]?.total_payable.toFixed(2)}</strong> },
    { header: 'Date Billing', accessor: 'invoices.0.created_at', render: (b) => new Date(b.invoices[0]?.created_at).toLocaleDateString() },
    { header: 'Invoice Status', accessor: 'invoices.0.status', render: (b) => (
      <span className={`status-badge ${b.invoices[0]?.status.toLowerCase()}`}>{b.invoices[0]?.status}</span>
    )},
    { header: 'Invoice File', accessor: 'download', sortable: false, render: (b) => (
      <button 
        className="btn btn-sm btn-secondary" 
        onClick={() => triggerInvoiceDownload(b.invoices[0], b)}
        style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}
      >
        📄 Download PDF
      </button>
    )}
  ];

  return (
    <div className="tab-pane">
      <div style={{ marginBottom: '1.25rem' }}>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          💡 <strong>GST Tax Billing:</strong> All generated system invoices are compliant with the standard 5% transport service GST.
        </p>
      </div>

      <div className="glass-card table-card">
        <DataTable 
          data={billingData} 
          columns={invoiceCols} 
          searchPlaceholder="Search invoice numbers, booking reference..."
        />
      </div>
    </div>
  );
}
