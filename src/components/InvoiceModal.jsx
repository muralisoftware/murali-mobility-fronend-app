import React from 'react';

export default function InvoiceModal({ selectedDownloadInvoice, onClose }) {
  if (!selectedDownloadInvoice) return null;
  const { invoice, booking } = selectedDownloadInvoice;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      backgroundColor: 'rgba(0,0,0,0.85)',
      zIndex: 9999,
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '1rem',
      overflowY: 'auto'
    }} className="print-modal-container">
      <div style={{
        backgroundColor: 'white',
        color: '#1e293b',
        width: '100%',
        maxWidth: '650px',
        padding: '2.5rem',
        borderRadius: '12px',
        boxShadow: '0 25px 50px rgba(0,0,0,0.25)',
        position: 'relative'
      }} id="printable-invoice-body">
        <button 
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '1rem',
            right: '1.25rem',
            background: 'none',
            color: '#64748b',
            fontSize: '1.5rem',
            border: 'none',
            fontWeight: 'bold',
            cursor: 'pointer'
          }}
          className="no-print"
        >
          &times;
        </button>

        {/* Invoice Design */}
        <div style={{ textAlign: 'center', borderBottom: '2px solid #e2e8f0', paddingBottom: '1.5rem', marginBottom: '1.5rem' }}>
          <h2 style={{ fontWeight: '800', color: '#1e3a8a', fontSize: '1.75rem' }}>MURALI MOBILITY TAXI & TRAVELS</h2>
          <p style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '0.25rem' }}>GST Tax Invoice Receipt</p>
          <p style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Chennai Corporate HQ, India</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
          <div>
            <p style={{ textTransform: 'uppercase', fontSize: '0.75rem', fontWeight: 'bold', color: '#94a3b8', marginBottom: '0.25rem' }}>Invoice Details</p>
            <strong>Invoice No:</strong> {invoice.invoice_no}<br/>
            <strong>Date Issued:</strong> {new Date(invoice.created_at).toLocaleString()}<br/>
            <strong>Billing Status:</strong> <span style={{ color: invoice.status === 'Paid' ? '#10b981' : '#ef4444', fontWeight: 'bold' }}>{invoice.status}</span>
          </div>
          <div>
            <p style={{ textTransform: 'uppercase', fontSize: '0.75rem', fontWeight: 'bold', color: '#94a3b8', marginBottom: '0.25rem' }}>Customer Details</p>
            <strong>Rider Name:</strong> {booking.customer?.name}<br/>
            <strong>Phone Number:</strong> {booking.customer?.phone}<br/>
            <strong>Email Address:</strong> {booking.customer?.email}
          </div>
        </div>

        <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '1rem', marginBottom: '1.5rem', fontSize: '0.88rem', backgroundColor: '#f8fafc' }}>
          <p style={{ fontWeight: 'bold', color: '#1e3a8a', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem', marginBottom: '0.5rem' }}>Trip Logistics Summary</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
            <div><strong>Booking ID:</strong> #{booking.id}</div>
            <div><strong>Package booked:</strong> {booking.booking_type}</div>
            <div><strong>From:</strong> {booking.pickup_location}</div>
            <div><strong>To:</strong> {booking.drop_location}</div>
            <div><strong>Odometer Readings:</strong> {booking.trips?.[0]?.start_meter || '0'} KM - {booking.trips?.[0]?.end_meter || '0'} KM</div>
            <div><strong>Vehicle details:</strong> {booking.vehicle?.model} [{booking.vehicle?.vehicle_no}]</div>
          </div>
        </div>

        {/* Bill breakdown table */}
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #e2e8f0', textAlign: 'left', fontWeight: 'bold', color: '#475569' }}>
              <th style={{ padding: '0.5rem 0' }}>Item Description</th>
              <th style={{ padding: '0.5rem 0', textAlign: 'right' }}>Amount (INR)</th>
            </tr>
          </thead>
          <tbody>
            <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
              <td style={{ padding: '0.6rem 0' }}>Base Subtotal Fare</td>
              <td style={{ padding: '0.6rem 0', textAlign: 'right' }}>₹{invoice.total_amount.toFixed(2)}</td>
            </tr>
            {invoice.extra_km_charge > 0 && (
              <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ padding: '0.6rem 0' }}>Additional distance traveled (Overage KMs)</td>
                <td style={{ padding: '0.6rem 0', textAlign: 'right' }}>₹{invoice.extra_km_charge.toFixed(2)}</td>
              </tr>
            )}
            {invoice.extra_hour_charge > 0 && (
              <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ padding: '0.6rem 0' }}>Additional duration hours (Overage hours)</td>
                <td style={{ padding: '0.6rem 0', textAlign: 'right' }}>₹{invoice.extra_hour_charge.toFixed(2)}</td>
              </tr>
            )}
            <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
              <td style={{ padding: '0.6rem 0' }}>Tolls & Airport Parking surcharge</td>
              <td style={{ padding: '0.6rem 0', textAlign: 'right' }}>₹{(invoice.toll_charge + invoice.parking_charge).toFixed(2)}</td>
            </tr>
            <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
              <td style={{ padding: '0.6rem 0', color: '#64748b' }}>GST Surtax (5%)</td>
              <td style={{ padding: '0.6rem 0', textAlign: 'right', color: '#64748b' }}>₹{invoice.tax_amount.toFixed(2)}</td>
            </tr>
            <tr style={{ fontSize: '1.1rem', fontWeight: 'bold' }}>
              <td style={{ padding: '0.75rem 0', color: '#1e3a8a' }}>Grand Total Payable</td>
              <td style={{ padding: '0.75rem 0', textAlign: 'right', color: '#1e3a8a' }}>₹{invoice.total_payable.toFixed(2)}</td>
            </tr>
          </tbody>
        </table>

        {/* PAID/UNPAID Stamp watermark */}
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          border: invoice.status === 'Paid' ? '3px solid #10b981' : '3px solid #ef4444',
          color: invoice.status === 'Paid' ? '#10b981' : '#ef4444',
          borderRadius: '8px',
          padding: '0.5rem 1rem',
          fontWeight: '900',
          fontSize: '1.5rem',
          textTransform: 'uppercase',
          width: 'fit-content',
          margin: '0 auto 1.5rem auto',
          transform: 'rotate(-5deg)',
          opacity: 0.8
        }}>
          {invoice.status === 'Paid' ? '★ Paid - Fully Discharged ★' : '⚠ Payment Outstanding ⚠'}
        </div>

        <div style={{ textAlign: 'center', color: '#94a3b8', fontSize: '0.8rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
          Thank you for riding with Murali Mobility Taxi & Travels services! If you have any query, contact ops@muralimobility.com.
        </div>

        {/* Print control actions */}
        <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', justifyContent: 'flex-end' }} className="no-print">
          <button 
            onClick={onClose}
            style={{
              padding: '0.6rem 1.25rem',
              backgroundColor: '#e2e8f0',
              color: '#475569',
              borderRadius: '6px',
              fontWeight: '600'
            }}
          >
            Close
          </button>
          <button 
            onClick={() => window.print()}
            style={{
              padding: '0.6rem 1.25rem',
              backgroundColor: '#1e3a8a',
              color: 'white',
              borderRadius: '6px',
              fontWeight: '600'
            }}
          >
            🖨️ Print / Save PDF
          </button>
        </div>
      </div>
    </div>
  );
}
