import React, { useState, useEffect } from 'react';
import './App.css';
import useAuth from './hooks/useAuth';
import AuthScreen from './components/AuthScreen';
import AdminPortal from './components/AdminPortal';
import CustomerPortal from './components/CustomerPortal';
import DriverPortal from './components/DriverPortal';
import InvoiceModal from './components/InvoiceModal';


export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');

  // Stats state
  const [stats, setStats] = useState({
    daily_revenue: 0.0,
    monthly_revenue: 0.0,
    driver_count: 0,
    vehicle_count: 0,
    booking_count: 0,
    total_expenses: 0.0,
  });

  // Entities state
  const [customers, setCustomers] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [vehicleServices, setVehicleServices] = useState([]);
  const [vehicleLocations, setVehicleLocations] = useState([]);

  // Toast state
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: 'success' }), 3000);
  };

  // Auth Hook
  const auth = useAuth(customers, drivers, showToast);

  // Grouped Modals visibility toggles (Payment modal retained for Customer Portal compatibility)
  const [modals, setModals] = useState({
    showPaymentModal: false,
  });

  // Grouped Selected entities state
  const [selected, setSelected] = useState({
    selectedBooking: null,
    selectedInvoice: null,
    selectedDownloadInvoice: null,
  });

  // Grouped Forms input states (Payment form retained for Customer Portal compatibility)
  const [forms, setForms] = useState({
    paymentForm: { amount: '', payment_method: 'UPI', transaction_id: '' },
    bookingForm: {
      booking_type: 'Local',
      trip_type: 'One-way',
      pickup_location: '',
      drop_location: '',
      pickup_time: new Date(Date.now() + 86400000).toISOString().slice(0, 16)
    }
  });

  // Customer booking custom states (selected vehicle class for price calculation)
  const [selectedVehicleClass, setSelectedVehicleClass] = useState('Sedan');
  const [bookingFilterStatus, setBookingFilterStatus] = useState('All');

  // Fetch core data
  const fetchData = async () => {
    try {
      // Fetch dashboard metrics
      const statsRes = await fetch('/api/v1/travel/reports/dashboard');
      if (statsRes.ok) setStats(await statsRes.json());

      // Fetch customers
      const custRes = await fetch('/api/v1/travel/customers');
      if (custRes.ok) setCustomers(await custRes.json());

      // Fetch drivers
      const drvRes = await fetch('/api/v1/travel/drivers');
      if (drvRes.ok) setDrivers(await drvRes.json());

      // Fetch vehicles
      const vehRes = await fetch('/api/v1/travel/vehicles');
      if (vehRes.ok) setVehicles(await vehRes.json());

      // Fetch bookings
      const bookRes = await fetch('/api/v1/travel/bookings');
      if (bookRes.ok) setBookings(await bookRes.json());

      // Fetch expenses
      const expRes = await fetch('/api/v1/travel/expenses');
      if (expRes.ok) setExpenses(await expRes.json());

      // Fetch vehicle services
      const servRes = await fetch('/api/v1/travel/vehicle-services');
      if (servRes.ok) setVehicleServices(await servRes.json());

      // Fetch vehicle telemetry locations
      const locRes = await fetch('/api/v1/travel/vehicles/locations');
      if (locRes.ok) setVehicleLocations(await locRes.json());
    } catch (err) {
      console.error("Error loading travel operations data:", err);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 6000);
    return () => clearInterval(interval);
  }, []);

  // Sync login status active tabs
  useEffect(() => {
    if (auth.isLoggedIn) {
      if (auth.userRole === 'admin' || auth.userRole === 'driver') {
        setActiveTab('dashboard');
      } else {
        setActiveTab('book');
      }
    } else {
      const path = window.location.pathname;
      if (path === '/' || path === '') {
        window.history.replaceState({}, '', '/login');
      }
    }
  }, [auth.isLoggedIn, auth.userRole]);

  // Re-sync current customer data after lists fetch
  useEffect(() => {
    if (auth.userRole === 'customer' && auth.currentUser) {
      const fresh = customers.find(c => c.id === auth.currentUser.id);
      if (fresh) {
        auth.setCurrentUser(fresh);
      }
    }
  }, [customers, auth.userRole, auth.currentUser]);

  // --- ACTIONS HANDLERS ---
  const handleMakePayment = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/travel/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          booking_id: selected.selectedBooking.id,
          amount: parseFloat(forms.paymentForm.amount),
          payment_method: forms.paymentForm.payment_method,
          transaction_id: forms.paymentForm.transaction_id || `TXN-WEB-${Math.floor(Math.random() * 900000 + 100000)}`,
        }),
      });
      if (res.ok) {
        showToast("Payment recorded successfully!");
        setModals(prev => ({ ...prev, showPaymentModal: false }));
        setForms(prev => ({
          ...prev,
          paymentForm: { amount: '', payment_method: 'UPI', transaction_id: '' }
        }));
        fetchData();
      } else {
        const err = await res.json();
        showToast(err.detail || "Payment failed", "error");
      }
    } catch (err) {
      showToast("Error recording payment", "error");
    }
  };

  const triggerInvoiceDownload = (invoice, booking) => {
    setSelected(prev => ({
      ...prev,
      selectedDownloadInvoice: { invoice, booking }
    }));
  };

  const calculateEstimatedPrice = (bookingType, vehicleClass) => {
    let base = 0;
    let factor = 1.0;
    
    if (vehicleClass === 'Hatchback') factor = 0.8;
    else if (vehicleClass === 'SUV') factor = 1.5;
    else if (vehicleClass === 'Luxury') factor = 2.5;

    if (bookingType === 'Local') {
      base = 1200;
    } else if (bookingType.includes('Airport')) {
      base = 1000;
    } else {
      base = 1800; 
    }
    
    const sub = base * factor;
    const gst = sub * 0.05;
    const tolls = 150 + 50; 
    return sub + gst + tolls;
  };

  const handleCreateBooking = async (e) => {
    e.preventDefault();
    if (!auth.currentUser) {
      showToast("Please log in to book a ride", "error");
      return;
    }
    try {
      const res = await fetch('/api/v1/travel/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_id: auth.currentUser.id,
          booking_type: forms.bookingForm.booking_type,
          trip_type: forms.bookingForm.booking_type === 'Outstation' ? forms.bookingForm.trip_type : 'One-way',
          pickup_location: forms.bookingForm.pickup_location,
          drop_location: forms.bookingForm.drop_location,
          pickup_time: forms.bookingForm.pickup_time,
        }),
      });
      if (res.ok) {
        showToast("Ride requested successfully! Matching close captains.");
        setForms(prev => ({
          ...prev,
          bookingForm: {
            booking_type: 'Local',
            trip_type: 'One-way',
            pickup_location: '',
            drop_location: '',
            pickup_time: new Date(Date.now() + 86400000).toISOString().slice(0, 16)
          }
        }));
        fetchData();
      } else {
        const err = await res.json();
        showToast(err.detail || "Booking failed", "error");
      }
    } catch (err) {
      showToast("Error creating booking", "error");
    }
  };

  const actions = {
    fetchData,
    showToast,
    triggerInvoiceDownload,
    calculateEstimatedPrice,
    handleMakePayment,
    handleCreateBooking,
  };

  if (!auth.isLoggedIn) {
    return (
      <>
        {toast.message && (
          <div className={`toast-alert ${toast.type}`}>
            {toast.message}
          </div>
        )}
        <AuthScreen 
          auth={auth} 
          handleLogin={auth.handleLoginSubmit} 
          handleSignup={(e) => auth.handleSignupSubmit(e, fetchData)} 
        />
      </>
    );
  }

  return (
    <div className="app-container">
      {/* Toast Alert */}
      {toast.message && (
        <div className={`toast-alert ${toast.type}`}>
          {toast.message}
        </div>
      )}

      {/* Printable Invoice Overlay */}
      {selected.selectedDownloadInvoice && (
        <InvoiceModal 
          selectedDownloadInvoice={selected.selectedDownloadInvoice} 
          onClose={() => setSelected(prev => ({ ...prev, selectedDownloadInvoice: null }))} 
        />
      )}

      {/* Custom Logout Confirmation Modal */}
      {auth.showLogoutConfirm && (
        <div className="modal-overlay">
          <div className="modal-body" style={{ maxWidth: '400px', textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⚠️</div>
            <h3 className="modal-title" style={{ marginBottom: '0.75rem' }}>Sign Out Confirmation</h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '2rem', lineHeight: '1.4' }}>
              Are you sure you want to end your active session and sign out of Murali Mobility Taxi & Travels?
            </p>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button 
                className="btn btn-secondary" 
                onClick={() => auth.setShowLogoutConfirm(false)}
                style={{ flex: 1 }}
              >
                Keep Session Active
              </button>
              <button 
                className="btn btn-primary" 
                onClick={auth.executeLogout}
                style={{ flex: 1, backgroundColor: 'var(--danger)' }}
              >
                Confirm Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {auth.userRole === 'admin' ? (
        <AdminPortal
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          theme={auth.theme}
          setTheme={auth.setTheme}
          handleLogout={auth.handleLogout}
          stats={stats}
          bookings={bookings}
          vehicles={vehicles}
          drivers={drivers}
          customers={customers}
          expenses={expenses}
          vehicleServices={vehicleServices}
          vehicleLocations={vehicleLocations}
          actions={actions}
        />
      ) : auth.userRole === 'driver' ? (
        <DriverPortal
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          theme={auth.theme}
          setTheme={auth.setTheme}
          handleLogout={auth.handleLogout}
          currentUser={auth.currentUser}
          bookings={bookings}
          fetchData={fetchData}
          showToast={showToast}
        />
      ) : (
        <CustomerPortal
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          theme={auth.theme}
          setTheme={auth.setTheme}
          handleLogout={auth.handleLogout}
          currentUser={auth.currentUser}
          setCurrentUser={auth.setCurrentUser}
          bookings={bookings}
          vehicles={vehicles}
          selectedVehicleClass={selectedVehicleClass}
          setSelectedVehicleClass={setSelectedVehicleClass}
          bookingFilterStatus={bookingFilterStatus}
          setBookingFilterStatus={setBookingFilterStatus}
          forms={forms}
          setForms={setForms}
          selected={selected}
          setSelected={setSelected}
          modals={modals}
          setModals={setModals}
          actions={actions}
        />
      )}

      {/* Customer payment modal (overlay compatible with customer dashboard trigger) */}
      {modals.showPaymentModal && (
        <div className="modal-overlay">
          <div className="modal-body">
            <h3 className="modal-title">Receive Payment</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Invoice total: ₹{parseFloat(selected.selectedInvoice?.total_payable || 0).toFixed(2)}
            </p>
            <form onSubmit={handleMakePayment}>
              <div className="form-group">
                <label>Amount (₹)</label>
                <input 
                  type="number" 
                  step="any"
                  value={forms.paymentForm.amount}
                  onChange={e => setForms(prev => ({ ...prev, paymentForm: { ...prev.paymentForm, amount: e.target.value } }))}
                  required
                />
              </div>

              <div className="form-group">
                <label>Payment Method</label>
                <select 
                  value={forms.paymentForm.payment_method}
                  onChange={e => setForms(prev => ({ ...prev, paymentForm: { ...prev.paymentForm, payment_method: e.target.value } }))}
                >
                  <option value="UPI">UPI / GPay</option>
                  <option value="Cash">Cash Handover</option>
                  <option value="Razorpay">Razorpay Checkout</option>
                  <option value="Card">Credit/Debit Card</option>
                </select>
              </div>

              <div className="form-group">
                <label>Transaction ID / Reference</label>
                <input 
                  type="text" 
                  value={forms.paymentForm.transaction_id}
                  onChange={e => setForms(prev => ({ ...prev, paymentForm: { ...prev.paymentForm, transaction_id: e.target.value } }))}
                  placeholder="TXN983274298"
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setModals(prev => ({ ...prev, showPaymentModal: false }))}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Confirm Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
