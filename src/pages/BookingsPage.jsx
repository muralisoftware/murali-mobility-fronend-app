import React, { useState } from 'react';
import DataTable from '../DataTable';

export default function BookingsPage({
  bookings,
  customers,
  vehicles,
  drivers,
  fetchData,
  showToast
}) {
  const [viewMode, setViewMode] = useState('list'); // 'list', 'edit', 'add', 'assign', 'start-trip', 'end-trip', 'payment'
  const [selectedBooking, setSelectedBooking] = useState(null);

  // Forms local states
  const [bookingForm, setBookingForm] = useState({
    customer_id: '',
    booking_type: 'Local',
    trip_type: 'One-way',
    pickup_location: '',
    drop_location: '',
    pickup_time: new Date(Date.now() + 3600000).toISOString().substring(0, 16),
  });

  const [editForm, setEditForm] = useState({
    id: '',
    customer_id: '',
    booking_type: 'Local',
    trip_type: 'One-way',
    pickup_location: '',
    drop_location: '',
    pickup_time: '',
  });

  const [assignForm, setAssignForm] = useState({
    vehicle_id: '',
    driver_id: '',
  });

  const [startTripForm, setStartTripForm] = useState({
    start_meter: '',
  });

  const [endTripForm, setEndTripForm] = useState({
    end_meter: '',
  });

  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    payment_method: 'UPI',
    transaction_id: '',
  });

  const handleEditClick = (b) => {
    setSelectedBooking(b);
    setEditForm({
      id: b.id,
      customer_id: b.customer_id,
      booking_type: b.booking_type,
      trip_type: b.trip_type,
      pickup_location: b.pickup_location,
      drop_location: b.drop_location,
      pickup_time: new Date(b.pickup_time).toISOString().substring(0, 16),
    });
    setViewMode('edit');
  };

  const handleAddClick = () => {
    setBookingForm({
      customer_id: '',
      booking_type: 'Local',
      trip_type: 'One-way',
      pickup_location: '',
      drop_location: '',
      pickup_time: new Date(Date.now() + 3600000).toISOString().substring(0, 16),
    });
    setViewMode('add');
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...bookingForm,
        customer_id: parseInt(bookingForm.customer_id),
        pickup_time: new Date(bookingForm.pickup_time).toISOString(),
      };
      const res = await fetch('/api/v1/travel/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        showToast("Booking created successfully!");
        setViewMode('list');
        fetchData();
      } else {
        const err = await res.json();
        showToast(err.detail || "Error creating booking", "error");
      }
    } catch (err) {
      showToast("Error connecting to server", "error");
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...editForm,
        customer_id: parseInt(editForm.customer_id),
        pickup_time: new Date(editForm.pickup_time).toISOString(),
      };
      const res = await fetch(`/api/v1/travel/bookings/${editForm.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        showToast("Booking updated successfully!");
        setViewMode('list');
        fetchData();
      } else {
        const err = await res.json();
        showToast(err.detail || "Error updating booking", "error");
      }
    } catch (err) {
      showToast("Error connecting to server", "error");
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/v1/travel/bookings/${selectedBooking.id}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicle_id: parseInt(assignForm.vehicle_id),
          driver_id: parseInt(assignForm.driver_id),
        }),
      });
      if (res.ok) {
        showToast("Driver and Vehicle assigned successfully!");
        setViewMode('list');
        fetchData();
      } else {
        const err = await res.json();
        showToast(err.detail || "Failed to assign resources", "error");
      }
    } catch (err) {
      showToast("Error connecting to server", "error");
    }
  };

  const handleStartTripSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/v1/travel/bookings/${selectedBooking.id}/start-trip`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          booking_id: selectedBooking.id,
          start_meter: parseFloat(startTripForm.start_meter),
        }),
      });
      if (res.ok) {
        showToast("Trip started! Driver is en route.");
        setViewMode('list');
        fetchData();
      } else {
        const err = await res.json();
        showToast(err.detail || "Failed to start trip", "error");
      }
    } catch (err) {
      showToast("Error starting trip", "error");
    }
  };

  const handleEndTripSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/v1/travel/bookings/${selectedBooking.id}/end-trip`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          end_meter: parseFloat(endTripForm.end_meter),
        }),
      });
      if (res.ok) {
        showToast("Trip completed! Invoice generated.");
        setViewMode('list');
        fetchData();
      } else {
        const err = await res.json();
        showToast(err.detail || "Failed to complete trip", "error");
      }
    } catch (err) {
      showToast("Error ending trip", "error");
    }
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/travel/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          booking_id: selectedBooking.id,
          amount: parseFloat(paymentForm.amount),
          payment_method: paymentForm.payment_method,
          transaction_id: paymentForm.transaction_id || `TXN-WEB-${Math.floor(Math.random() * 900000 + 100000)}`,
        }),
      });
      if (res.ok) {
        showToast("Payment recorded successfully!");
        setViewMode('list');
        fetchData();
      } else {
        const err = await res.json();
        showToast(err.detail || "Payment failed", "error");
      }
    } catch (err) {
      showToast("Error recording payment", "error");
    }
  };

  const bookingCols = [
    { header: 'ID', accessor: 'id' },
    { header: 'Customer', accessor: 'customer.name', render: (b) => (
      <div>
        <strong>{b.customer?.name}</strong>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{b.customer?.phone}</div>
      </div>
    )},
    { header: 'Package', accessor: 'booking_type' },
    { header: 'Trip Type', accessor: 'trip_type' },
    { header: 'Pickup Location', accessor: 'pickup_location' },
    { header: 'Drop Location', accessor: 'drop_location' },
    { header: 'Pickup Time', accessor: 'pickup_time', render: (b) => new Date(b.pickup_time).toLocaleString() },
    { header: 'Status', accessor: 'status', render: (b) => (
      <span className={`status-badge ${b.status.toLowerCase().replace(' ', '-')}`}>{b.status}</span>
    )},
    { header: 'Actions', accessor: 'actions', sortable: false, render: (b) => (
      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
        <button 
          className="btn btn-sm btn-secondary" 
          onClick={(e) => { e.stopPropagation(); handleEditClick(b); }}
        >
          📝 Edit/View
        </button>
        {b.status === 'Requested' && (
          <button 
            className="btn btn-sm btn-primary"
            onClick={(e) => { 
              e.stopPropagation(); 
              setSelectedBooking(b); 
              setAssignForm({ vehicle_id: '', driver_id: '' });
              setViewMode('assign'); 
            }}
          >
            Assign
          </button>
        )}
        {b.status === 'Assigned' && (
          <button 
            className="btn btn-sm btn-yellow"
            onClick={(e) => { 
              e.stopPropagation(); 
              setSelectedBooking(b); 
              setStartTripForm({ start_meter: '' });
              setViewMode('start-trip'); 
            }}
          >
            Start
          </button>
        )}
        {b.status === 'Active' && (
          <button 
            className="btn btn-sm btn-success"
            onClick={(e) => { 
              e.stopPropagation(); 
              setSelectedBooking(b); 
              setEndTripForm({ end_meter: '' });
              setViewMode('end-trip'); 
            }}
          >
            Complete
          </button>
        )}
        {b.status === 'Completed' && b.invoices.length > 0 && b.invoices[0].status === 'Unpaid' && (
          <button 
            className="btn btn-sm btn-blue"
            onClick={(e) => { 
              e.stopPropagation(); 
              setSelectedBooking(b); 
              setPaymentForm({ amount: b.invoices[0].total_payable.toString(), payment_method: 'UPI', transaction_id: '' });
              setViewMode('payment'); 
            }}
          >
            Pay Bill
          </button>
        )}
        {b.status === 'Completed' && b.invoices.length > 0 && b.invoices[0].status === 'Paid' && (
          <span style={{ fontSize: '0.82rem', color: 'var(--success)', fontWeight: '600', alignSelf: 'center', paddingLeft: '0.25rem' }}>Paid ✓</span>
        )}
      </div>
    )}
  ];

  if (viewMode === 'edit') {
    return (
      <div className="tab-pane">
        <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <button onClick={() => setViewMode('list')} className="btn btn-secondary">
            ← Back to Booking Logs
          </button>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Booking Ref: #{editForm.id}</span>
        </div>

        <div className="glass-card" style={{ maxWidth: '600px', margin: '0 auto', padding: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--card-border)', paddingBottom: '1rem' }}>
            <span style={{ fontSize: '2rem' }}>📅</span>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--text-main)' }}>Modify Trip Reservation</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Change trip routes, times, packages, or riders</p>
            </div>
          </div>

          <form onSubmit={handleEditSubmit}>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Select Rider Profile</label>
              <select 
                value={editForm.customer_id}
                onChange={e => setEditForm({ ...editForm, customer_id: e.target.value })}
                required
              >
                <option value="">-- Choose Customer --</option>
                {customers.map(c => (
                  <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group">
                <label>Booking Package</label>
                <select 
                  value={editForm.booking_type}
                  onChange={e => setEditForm({ ...editForm, booking_type: e.target.value })}
                >
                  <option value="Local">Local (8h/80km)</option>
                  <option value="Airport Pickup">Airport Pickup</option>
                  <option value="Airport Drop">Airport Drop</option>
                  <option value="Outstation">Outstation Trip</option>
                </select>
              </div>
              <div className="form-group">
                <label>Trip Type</label>
                <select 
                  value={editForm.trip_type}
                  onChange={e => setEditForm({ ...editForm, trip_type: e.target.value })}
                >
                  <option value="One-way">One-way</option>
                  <option value="Round Trip">Round Trip</option>
                </select>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Pickup Location Address</label>
              <input 
                type="text" 
                value={editForm.pickup_location}
                onChange={e => setEditForm({ ...editForm, pickup_location: e.target.value })}
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Drop Location Address</label>
              <input 
                type="text" 
                value={editForm.drop_location}
                onChange={e => setEditForm({ ...editForm, drop_location: e.target.value })}
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label>Pickup Date & Scheduled Time</label>
              <input 
                type="datetime-local" 
                value={editForm.pickup_time}
                onChange={e => setEditForm({ ...editForm, pickup_time: e.target.value })}
                required
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
              <button type="button" onClick={() => setViewMode('list')} className="btn btn-secondary" style={{ flex: 1 }}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                Save Booking Details
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (viewMode === 'add') {
    return (
      <div className="tab-pane">
        <div style={{ marginBottom: '1.5rem' }}>
          <button onClick={() => setViewMode('list')} className="btn btn-secondary">
            ← Back to Booking Logs
          </button>
        </div>

        <div className="glass-card" style={{ maxWidth: '600px', margin: '0 auto', padding: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--card-border)', paddingBottom: '1rem' }}>
            <span style={{ fontSize: '2rem' }}>➕</span>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--text-main)' }}>Create Trip Booking</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Reserve a new mobility trip manually</p>
            </div>
          </div>

          <form onSubmit={handleCreateSubmit}>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Select Rider Profile</label>
              <select 
                value={bookingForm.customer_id}
                onChange={e => setBookingForm({ ...bookingForm, customer_id: e.target.value })}
                required
              >
                <option value="">-- Choose Customer --</option>
                {customers.map(c => (
                  <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group">
                <label>Booking Package</label>
                <select 
                  value={bookingForm.booking_type}
                  onChange={e => setBookingForm({ ...bookingForm, booking_type: e.target.value })}
                >
                  <option value="Local">Local (8h/80km)</option>
                  <option value="Airport Pickup">Airport Pickup</option>
                  <option value="Airport Drop">Airport Drop</option>
                  <option value="Outstation">Outstation Trip</option>
                </select>
              </div>
              <div className="form-group">
                <label>Trip Type</label>
                <select 
                  value={bookingForm.trip_type}
                  onChange={e => setBookingForm({ ...bookingForm, trip_type: e.target.value })}
                >
                  <option value="One-way">One-way</option>
                  <option value="Round Trip">Round Trip</option>
                </select>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Pickup Location Address</label>
              <input 
                type="text" 
                value={bookingForm.pickup_location}
                onChange={e => setBookingForm({ ...bookingForm, pickup_location: e.target.value })}
                placeholder="e.g. Airport Terminal 2"
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Drop Location Address</label>
              <input 
                type="text" 
                value={bookingForm.drop_location}
                onChange={e => setBookingForm({ ...bookingForm, drop_location: e.target.value })}
                placeholder="e.g. OMR IT Corridor"
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label>Pickup Date & Scheduled Time</label>
              <input 
                type="datetime-local" 
                value={bookingForm.pickup_time}
                onChange={e => setBookingForm({ ...bookingForm, pickup_time: e.target.value })}
                required
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
              <button type="button" onClick={() => setViewMode('list')} className="btn btn-secondary" style={{ flex: 1 }}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                Book Reservation
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (viewMode === 'assign') {
    return (
      <div className="tab-pane">
        <div style={{ marginBottom: '1.5rem' }}>
          <button onClick={() => setViewMode('list')} className="btn btn-secondary">
            ← Back to Booking Logs
          </button>
        </div>

        <div className="glass-card" style={{ maxWidth: '600px', margin: '0 auto', padding: '2rem' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '0.5rem', color: 'var(--text-main)' }}>Assign Dispatch Resources</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            Trip: {selectedBooking?.pickup_location} ➔ {selectedBooking?.drop_location}
          </p>

          <form onSubmit={handleAssignSubmit}>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Select Available Vehicle</label>
              <select 
                value={assignForm.vehicle_id}
                onChange={e => setAssignForm({ ...assignForm, vehicle_id: e.target.value })}
                required
              >
                <option value="">-- Choose Vehicle --</option>
                {vehicles.filter(v => v.status === 'Available').map(v => (
                  <option key={v.id} value={v.id}>{v.model} [{v.vehicle_no}] ({v.type})</option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label>Select Available Driver</label>
              <select 
                value={assignForm.driver_id}
                onChange={e => setAssignForm({ ...assignForm, driver_id: e.target.value })}
                required
              >
                <option value="">-- Choose Driver --</option>
                {drivers.filter(d => d.availability).map(d => (
                  <option key={d.id} value={d.id}>{d.name} ({d.phone})</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
              <button type="button" onClick={() => setViewMode('list')} className="btn btn-secondary" style={{ flex: 1 }}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                Assign & Dispatch
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (viewMode === 'start-trip') {
    return (
      <div className="tab-pane">
        <div style={{ marginBottom: '1.5rem' }}>
          <button onClick={() => setViewMode('list')} className="btn btn-secondary">
            ← Back to Booking Logs
          </button>
        </div>

        <div className="glass-card" style={{ maxWidth: '600px', margin: '0 auto', padding: '2rem' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '1.5rem', color: 'var(--text-main)' }}>Start Odometer Reading</h3>

          <form onSubmit={handleStartTripSubmit}>
            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label>Starting Odometer Value (KM)</label>
              <input 
                type="number" 
                step="any"
                value={startTripForm.start_meter}
                onChange={e => setStartTripForm({ ...startTripForm, start_meter: e.target.value })}
                placeholder="e.g. 24890.5"
                required
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
              <button type="button" onClick={() => setViewMode('list')} className="btn btn-secondary" style={{ flex: 1 }}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                Start Trip
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (viewMode === 'end-trip') {
    return (
      <div className="tab-pane">
        <div style={{ marginBottom: '1.5rem' }}>
          <button onClick={() => setViewMode('list')} className="btn btn-secondary">
            ← Back to Booking Logs
          </button>
        </div>

        <div className="glass-card" style={{ maxWidth: '600px', margin: '0 auto', padding: '2rem' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '1.5rem', color: 'var(--text-main)' }}>End Odometer Reading</h3>

          <form onSubmit={handleEndTripSubmit}>
            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label>Ending Odometer Value (KM)</label>
              <input 
                type="number" 
                step="any"
                value={endTripForm.end_meter}
                onChange={e => setEndTripForm({ ...endTripForm, end_meter: e.target.value })}
                placeholder="e.g. 25010.2"
                required
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
              <button type="button" onClick={() => setViewMode('list')} className="btn btn-secondary" style={{ flex: 1 }}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                Complete Trip & Invoice
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (viewMode === 'payment') {
    return (
      <div className="tab-pane">
        <div style={{ marginBottom: '1.5rem' }}>
          <button onClick={() => setViewMode('list')} className="btn btn-secondary">
            ← Back to Booking Logs
          </button>
        </div>

        <div className="glass-card" style={{ maxWidth: '600px', margin: '0 auto', padding: '2rem' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '0.5rem', color: 'var(--text-main)' }}>Receive Payment</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            Invoice total: ₹{parseFloat(selectedBooking?.invoices?.[0]?.total_payable || 0).toFixed(2)}
          </p>

          <form onSubmit={handlePaymentSubmit}>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Amount (₹)</label>
              <input 
                type="number" 
                step="any"
                value={paymentForm.amount}
                onChange={e => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Payment Method</label>
              <select 
                value={paymentForm.payment_method}
                onChange={e => setPaymentForm({ ...paymentForm, payment_method: e.target.value })}
              >
                <option value="UPI">UPI / GPay</option>
                <option value="Cash">Cash Handover</option>
                <option value="Razorpay">Razorpay Checkout</option>
                <option value="Card">Credit/Debit Card</option>
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label>Transaction ID / Reference</label>
              <input 
                type="text" 
                value={paymentForm.transaction_id}
                onChange={e => setPaymentForm({ ...paymentForm, transaction_id: e.target.value })}
                placeholder="TXN983274298"
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
              <button type="button" onClick={() => setViewMode('list')} className="btn btn-secondary" style={{ flex: 1 }}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                Confirm Payment
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="tab-pane">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
          💡 <strong>Tip:</strong> You can edit booking paths or change resources directly from this panel using full screens.
        </p>
        <button className="btn btn-primary" onClick={handleAddClick}>
          + Create Booking
        </button>
      </div>

      <div className="glass-card table-card">
        <DataTable 
          data={bookings} 
          columns={bookingCols} 
          searchPlaceholder="Search trip locations, customers, status..."
          initialSort={{ key: 'id', direction: 'desc' }}
        />
      </div>
    </div>
  );
}
