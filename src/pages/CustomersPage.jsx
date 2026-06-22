import React, { useState } from 'react';
import DataTable from '../DataTable';

export default function CustomersPage({
  customers,
  fetchData,
  showToast
}) {
  const [viewMode, setViewMode] = useState('list'); // 'list', 'edit', 'add'
  const [editingCustomer, setEditingCustomer] = useState(null);
  
  // Forms local state
  const [customerForm, setCustomerForm] = useState({ name: '', email: '', phone: '' });
  const [editForm, setEditForm] = useState({ id: '', name: '', email: '', phone: '', status: 'Active' });

  const handleEditClick = (customer) => {
    setEditingCustomer(customer);
    setEditForm({
      id: customer.id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      status: customer.status || 'Active'
    });
    setViewMode('edit');
  };

  const handleAddClick = () => {
    setCustomerForm({ name: '', email: '', phone: '' });
    setViewMode('add');
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/travel/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(customerForm),
      });
      if (res.ok) {
        showToast("Rider profile created successfully!");
        setViewMode('list');
        fetchData();
      } else {
        const err = await res.json();
        showToast(err.detail || "Error creating profile", "error");
      }
    } catch (err) {
      showToast("Error connecting to server", "error");
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/v1/travel/customers/${editForm.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      if (res.ok) {
        showToast("Customer profile updated successfully!");
        setViewMode('list');
        fetchData();
      } else {
        const err = await res.json();
        showToast(err.detail || "Error updating profile", "error");
      }
    } catch (err) {
      showToast("Error connecting to server", "error");
    }
  };

  const customerCols = [
    { header: 'Customer ID', accessor: 'id' },
    { header: 'Customer Name', accessor: 'name', render: (c) => <strong>{c.name}</strong> },
    { header: 'Email Address', accessor: 'email' },
    { header: 'Mobile Number', accessor: 'phone' },
    { header: 'Member Since', accessor: 'created_at', render: (c) => new Date(c.created_at).toLocaleDateString() },
    { header: 'Profile Status', accessor: 'status', render: (c) => (
      <span className={`status-badge ${c.status?.toLowerCase() || 'active'}`}>{c.status || 'Active'}</span>
    )},
    { header: 'Actions', accessor: 'actions', sortable: false, render: (c) => (
      <button 
        className="btn btn-sm btn-secondary" 
        onClick={(e) => { e.stopPropagation(); handleEditClick(c); }}
        style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}
      >
        📝 Edit/View
      </button>
    )}
  ];

  if (viewMode === 'edit') {
    return (
      <div className="tab-pane">
        <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <button 
            onClick={() => setViewMode('list')} 
            className="btn btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            ← Back to Customer Roster
          </button>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Customer ID: #{editForm.id}</span>
        </div>

        <div className="glass-card" style={{ maxWidth: '600px', margin: '0 auto', padding: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--card-border)', paddingBottom: '1rem' }}>
            <span style={{ fontSize: '2rem' }}>👤</span>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--text-main)' }}>Rider Profile Settings</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Inspect details and configure system statuses</p>
            </div>
          </div>

          <form onSubmit={handleEditSubmit}>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Full Name</label>
              <input 
                type="text" 
                value={editForm.name}
                onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Email Address</label>
              <input 
                type="email" 
                value={editForm.email}
                onChange={e => setEditForm({ ...editForm, email: e.target.value })}
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Phone Number</label>
              <input 
                type="text" 
                value={editForm.phone}
                onChange={e => setEditForm({ ...editForm, phone: e.target.value })}
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label>Account Status</label>
              <select 
                value={editForm.status}
                onChange={e => setEditForm({ ...editForm, status: e.target.value })}
              >
                <option value="Active">Active / Verified</option>
                <option value="Suspended">Suspended / Suspicious</option>
              </select>
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
              <button 
                type="button" 
                onClick={() => setViewMode('list')} 
                className="btn btn-secondary" 
                style={{ flex: 1 }}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="btn btn-primary" 
                style={{ flex: 1 }}
              >
                Save Changes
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
          <button 
            onClick={() => setViewMode('list')} 
            className="btn btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            ← Back to Customer Roster
          </button>
        </div>

        <div className="glass-card" style={{ maxWidth: '600px', margin: '0 auto', padding: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--card-border)', paddingBottom: '1rem' }}>
            <span style={{ fontSize: '2rem' }}>➕</span>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--text-main)' }}>Register Customer Profile</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Add a new rider profile into the mobility directory</p>
            </div>
          </div>

          <form onSubmit={handleCreateSubmit}>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Full Name</label>
              <input 
                type="text" 
                value={customerForm.name}
                onChange={e => setCustomerForm({ ...customerForm, name: e.target.value })}
                placeholder="John Doe"
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Email Address</label>
              <input 
                type="email" 
                value={customerForm.email}
                onChange={e => setCustomerForm({ ...customerForm, email: e.target.value })}
                placeholder="john@example.com"
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label>Phone Number</label>
              <input 
                type="text" 
                value={customerForm.phone}
                onChange={e => setCustomerForm({ ...customerForm, phone: e.target.value })}
                placeholder="9876543210"
                required
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
              <button 
                type="button" 
                onClick={() => setViewMode('list')} 
                className="btn btn-secondary" 
                style={{ flex: 1 }}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="btn btn-primary" 
                style={{ flex: 1 }}
              >
                Create Rider Profile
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
          💡 <strong>Tip:</strong> Click the edit actions button next to a customer profile to modify status settings.
        </p>
        <button className="btn btn-primary" onClick={handleAddClick}>
          + Add Customer
        </button>
      </div>

      <div className="glass-card table-card">
        <DataTable 
          data={customers} 
          columns={customerCols} 
          searchPlaceholder="Search names, phone numbers, status..."
        />
      </div>
    </div>
  );
}
