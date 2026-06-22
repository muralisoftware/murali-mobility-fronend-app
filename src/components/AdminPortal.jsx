import React from 'react';
import DashboardPage from '../pages/DashboardPage';
import BookingsPage from '../pages/BookingsPage';
import VehiclesPage from '../pages/VehiclesPage';
import DriversPage from '../pages/DriversPage';
import CustomersPage from '../pages/CustomersPage';
import BillingPage from '../pages/BillingPage';
import ExpensesPage from '../pages/ExpensesPage';
import MapTrackingPage from '../pages/MapTrackingPage';
import LeaveApprovalsPage from '../pages/LeaveApprovalsPage';

export default function AdminPortal({
  // Global States
  activeTab,
  setActiveTab,
  theme,
  setTheme,
  handleLogout,
  stats,
  bookings,
  vehicles,
  drivers,
  customers,
  expenses,
  vehicleServices,
  vehicleLocations,
  
  // Action handlers
  actions
}) {
  const { fetchData, showToast, triggerInvoiceDownload } = actions;

  return (
    <>
      {/* Sidebar navigation */}
      <aside className="sidebar-nav no-print">
        <div className="brand-title">
          <img src="/logo.png" alt="Murali Mobility Taxi & Travels" style={{ height: '36px', width: 'auto', borderRadius: '6px', objectFit: 'contain' }} />
          <div>
            <h3>Murali Mobility Taxi & Travels</h3>
            <span className="brand-sub">Ops Control</span>
          </div>
        </div>

        <nav className="nav-items">
          <button 
            className={`nav-link ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            📊 Analytics & Stats
          </button>
          <button 
            className={`nav-link ${activeTab === 'bookings' ? 'active' : ''}`}
            onClick={() => setActiveTab('bookings')}
          >
            📅 Trip Bookings
          </button>
          <button 
            className={`nav-link ${activeTab === 'vehicles' ? 'active' : ''}`}
            onClick={() => setActiveTab('vehicles')}
          >
            🚗 Vehicle Fleet
          </button>
          <button 
            className={`nav-link ${activeTab === 'drivers' ? 'active' : ''}`}
            onClick={() => setActiveTab('drivers')}
          >
            👨‍✈️ Driver Roster
          </button>
          <button 
            className={`nav-link ${activeTab === 'customers' ? 'active' : ''}`}
            onClick={() => setActiveTab('customers')}
          >
            👥 Customers
          </button>
          <button 
            className={`nav-link ${activeTab === 'billing' ? 'active' : ''}`}
            onClick={() => setActiveTab('billing')}
          >
            🧾 Invoices & Payments
          </button>
          <button 
            className={`nav-link ${activeTab === 'expenses' ? 'active' : ''}`}
            onClick={() => setActiveTab('expenses')}
          >
            💸 Fleet Finance & Ops
          </button>
          <button 
            className={`nav-link ${activeTab === 'map-tracking' ? 'active' : ''}`}
            onClick={() => setActiveTab('map-tracking')}
          >
            🗺️ GPS Fleet Tracking
          </button>
          <button 
            className={`nav-link ${activeTab === 'leave-approvals' ? 'active' : ''}`}
            onClick={() => setActiveTab('leave-approvals')}
          >
            📅 Leave Approvals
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
        {activeTab !== 'dashboard' && (
          <header className="main-header" style={{ marginBottom: '1.5rem' }}>
            <h2 className="tab-title">
              {activeTab === 'bookings' && 'Trip Booking Panel'}
              {activeTab === 'vehicles' && 'Vehicle Fleet Management'}
              {activeTab === 'drivers' && 'Driver Administration'}
              {activeTab === 'customers' && 'Customer Base'}
              {activeTab === 'billing' && 'Billing, GST & Tax Invoices'}
              {activeTab === 'expenses' && 'Vehicle Finance, Maintenance & EMIs'}
              {activeTab === 'map-tracking' && 'Live GPS Fleet Tracking Map'}
              {activeTab === 'leave-approvals' && 'Driver Leave Approvals'}
            </h2>
          </header>
        )}

        <div className="content-body-scroll">
          {activeTab === 'dashboard' && (
            <DashboardPage 
              stats={stats}
              bookings={bookings}
              vehicles={vehicles}
              drivers={drivers}
              expenses={expenses}
            />
          )}

          {activeTab === 'bookings' && (
            <BookingsPage 
              bookings={bookings}
              customers={customers}
              vehicles={vehicles}
              drivers={drivers}
              fetchData={fetchData}
              showToast={showToast}
            />
          )}

          {activeTab === 'vehicles' && (
            <VehiclesPage 
              vehicles={vehicles}
              fetchData={fetchData}
              showToast={showToast}
            />
          )}

          {activeTab === 'drivers' && (
            <DriversPage 
              drivers={drivers}
              fetchData={fetchData}
              showToast={showToast}
            />
          )}

          {activeTab === 'customers' && (
            <CustomersPage 
              customers={customers}
              fetchData={fetchData}
              showToast={showToast}
            />
          )}

          {activeTab === 'billing' && (
            <BillingPage 
              bookings={bookings}
              triggerInvoiceDownload={triggerInvoiceDownload}
            />
          )}

          {activeTab === 'expenses' && (
            <ExpensesPage 
              expenses={expenses}
              vehicleServices={vehicleServices}
              vehicles={vehicles}
              fetchData={fetchData}
              showToast={showToast}
            />
          )}

          {activeTab === 'map-tracking' && (
            <MapTrackingPage 
              vehicleLocations={vehicleLocations}
            />
          )}

          {activeTab === 'leave-approvals' && (
            <LeaveApprovalsPage 
              showToast={showToast}
            />
          )}
        </div>

        <footer className="main-footer no-print">
          <span>&copy; {new Date().getFullYear()} Murali Mobility Taxi & Travels Operations Control. All rights reserved.</span>
          <span style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <span>Status: Connected Server</span>
            <span>v2.0.0</span>
          </span>
        </footer>
      </main>
    </>
  );
}
