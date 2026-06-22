import React from 'react';
import LeafletMap from '../LeafletMap';

export default function CustomerPortal({
  // Global States
  activeTab,
  setActiveTab,
  theme,
  setTheme,
  handleLogout,
  currentUser,
  setCurrentUser,
  bookings,
  vehicles,
  
  // Custom States inside portal
  selectedVehicleClass,
  setSelectedVehicleClass,
  bookingFilterStatus,
  setBookingFilterStatus,
  
  // Forms state
  forms,
  setForms,

  // Selected entities state
  selected,
  setSelected,

  // Modals visibility toggles
  modals,
  setModals,

  // Action handlers
  actions
}) {
  const { bookingForm } = forms;
  
  const { 
    handleCreateBooking,
    calculateEstimatedPrice,
    triggerInvoiceDownload
  } = actions;

  // Derive rider notifications dynamically
  const customerNotifications = [];
  bookings
    .filter(b => b.customer_id === currentUser?.id)
    .forEach(b => {
      if (b.status === "Requested") {
        customerNotifications.push({
          id: `req-${b.id}`,
          title: "⏳ Booking Received",
          message: `Your ride request #${b.id} from ${b.pickup_location} to ${b.drop_location} is pending Captain assignment.`,
          date: b.pickup_time,
          type: "info"
        });
      } else if (b.status === "Assigned") {
        customerNotifications.push({
          id: `assign-${b.id}`,
          title: "🚗 Captain Dispatched",
          message: `Captain ${b.driver?.name} (${b.driver?.phone}) is assigned to your booking #${b.id} with vehicle ${b.vehicle?.model} [${b.vehicle?.vehicle_no}].`,
          date: b.pickup_time,
          type: "success"
        });
      } else if (b.status === "Active") {
        customerNotifications.push({
          id: `active-${b.id}`,
          title: "🚕 Trip Started",
          message: `Your captain has started the trip odometer. Safe travels!`,
          date: b.pickup_time,
          type: "warning"
        });
      } else if (b.status === "Completed") {
        const hasUnpaid = b.invoices.length > 0 && b.invoices[0].status === "Unpaid";
        if (hasUnpaid) {
          customerNotifications.push({
            id: `invoice-${b.id}`,
            title: "💳 Dues Outstanding",
            message: `Booking #${b.id} is completed. Total fare payable is ₹${b.invoices[0].total_payable.toFixed(2)}. Proceed to clear dues.`,
            date: b.invoices[0].created_at,
            type: "danger"
          });
        } else {
          customerNotifications.push({
            id: `paid-${b.id}`,
            title: "✓ Payment Confirmed",
            message: `Dues cleared successfully for Booking #${b.id}. Reference ID: ${b.payments?.[0]?.transaction_id || "UPI-REF"}. Thank you!`,
            date: b.invoices?.[0]?.created_at || b.pickup_time,
            type: "success"
          });
        }
      }
    });
  // Sort notifications by date descending
  customerNotifications.sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <>
      {/* Sidebar navigation */}
      <aside className="sidebar-nav no-print">
        <div className="brand-title">
          <img src="/logo.png" alt="Murali Mobility Taxi & Travels" style={{ height: '36px', width: 'auto', borderRadius: '6px', objectFit: 'contain' }} />
          <div>
            <h3>Murali Mobility Taxi & Travels</h3>
            <span className="brand-sub">Rider Portal</span>
          </div>
        </div>

        <nav className="nav-items">
          <button 
            className={`nav-link ${activeTab === 'book' ? 'active' : ''}`}
            onClick={() => setActiveTab('book')}
          >
            🚕 Book a Ride
          </button>
          <button 
            className={`nav-link ${activeTab === 'trips' ? 'active' : ''}`}
            onClick={() => setActiveTab('trips')}
          >
            📜 My Booking History
          </button>
          <button 
            className={`nav-link ${activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            👤 My Rider Profile
          </button>
        </nav>
        
        <div className="sidebar-footer">
          <div style={{ marginBottom: '1.25rem' }}>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem', fontWeight: '600' }}>THEME SETTING</p>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button 
                onClick={() => setTheme('white')} 
                style={{ width: '24px', height: '24px', borderRadius: '50%', backgroundColor: '#ffffff', border: theme === 'white' ? '2.5px solid #2563eb' : '1px solid #cbd5e1', cursor: 'pointer' }}
              />
              <button 
                onClick={() => setTheme('lavender')} 
                style={{ width: '24px', height: '24px', borderRadius: '50%', backgroundColor: '#e9d5ff', border: theme === 'lavender' ? '2.5px solid #7c3aed' : '1px solid #cbd5e1', cursor: 'pointer' }}
              />
              <button 
                onClick={() => setTheme('gold')} 
                style={{ width: '24px', height: '24px', borderRadius: '50%', backgroundColor: '#fbbf24', border: theme === 'gold' ? '2.5px solid #d4af37' : '1px solid #cbd5e1', cursor: 'pointer' }}
              />
            </div>
          </div>

          <button 
            onClick={handleLogout}
            style={{ 
              width: '100%', 
              padding: '0.6rem 0.8rem', 
              backgroundColor: 'var(--danger)', 
              color: 'white', 
              borderRadius: '8px', 
              fontSize: '0.85rem',
              marginBottom: '1rem',
              fontWeight: '700',
              cursor: 'pointer'
            }}
          >
            Sign Out Session
          </button>
          
          <div>Status: Connected</div>
          <div className="version-tag">v2.0.0 (FastAPI + React)</div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="content-area no-print">
        <header className="main-header">
          <h2 className="tab-title">
            {activeTab === 'book' && 'Book a Fleet Cab'}
            {activeTab === 'trips' && 'My Rides & Invoices'}
            {activeTab === 'profile' && 'My Rider Details'}
          </h2>
        </header>
        <div className="content-body-scroll">

        {/* TABS 1: BOOK A RIDE */}
        {activeTab === 'book' && (
          <div className="tab-pane">
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '2rem', flexWrap: 'wrap' }} className="customer-dashboard-grid">
              
              {/* Form fields */}
              <div className="glass-card">
                <h3 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '1.25rem', color: 'var(--text-main)' }}>Plan your journey</h3>
                
                <form onSubmit={handleCreateBooking}>
                  <div className="form-group" style={{ marginBottom: '1rem' }}>
                    <label>Select Booking Package</label>
                    <select 
                      value={bookingForm.booking_type}
                      onChange={e => setForms(prev => ({ ...prev, bookingForm: { ...prev.bookingForm, booking_type: e.target.value } }))}
                    >
                      <option value="Local">Local (8h/80km)</option>
                      <option value="Airport Pickup">Airport Pickup</option>
                      <option value="Airport Drop">Airport Drop</option>
                      <option value="Outstation">Outstation Trip</option>
                    </select>
                  </div>

                  {bookingForm.booking_type === 'Outstation' && (
                    <div className="form-group" style={{ marginBottom: '1rem' }}>
                      <label>Trip Scope</label>
                      <select 
                        value={bookingForm.trip_type}
                        onChange={e => setForms(prev => ({ ...prev, bookingForm: { ...prev.bookingForm, trip_type: e.target.value } }))}
                      >
                        <option value="One-way">One-way</option>
                        <option value="Round Trip">Round Trip</option>
                      </select>
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group" style={{ marginBottom: '1rem' }}>
                      <label>Pickup Point Location</label>
                      <input 
                        type="text" 
                        value={bookingForm.pickup_location}
                        onChange={e => setForms(prev => ({ ...prev, bookingForm: { ...prev.bookingForm, pickup_location: e.target.value } }))}
                        placeholder="e.g. Chennai Central"
                        required
                      />
                    </div>
                    
                    <div className="form-group" style={{ marginBottom: '1rem' }}>
                      <label>Destination drop location</label>
                      <input 
                        type="text" 
                        value={bookingForm.drop_location}
                        onChange={e => setForms(prev => ({ ...prev, bookingForm: { ...prev.bookingForm, drop_location: e.target.value } }))}
                        placeholder="e.g. Chennai Airport"
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                    <label>Pickup Date & Scheduled Time</label>
                    <input 
                      type="datetime-local" 
                      value={bookingForm.pickup_time}
                      onChange={e => setForms(prev => ({ ...prev, bookingForm: { ...prev.bookingForm, pickup_time: e.target.value } }))}
                      required
                    />
                  </div>

                  {/* Available cars visual selector with calculated quotes */}
                  <h4 style={{ fontSize: '0.9rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.75rem', fontWeight: '700' }}>
                    Available Fleet Categories & Estimated Pricing
                  </h4>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.5rem' }}>
                    {['Hatchback', 'Sedan', 'SUV', 'Luxury'].map((cls) => {
                      const estimate = calculateEstimatedPrice(bookingForm.booking_type, cls);
                      const isSelected = selectedVehicleClass === cls;
                      const count = vehicles.filter(v => v.type === cls && v.status === 'Available').length;
                      
                      let emoji = '🚗';
                      if (cls === 'SUV') emoji = '🚙';
                      else if (cls === 'Luxury') emoji = '✨';
                      
                      return (
                        <div 
                          key={cls}
                          onClick={() => setSelectedVehicleClass(cls)}
                          style={{
                            border: isSelected ? '2px solid var(--primary)' : '1px solid var(--card-border)',
                            borderRadius: '10px',
                            padding: '0.85rem',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.75rem',
                            backgroundColor: isSelected ? 'var(--primary-glow)' : 'transparent',
                            transition: 'all 0.2s'
                          }}
                        >
                          <span style={{ fontSize: '1.5rem' }}>{emoji}</span>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--text-main)' }}>{cls}</div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                              {count} Available
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <strong style={{ color: 'var(--primary)', fontSize: '0.9rem' }}>₹{estimate.toFixed(0)}</strong>
                            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>incl. tolls</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '0.8rem' }}>
                    Confirm & Request Cab
                  </button>
                </form>
              </div>

              {/* Safety Card Info */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div className="glass-card" style={{ borderLeft: '4px solid var(--success)' }}>
                  <h4 style={{ color: 'var(--success)', fontWeight: '800', marginBottom: '0.5rem' }}>🛡️ Safety Shield Active</h4>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                    All captains are validated with police background checks, driver license verification, and double Aadhaar confirmation. Safe OTP check is enforced.
                  </p>
                </div>

                <div className="glass-card">
                  <h4 style={{ fontWeight: '800', marginBottom: '0.75rem', color: 'var(--text-main)' }}>How it works:</h4>
                  <ol style={{ fontSize: '0.82rem', color: 'var(--text-muted)', paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <li>Select pickup and dropoff destinations.</li>
                    <li>Request vehicle category with transparent price quotes.</li>
                    <li>Administrator will dispatch closest available driver.</li>
                    <li>Track trip live with real-time GPS telemetry mapping!</li>
                    <li>Download invoice right after payments.</li>
                  </ol>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: MY BOOKINGS (with live tracking maps) */}
        {activeTab === 'trips' && (
          <div className="tab-pane">
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem' }}>
              {['All', 'Requested', 'Assigned', 'Active', 'Completed'].map(status => (
                <button 
                  key={status}
                  className={`btn btn-sm ${bookingFilterStatus === status ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setBookingFilterStatus(status)}
                  style={{ padding: '0.4rem 0.8rem', fontSize: '0.82rem' }}
                >
                  {status} ({
                    status === 'All' 
                      ? bookings.filter(b => b.customer_id === currentUser.id).length
                      : bookings.filter(b => b.customer_id === currentUser.id && b.status === status).length
                  })
                </button>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem' }}>
              {bookings
                .filter(b => b.customer_id === currentUser.id)
                .filter(b => bookingFilterStatus === 'All' ? true : b.status === bookingFilterStatus)
                .map(b => {
                  const hasUnpaidInvoice = b.invoices.length > 0 && b.invoices[0].status === 'Unpaid';
                  const hasPaidInvoice = b.invoices.length > 0 && b.invoices[0].status === 'Paid';
                  const isActive = b.status === 'Active' || b.status === 'Assigned';

                  return (
                    <div key={b.id} className="glass-card" style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
                      <div style={{ flex: 1, minWidth: '280px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                          <h4 style={{ fontWeight: '800' }}>Ride Booking #{b.id}</h4>
                          <span className={`status-badge ${b.status.toLowerCase().replace(' ', '-')}`}>{b.status}</span>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                          <div><strong>From:</strong> {b.pickup_location}</div>
                          <div><strong>To:</strong> {b.drop_location}</div>
                          <div><strong>Scope:</strong> {b.booking_type} ({b.trip_type})</div>
                          <div><strong>Time:</strong> {new Date(b.pickup_time).toLocaleString()}</div>
                        </div>

                        {/* Dispatch details */}
                        {(b.driver || b.vehicle) && (
                          <div style={{ borderTop: '1px solid var(--card-border)', paddingTop: '0.75rem', marginTop: '0.75rem', fontSize: '0.82rem' }}>
                            <p style={{ fontWeight: 'bold', marginBottom: '0.4rem', color: 'var(--text-main)' }}>Captain & Cab Details:</p>
                            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                              <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'var(--primary-glow)', display: 'flex', alignItems: 'center', fontWeight: 'bold', color: 'var(--primary)', justifyContent: 'center' }}>
                                {b.driver?.name?.substring(0, 2).toUpperCase()}
                              </div>
                              <div>
                                <strong>{b.driver?.name}</strong> (DL: {b.driver?.license_no})<br/>
                                📱 {b.driver?.phone}
                              </div>
                              <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
                                <strong style={{ backgroundColor: 'var(--bg-widget)', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>{b.vehicle?.vehicle_no}</strong><br/>
                                {b.vehicle?.model}
                              </div>
                            </div>
                          </div>
                        )}

                        <div style={{ borderTop: '1px solid var(--card-border)', paddingTop: '1rem', marginTop: '1rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                          {hasUnpaidInvoice && (
                            <button 
                              className="btn btn-sm btn-blue"
                              onClick={() => { 
                                setSelected(prev => ({ ...prev, selectedBooking: b, selectedInvoice: b.invoices[0] })); 
                                setForms(prev => ({ ...prev, paymentForm: { ...prev.paymentForm, amount: b.invoices[0].total_payable } })); 
                                setModals(prev => ({ ...prev, showPaymentModal: true })); 
                              }}
                            >
                              💳 Pay Bill (₹{b.invoices[0].total_payable.toFixed(2)})
                            </button>
                          )}
                          
                          {hasPaidInvoice && (
                            <button 
                              className="btn btn-sm btn-secondary"
                              onClick={() => triggerInvoiceDownload(b.invoices[0], b)}
                            >
                              📄 Download Receipt
                            </button>
                          )}

                          {!b.driver && b.status === 'Requested' && (
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                              ⏳ Matching driver. Check back soon.
                            </span>
                          )}
                          
                          {b.status === 'Completed' && (
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                              Trip completed safely. Thank you!
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Interactive Route tracking map for active trips */}
                      {isActive && (
                        <div style={{ width: '100%', maxWidth: '400px', height: '220px', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--card-border)' }} className="live-route-map">
                          <LeafletMap 
                            mode="route" 
                            pickup={b.pickup_location} 
                            drop={b.drop_location} 
                            bookingStatus={b.status} 
                            bookingId={b.id}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              {bookings.filter(b => b.customer_id === currentUser.id).length === 0 && (
                <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }} className="glass-card">
                  No trip bookings logged. Book your first ride!
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: CUSTOMER PROFILE DETAILS */}
        {activeTab === 'profile' && (
          <div className="tab-pane">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', flexWrap: 'wrap' }}>
              <div className="glass-card">
                <h3 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '1.25rem', color: 'var(--text-main)' }}>RIDER INFORMATION</h3>
                
                <div style={{ fontSize: '0.88rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Name:</span><br/>
                    <strong>{currentUser.name}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Email address:</span><br/>
                    <strong>{currentUser.email}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Registered Phone:</span><br/>
                    <strong>{currentUser.phone}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Registration Date:</span><br/>
                    <strong>{new Date(currentUser.created_at).toLocaleDateString()}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Account status:</span><br/>
                    <span className="status-badge active">{currentUser.status || 'Active'}</span>
                  </div>
                </div>
              </div>

              <div className="glass-card">
                <h3 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '1.25rem', color: 'var(--text-main)' }}>⚙️ EDIT RIDER PROFILE</h3>
                <form onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    const res = await fetch(`/api/v1/travel/customers/${currentUser.id}`, {
                      method: 'PUT',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(currentUser),
                    });
                    if (res.ok) {
                      const data = await res.json();
                      setCurrentUser(data);
                      localStorage.setItem('murali_user', JSON.stringify(data));
                      alert("Profile details updated successfully!");
                    } else {
                      const err = await res.json();
                      alert(err.detail || "Error saving profile");
                    }
                  } catch (err) {
                    alert("Error updating profile");
                  }
                }}>
                  <div className="form-group" style={{ marginBottom: '1rem' }}>
                    <label>Rider Name</label>
                    <input 
                      type="text" 
                      value={currentUser.name}
                      onChange={e => setCurrentUser({ ...currentUser, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: '1rem' }}>
                    <label>Email Address</label>
                    <input 
                      type="email" 
                      value={currentUser.email}
                      onChange={e => setCurrentUser({ ...currentUser, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                    <label>Phone Number</label>
                    <input 
                      type="text" 
                      value={currentUser.phone}
                      onChange={e => setCurrentUser({ ...currentUser, phone: e.target.value })}
                      required
                    />
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '0.65rem' }}>
                    Save Profile Changes
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}
        </div>

        <footer className="main-footer no-print">
          <span>&copy; {new Date().getFullYear()} Murali Mobility Taxi & Travels Rider Portal. All rights reserved.</span>
          <span style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
            <span>Status: Rider Session Live</span>
            <span>v2.0.0</span>
          </span>
        </footer>
      </main>
    </>
  );
}
