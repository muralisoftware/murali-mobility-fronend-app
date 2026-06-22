import React, { useState } from 'react';
import DataTable from '../DataTable';

export default function DriversPage({
  drivers,
  fetchData,
  showToast
}) {
  const [viewMode, setViewMode] = useState('list'); // 'list', 'edit', 'add'
  const [editingDriver, setEditingDriver] = useState(null);
  
  // Forms local state
  const [driverForm, setDriverForm] = useState({ name: '', phone: '', license_no: '', aadhaar_no: '', salary: '' });
  const [editForm, setEditForm] = useState({ id: '', name: '', phone: '', license_no: '', aadhaar_no: '', salary: '', availability: true, status: 'Active' });

  const handleEditClick = (driver) => {
    setEditingDriver(driver);
    setEditForm({
      id: driver.id,
      name: driver.name,
      phone: driver.phone,
      license_no: driver.license_no,
      aadhaar_no: driver.aadhaar_no,
      salary: driver.salary,
      availability: driver.availability,
      status: driver.status || 'Active'
    });
    setViewMode('edit');
  };

  const handleAddClick = () => {
    setDriverForm({ name: '', phone: '', license_no: '', aadhaar_no: '', salary: '' });
    setViewMode('add');
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/travel/drivers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...driverForm,
          salary: parseFloat(driverForm.salary || 0)
        }),
      });
      if (res.ok) {
        showToast("Driver profile added successfully!");
        setViewMode('list');
        fetchData();
      } else {
        const err = await res.json();
        showToast(err.detail || "Error adding driver", "error");
      }
    } catch (err) {
      showToast("Error connecting to server", "error");
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/v1/travel/drivers/${editForm.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...editForm,
          salary: parseFloat(editForm.salary || 0)
        }),
      });
      if (res.ok) {
        showToast("Driver profile updated successfully!");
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

  const driverCols = [
    { header: 'Driver Name', accessor: 'name', render: (d) => <strong>{d.name}</strong> },
    { header: 'Phone Number', accessor: 'phone' },
    { header: 'License Plate No', accessor: 'license_no', render: (d) => <code>{d.license_no}</code> },
    { header: 'Aadhaar Card No', accessor: 'aadhaar_no' },
    { header: 'Monthly Salary', accessor: 'salary', render: (d) => `₹${d.salary.toLocaleString()}` },
    { header: 'Duty Roster', accessor: 'availability', render: (d) => (
      <span className={`status-badge ${d.availability ? 'available' : 'in-use'}`}>
        {d.availability ? 'Available' : 'On Trip'}
      </span>
    )},
    { header: 'System Status', accessor: 'status' },
    { header: 'Actions', accessor: 'actions', sortable: false, render: (d) => (
      <button 
        className="btn btn-sm btn-secondary" 
        onClick={(e) => { e.stopPropagation(); handleEditClick(d); }}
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
            ← Back to Driver Roster
          </button>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Driver ID: #{editForm.id}</span>
        </div>

        <div className="glass-card" style={{ maxWidth: '600px', margin: '0 auto', padding: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--card-border)', paddingBottom: '1rem' }}>
            <span style={{ fontSize: '2rem' }}>👨‍✈️</span>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--text-main)' }}>Captain Profile Settings</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Configure licenses, salary, roster, and status</p>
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
              <label>Phone Number</label>
              <input 
                type="text" 
                value={editForm.phone}
                onChange={e => setEditForm({ ...editForm, phone: e.target.value })}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group">
                <label>License No</label>
                <input 
                  type="text" 
                  value={editForm.license_no}
                  onChange={e => setEditForm({ ...editForm, license_no: e.target.value })}
                  placeholder="DL-XXXXXXXX"
                  required
                />
              </div>
              <div className="form-group">
                <label>Aadhaar No</label>
                <input 
                  type="text" 
                  value={editForm.aadhaar_no}
                  onChange={e => setEditForm({ ...editForm, aadhaar_no: e.target.value })}
                  placeholder="XXXX-XXXX-XXXX"
                  required
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Monthly Salary (₹)</label>
              <input 
                type="number" 
                value={editForm.salary}
                onChange={e => setEditForm({ ...editForm, salary: e.target.value })}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
              <div className="form-group">
                <label>Duty Availability</label>
                <select 
                  value={editForm.availability ? 'true' : 'false'}
                  onChange={e => setEditForm({ ...editForm, availability: e.target.value === 'true' })}
                >
                  <option value="true">Available / On-Standby</option>
                  <option value="false">On Trip / Unavailable</option>
                </select>
              </div>
              <div className="form-group">
                <label>Roster Status</label>
                <select 
                  value={editForm.status}
                  onChange={e => setEditForm({ ...editForm, status: e.target.value })}
                >
                  <option value="Active">Active Duty</option>
                  <option value="Inactive">On Leave</option>
                  <option value="Suspended">Suspended</option>
                </select>
              </div>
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
            ← Back to Driver Roster
          </button>
        </div>

        <div className="glass-card" style={{ maxWidth: '600px', margin: '0 auto', padding: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--card-border)', paddingBottom: '1rem' }}>
            <span style={{ fontSize: '2rem' }}>➕</span>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--text-main)' }}>Register New Driver</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Register a new Captain for transport operations</p>
            </div>
          </div>

          <form onSubmit={handleCreateSubmit}>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Full Name</label>
              <input 
                type="text" 
                value={driverForm.name}
                onChange={e => setDriverForm({ ...driverForm, name: e.target.value })}
                placeholder="Full Name"
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Phone Number</label>
              <input 
                type="text" 
                value={driverForm.phone}
                onChange={e => setDriverForm({ ...driverForm, phone: e.target.value })}
                placeholder="Phone number"
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group">
                <label>License No</label>
                <input 
                  type="text" 
                  value={driverForm.license_no}
                  onChange={e => setDriverForm({ ...driverForm, license_no: e.target.value })}
                  placeholder="DL-XXXXXXXX"
                  required
                />
              </div>
              <div className="form-group">
                <label>Aadhaar No</label>
                <input 
                  type="text" 
                  value={driverForm.aadhaar_no}
                  onChange={e => setDriverForm({ ...driverForm, aadhaar_no: e.target.value })}
                  placeholder="XXXX-XXXX-XXXX"
                  required
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label>Monthly Salary (₹)</label>
              <input 
                type="number" 
                value={driverForm.salary}
                onChange={e => setDriverForm({ ...driverForm, salary: e.target.value })}
                placeholder="Salary in INR"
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
                Register Driver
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
          💡 <strong>Tip:</strong> View salaries, availability, and click the edit options button to modify driver settings.
        </p>
        <button className="btn btn-primary" onClick={handleAddClick}>
          + Add Driver
        </button>
      </div>

      <div className="glass-card table-card">
        <DataTable 
          data={drivers} 
          columns={driverCols} 
          searchPlaceholder="Search names, phone, availability..."
        />
      </div>
    </div>
  );
}
