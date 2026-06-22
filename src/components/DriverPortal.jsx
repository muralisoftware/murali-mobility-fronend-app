import React, { useState, useEffect } from 'react';
import DataTable from '../DataTable';

export default function DriverPortal({
  activeTab,
  setActiveTab,
  theme,
  setTheme,
  handleLogout,
  currentUser,
  bookings,
  fetchData,
  showToast
}) {
  const [driverLeaves, setDriverLeaves] = useState([]);
  const [viewMode, setViewMode] = useState('list'); // 'list', 'apply-leave', 'start-odometer', 'end-odometer'
  const [selectedBooking, setSelectedBooking] = useState(null);

  // Forms state
  const [leaveForm, setLeaveForm] = useState({
    start_date: new Date().toISOString().split('T')[0],
    end_date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    reason: '',
  });

  const [startMeter, setStartMeter] = useState('');
  const [endMeter, setEndMeter] = useState('');

  const driverLeaveCols = [
    { header: 'ID', accessor: 'id', render: (l) => `#${l.id}` },
    { header: 'Start Date', accessor: 'start_date' },
    { header: 'End Date', accessor: 'end_date' },
    { header: 'Reason', accessor: 'reason', render: (l) => l.reason || 'N/A' },
    { header: 'Status', accessor: 'status', render: (l) => (
      <span className={`status-badge ${l.status.toLowerCase()}`}>{l.status}</span>
    ) },
    { header: 'Applied On', accessor: 'created_at', render: (l) => new Date(l.created_at).toLocaleDateString() }
  ];

  // Fetch driver leaves
  const fetchLeaves = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch(`/api/v1/travel/driver-leaves/driver/${currentUser.id}`);
      if (res.ok) setDriverLeaves(await res.json());
    } catch (err) {
      console.error("Error loading driver leaves:", err);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, [currentUser]);

  // Filter bookings assigned to this driver
  const myBookings = bookings.filter(b => b.driver_id === currentUser?.id);

  // Derive notifications dynamically
  const notifications = [];
  
  // 1. Assigned bookings alerts
  myBookings.forEach(b => {
    if (b.status === 'Assigned') {
      notifications.push({
        id: `book-assigned-${b.id}`,
        title: '🚨 New Dispatch Assignment',
        message: `You are assigned to Booking #${b.id} from ${b.pickup_location} to ${b.drop_location}. Schedule: ${new Date(b.pickup_time).toLocaleString()}.`,
        date: b.pickup_time,
        type: 'info'
      });
    } else if (b.status === 'Active') {
      notifications.push({
        id: `book-active-${b.id}`,
        title: '🚕 Active Trip Warning',
        message: `Trip #${b.id} to ${b.drop_location} is currently in progress. Maintain route discipline.`,
        date: b.pickup_time,
        type: 'warning'
      });
    }
  });

  // 2. Leave updates alerts
  driverLeaves.forEach(l => {
    notifications.push({
      id: `leave-status-${l.id}`,
      title: l.status === 'Approved' ? '✅ Leave Approved' : l.status === 'Rejected' ? '❌ Leave Request Rejected' : '⏳ Leave Pending Review',
      message: `Your leave request for ${l.start_date} to ${l.end_date} has been marked as ${l.status.toUpperCase()}.`,
      date: l.created_at,
      type: l.status === 'Approved' ? 'success' : l.status === 'Rejected' ? 'danger' : 'info'
    });
  });

  // Sort notifications by date descending
  notifications.sort((a, b) => new Date(b.date) - new Date(a.date));

  const handleApplyLeaveSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/travel/driver-leaves', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          driver_id: currentUser.id,
          ...leaveForm
        })
      });
      if (res.ok) {
        showToast("Leave request filed successfully!");
        setLeaveForm({
          start_date: new Date().toISOString().split('T')[0],
          end_date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
          reason: '',
        });
        setViewMode('list');
        fetchLeaves();
      } else {
        const err = await res.json();
        showToast(err.detail || "Error filing leave application", "error");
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
          start_meter: parseFloat(startMeter),
        }),
      });
      if (res.ok) {
        showToast("Trip started! Watch route speed.");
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
          end_meter: parseFloat(endMeter),
        }),
      });
      if (res.ok) {
        showToast("Trip successfully completed! Fare invoice generated.");
        setViewMode('list');
        fetchData();
      } else {
        const err = await res.json();
        showToast(err.detail || "Failed to complete trip", "error");
      }
    } catch (err) {
      showToast("Error completion trip", "error");
    }
  };

  return (
    <>
      {/* Sidebar navigation */}
      <aside className="sidebar-nav no-print">
        <div className="brand-title">
          <img src="/logo.png" alt="Murali Mobility Taxi & Travels" style={{ height: '36px', width: 'auto', borderRadius: '6px', objectFit: 'contain' }} />
          <div>
            <h3>Murali Mobility Taxi & Travels</h3>
            <span className="brand-sub">Captain Portal</span>
          </div>
        </div>

        <nav className="nav-items">
          <button 
            className={`nav-link ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => { setViewMode('list'); setActiveTab('dashboard'); }}
          >
            📋 My Assigned Trips ({myBookings.filter(b => b.status !== 'Completed' && b.status !== 'Cancelled').length})
          </button>
          <button 
            className={`nav-link ${activeTab === 'leave' ? 'active' : ''}`}
            onClick={() => { setViewMode('list'); setActiveTab('leave'); }}
          >
            📅 Leave Manager
          </button>
          <button 
            className={`nav-link ${activeTab === 'notifications' ? 'active' : ''}`}
            onClick={() => { setViewMode('list'); setActiveTab('notifications'); }}
          >
            🔔 Notifications ({notifications.length})
          </button>
          <button 
            className={`nav-link ${activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => { setViewMode('list'); setActiveTab('profile'); }}
          >
            👤 Captain Profile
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
        <header className="main-header" style={{ marginBottom: '1.5rem' }}>
          <h2 className="tab-title">
            {activeTab === 'dashboard' && 'Assigned Trip Board'}
            {activeTab === 'leave' && 'Roster Leaves Manager'}
            {activeTab === 'notifications' && 'System Notifications Log'}
            {activeTab === 'profile' && 'Captain Identity & Payroll'}
          </h2>
        </header>

        <div className="content-body-scroll">
          {/* TAB 1: ASSIGNED TRIPS */}
          {activeTab === 'dashboard' && (
            <div className="tab-pane">
              {viewMode === 'list' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {myBookings.map(b => {
                    const hasUnpaidInvoice = b.invoices.length > 0 && b.invoices[0].status === 'Unpaid';
                    const hasPaidInvoice = b.invoices.length > 0 && b.invoices[0].status === 'Paid';
                    
                    return (
                      <div key={b.id} className="glass-card" style={{ padding: '1.5rem', display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
                        <div style={{ flex: 1, minWidth: '280px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                            <h4 style={{ fontWeight: '800', fontSize: '1.1rem' }}>Ride Booking #{b.id}</h4>
                            <span className={`status-badge ${b.status.toLowerCase().replace(' ', '-')}`}>{b.status}</span>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
                            <div><strong>Rider Name:</strong> {b.customer?.name}</div>
                            <div><strong>Rider Phone:</strong> {b.customer?.phone}</div>
                            <div><strong>From Address:</strong> {b.pickup_location}</div>
                            <div><strong>Destination:</strong> {b.drop_location}</div>
                            <div><strong>Package:</strong> {b.booking_type}</div>
                            <div><strong>Pickup Time:</strong> {new Date(b.pickup_time).toLocaleString()}</div>
                            {b.trips?.[0]?.start_meter && (
                              <div><strong>Start Odo:</strong> {b.trips[0].start_meter} KM</div>
                            )}
                            {b.trips?.[0]?.end_meter && (
                              <div><strong>End Odo:</strong> {b.trips[0].end_meter} KM</div>
                            )}
                          </div>

                          <div style={{ borderTop: '1px solid var(--card-border)', paddingTop: '1rem', display: 'flex', gap: '0.5rem' }}>
                            {b.status === 'Assigned' && (
                              <button 
                                className="btn btn-primary"
                                onClick={() => { setSelectedBooking(b); setStartMeter(''); setViewMode('start-odometer'); }}
                              >
                                🏁 Start Trip Odometer
                              </button>
                            )}
                            {b.status === 'Active' && (
                              <button 
                                className="btn btn-success"
                                onClick={() => { setSelectedBooking(b); setEndMeter(''); setViewMode('end-odometer'); }}
                              >
                                🛑 Complete Trip Odometer
                              </button>
                            )}
                            {b.status === 'Completed' && (
                              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                Trip completed. Invoice status: <strong>{b.invoices?.[0]?.status}</strong>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {myBookings.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }} className="glass-card">
                      No trips assigned to you at the moment. Keep standby.
                    </div>
                  )}
                </div>
              ) : viewMode === 'start-odometer' ? (
                <div className="glass-card" style={{ maxWidth: '500px', margin: '0 auto', padding: '2rem' }}>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '1rem' }}>🏁 Start Trip Odometer</h3>
                  <form onSubmit={handleStartTripSubmit}>
                    <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                      <label>Enter Starting Odometer Reading (KM)</label>
                      <input 
                        type="number" 
                        step="any"
                        value={startMeter}
                        onChange={e => setStartMeter(e.target.value)}
                        placeholder="e.g. 24890.5"
                        required
                      />
                    </div>
                    <div style={{ display: 'flex', gap: '1rem' }}>
                      <button type="button" onClick={() => setViewMode('list')} className="btn btn-secondary" style={{ flex: 1 }}>Cancel</button>
                      <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Start Trip</button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="glass-card" style={{ maxWidth: '500px', margin: '0 auto', padding: '2rem' }}>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '1rem' }}>🛑 Complete Trip Odometer</h3>
                  <form onSubmit={handleEndTripSubmit}>
                    <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                      <label>Enter Ending Odometer Reading (KM)</label>
                      <input 
                        type="number" 
                        step="any"
                        value={endMeter}
                        onChange={e => setEndMeter(e.target.value)}
                        placeholder="e.g. 25010.2"
                        required
                      />
                    </div>
                    <div style={{ display: 'flex', gap: '1rem' }}>
                      <button type="button" onClick={() => setViewMode('list')} className="btn btn-secondary" style={{ flex: 1 }}>Cancel</button>
                      <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Complete Trip</button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: LEAVE MANAGER */}
          {activeTab === 'leave' && (
            <div className="tab-pane">
              {viewMode === 'list' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                      Apply for leaves and inspect approval logs from the administration team.
                    </p>
                    <button className="btn btn-primary" onClick={() => setViewMode('apply-leave')}>
                      + File Leave Application
                    </button>
                  </div>

                  <div className="glass-card table-card">
                    <DataTable 
                      data={driverLeaves} 
                      columns={driverLeaveCols} 
                      searchPlaceholder="Search leaves, status, date..."
                    />
                  </div>
                </div>
              ) : (
                <div className="glass-card" style={{ maxWidth: '550px', margin: '0 auto', padding: '2rem' }}>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '1.5rem' }}>📅 Apply for Leave</h3>
                  <form onSubmit={handleApplyLeaveSubmit}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                      <div className="form-group">
                        <label>Start Date</label>
                        <input 
                          type="date" 
                          value={leaveForm.start_date}
                          onChange={e => setLeaveForm({ ...leaveForm, start_date: e.target.value })}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label>End Date</label>
                        <input 
                          type="date" 
                          value={leaveForm.end_date}
                          onChange={e => setLeaveForm({ ...leaveForm, end_date: e.target.value })}
                          required
                        />
                      </div>
                    </div>

                    <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                      <label>Reason for Leave</label>
                      <textarea 
                        value={leaveForm.reason}
                        onChange={e => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                        placeholder="e.g. Personal emergency, health checkup..."
                        rows={3}
                        style={{
                          width: '100%',
                          backgroundColor: 'var(--bg-widget)',
                          border: '1px solid var(--card-border)',
                          borderRadius: '8px',
                          padding: '0.75rem',
                          color: 'var(--text-main)',
                          outline: 'none',
                          fontFamily: 'inherit'
                        }}
                        required
                      />
                    </div>

                    <div style={{ display: 'flex', gap: '1rem' }}>
                      <button type="button" onClick={() => setViewMode('list')} className="btn btn-secondary" style={{ flex: 1 }}>Cancel</button>
                      <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>File Application</button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <div className="tab-pane">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxWidth: '700px', margin: '0 auto' }}>
                {notifications.map(n => (
                  <div 
                    key={n.id} 
                    className="glass-card" 
                    style={{ 
                      padding: '1.25rem', 
                      borderLeft: `4px solid ${
                        n.type === 'success' ? 'var(--success)' : 
                        n.type === 'warning' ? 'var(--yellow)' : 
                        n.type === 'danger' ? 'var(--danger)' : 
                        'var(--primary)'
                      }` 
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                      <strong style={{ fontSize: '1rem', color: 'var(--text-main)' }}>{n.title}</strong>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {new Date(n.date).toLocaleString()}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                      {n.message}
                    </p>
                  </div>
                ))}

                {notifications.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }} className="glass-card">
                    No active system alerts. All operational notifications cleared.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: PROFILE */}
          {activeTab === 'profile' && (
            <div className="tab-pane">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', maxWidth: '900px', margin: '0 auto' }}>
                <div className="glass-card" style={{ padding: '2rem' }}>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '1.5rem', borderBottom: '1px solid var(--card-border)', paddingBottom: '0.5rem', color: 'var(--text-main)' }}>
                    Driver Credentials
                  </h3>
                  
                  <div style={{ fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>DRIVER NAME</span><br/>
                      <strong>{currentUser.name}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>REGISTERED MOBILE PHONE</span><br/>
                      <strong>{currentUser.phone}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>LICENSE NUMBER</span><br/>
                      <code>{currentUser.license_no}</code>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>AADHAAR UNIQUE NO</span><br/>
                      <code>{currentUser.aadhaar_no}</code>
                    </div>
                  </div>
                </div>

                <div className="glass-card" style={{ padding: '2rem' }}>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '1.5rem', borderBottom: '1px solid var(--card-border)', paddingBottom: '0.5rem', color: 'var(--text-main)' }}>
                    Workforce & Payroll
                  </h3>
                  
                  <div style={{ fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>MONTHLY PAYROLL SALARY</span><br/>
                      <strong style={{ fontSize: '1.25rem', color: 'var(--success)' }}>₹{currentUser.salary.toLocaleString()}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>ROSTER DUTY STATUS</span><br/>
                      <span className={`status-badge ${currentUser.availability ? 'available' : 'in-use'}`}>
                        {currentUser.availability ? 'Available / Standby' : 'On Trip'}
                      </span>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>CAPTAIN RANK STATUS</span><br/>
                      <span className="status-badge active">{currentUser.status || 'Active'}</span>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>TOTAL DISPATCHED TRIPS</span><br/>
                      <strong>{myBookings.length} Trips Registered</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <footer className="main-footer no-print">
          <span>&copy; {new Date().getFullYear()} Murali Mobility Taxi & Travels Captain Operations. All rights reserved.</span>
          <span style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <span>Status: Captain Standby</span>
            <span>v2.0.0</span>
          </span>
        </footer>
      </main>
    </>
  );
}
