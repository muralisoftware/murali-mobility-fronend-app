import React, { useState } from 'react';
import DataTable from '../DataTable';

export default function VehiclesPage({
  vehicles,
  fetchData,
  showToast
}) {
  const [viewMode, setViewMode] = useState('list'); // 'list', 'edit', 'add', 'log-service'
  const [editingVehicle, setEditingVehicle] = useState(null);

  // Forms local state
  const [vehicleForm, setVehicleForm] = useState({
    vehicle_no: '',
    type: 'Sedan',
    model: '',
    insurance_expiry: '',
    permit_expiry: '',
    service_due_date: '',
  });

  const [editForm, setEditForm] = useState({
    id: '',
    vehicle_no: '',
    type: 'Sedan',
    model: '',
    insurance_expiry: '',
    permit_expiry: '',
    service_due_date: '',
    status: 'Available'
  });

  const [serviceForm, setServiceForm] = useState({
    vehicle_id: '',
    service_date: new Date().toISOString().split('T')[0],
    cost: '',
    description: '',
    next_service_date: '',
  });

  const handleEditClick = (vehicle) => {
    setEditingVehicle(vehicle);
    setEditForm({
      id: vehicle.id,
      vehicle_no: vehicle.vehicle_no,
      type: vehicle.type,
      model: vehicle.model,
      insurance_expiry: vehicle.insurance_expiry || '',
      permit_expiry: vehicle.permit_expiry || '',
      service_due_date: vehicle.service_due_date || '',
      status: vehicle.status || 'Available'
    });
    setViewMode('edit');
  };

  const handleAddClick = () => {
    setVehicleForm({
      vehicle_no: '',
      type: 'Sedan',
      model: '',
      insurance_expiry: '',
      permit_expiry: '',
      service_due_date: '',
    });
    setViewMode('add');
  };

  const handleLogServiceClick = () => {
    setServiceForm({
      vehicle_id: '',
      service_date: new Date().toISOString().split('T')[0],
      cost: '',
      description: '',
      next_service_date: '',
    });
    setViewMode('log-service');
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/travel/vehicles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...vehicleForm,
          insurance_expiry: vehicleForm.insurance_expiry || null,
          permit_expiry: vehicleForm.permit_expiry || null,
          service_due_date: vehicleForm.service_due_date || null,
        }),
      });
      if (res.ok) {
        showToast("Vehicle fleet updated successfully!");
        setViewMode('list');
        fetchData();
      } else {
        const err = await res.json();
        showToast(err.detail || "Error adding vehicle", "error");
      }
    } catch (err) {
      showToast("Error connecting to server", "error");
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/v1/travel/vehicles/${editForm.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...editForm,
          insurance_expiry: editForm.insurance_expiry || null,
          permit_expiry: editForm.permit_expiry || null,
          service_due_date: editForm.service_due_date || null,
        }),
      });
      if (res.ok) {
        showToast("Vehicle fleet updated successfully!");
        setViewMode('list');
        fetchData();
      } else {
        const err = await res.json();
        showToast(err.detail || "Error updating vehicle", "error");
      }
    } catch (err) {
      showToast("Error connecting to server", "error");
    }
  };

  const handleLogServiceSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/travel/vehicle-services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...serviceForm,
          vehicle_id: parseInt(serviceForm.vehicle_id),
          cost: parseFloat(serviceForm.cost),
          next_service_date: serviceForm.next_service_date || null,
        }),
      });
      if (res.ok) {
        showToast("Service log & expense added successfully!");
        setViewMode('list');
        fetchData();
      } else {
        const err = await res.json();
        showToast(err.detail || "Error logging service", "error");
      }
    } catch (err) {
      showToast("Error connecting to server", "error");
    }
  };

  const vehicleCols = [
    { header: 'License Plate', accessor: 'vehicle_no', render: (v) => <strong>{v.vehicle_no}</strong> },
    { header: 'Model Name', accessor: 'model' },
    { header: 'Class Category', accessor: 'type' },
    { header: 'Insurance Expiry', accessor: 'insurance_expiry', render: (v) => v.insurance_expiry || 'N/A' },
    { header: 'Permit Expiry', accessor: 'permit_expiry', render: (v) => v.permit_expiry || 'N/A' },
    { header: 'Service Due Date', accessor: 'service_due_date', render: (v) => (
      <span style={{ color: v.service_due_date && new Date(v.service_due_date) < new Date() ? 'var(--danger)' : 'inherit' }}>
        {v.service_due_date || 'N/A'}
      </span>
    )},
    { header: 'Fleet Status', accessor: 'status', render: (v) => (
      <span className={`status-badge ${v.status.toLowerCase().replace(' ', '-')}`}>{v.status}</span>
    )},
    { header: 'Actions', accessor: 'actions', sortable: false, render: (v) => (
      <button 
        className="btn btn-sm btn-secondary" 
        onClick={(e) => { e.stopPropagation(); handleEditClick(v); }}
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
            ← Back to Fleet List
          </button>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Vehicle ID: #{editForm.id}</span>
        </div>

        <div className="glass-card" style={{ maxWidth: '600px', margin: '0 auto', padding: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--card-border)', paddingBottom: '1rem' }}>
            <span style={{ fontSize: '2rem' }}>🚗</span>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--text-main)' }}>Fleet Vehicle Settings</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Update vehicle information, expiry warnings, and status</p>
            </div>
          </div>

          <form onSubmit={handleEditSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group">
                <label>Vehicle License Plate</label>
                <input 
                  type="text" 
                  value={editForm.vehicle_no}
                  onChange={e => setEditForm({ ...editForm, vehicle_no: e.target.value })}
                  placeholder="TN01AB1234"
                  required
                />
              </div>
              <div className="form-group">
                <label>Vehicle Class</label>
                <select 
                  value={editForm.type}
                  onChange={e => setEditForm({ ...editForm, type: e.target.value })}
                >
                  <option value="Hatchback">Hatchback</option>
                  <option value="Sedan">Sedan</option>
                  <option value="SUV">SUV</option>
                  <option value="Luxury">Luxury</option>
                </select>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Vehicle Model</label>
              <input 
                type="text" 
                value={editForm.model}
                onChange={e => setEditForm({ ...editForm, model: e.target.value })}
                placeholder="Toyota Innova / Maruti Dzire"
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group">
                <label>Insurance Expiry Date</label>
                <input 
                  type="date" 
                  value={editForm.insurance_expiry}
                  onChange={e => setEditForm({ ...editForm, insurance_expiry: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Permit Expiry Date</label>
                <input 
                  type="date" 
                  value={editForm.permit_expiry}
                  onChange={e => setEditForm({ ...editForm, permit_expiry: e.target.value })}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
              <div className="form-group">
                <label>Next Service Date</label>
                <input 
                  type="date" 
                  value={editForm.service_due_date}
                  onChange={e => setEditForm({ ...editForm, service_due_date: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Fleet Status</label>
                <select 
                  value={editForm.status}
                  onChange={e => setEditForm({ ...editForm, status: e.target.value })}
                >
                  <option value="Available">Available</option>
                  <option value="In Use">In Use</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Out of Service">Out of Service</option>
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
            ← Back to Fleet List
          </button>
        </div>

        <div className="glass-card" style={{ maxWidth: '600px', margin: '0 auto', padding: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--card-border)', paddingBottom: '1rem' }}>
            <span style={{ fontSize: '2rem' }}>➕</span>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--text-main)' }}>Add Vehicle to Fleet</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Register a new vehicle into the transportation fleet</p>
            </div>
          </div>

          <form onSubmit={handleCreateSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group">
                <label>Vehicle License Plate</label>
                <input 
                  type="text" 
                  value={vehicleForm.vehicle_no}
                  onChange={e => setVehicleForm({ ...vehicleForm, vehicle_no: e.target.value })}
                  placeholder="TN01AB1234"
                  required
                />
              </div>
              <div className="form-group">
                <label>Vehicle Class</label>
                <select 
                  value={vehicleForm.type}
                  onChange={e => setVehicleForm({ ...vehicleForm, type: e.target.value })}
                >
                  <option value="Hatchback">Hatchback</option>
                  <option value="Sedan">Sedan</option>
                  <option value="SUV">SUV</option>
                  <option value="Luxury">Luxury</option>
                </select>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Vehicle Model</label>
              <input 
                type="text" 
                value={vehicleForm.model}
                onChange={e => setVehicleForm({ ...vehicleForm, model: e.target.value })}
                placeholder="Toyota Innova / Maruti Dzire"
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group">
                <label>Insurance Expiry Date</label>
                <input 
                  type="date" 
                  value={vehicleForm.insurance_expiry}
                  onChange={e => setVehicleForm({ ...vehicleForm, insurance_expiry: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Permit Expiry Date</label>
                <input 
                  type="date" 
                  value={vehicleForm.permit_expiry}
                  onChange={e => setVehicleForm({ ...vehicleForm, permit_expiry: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label>Next Service Date</label>
              <input 
                type="date" 
                value={vehicleForm.service_due_date}
                onChange={e => setVehicleForm({ ...vehicleForm, service_due_date: e.target.value })}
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
                Add Vehicle
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (viewMode === 'log-service') {
    return (
      <div className="tab-pane">
        <div style={{ marginBottom: '1.5rem' }}>
          <button 
            onClick={() => setViewMode('list')} 
            className="btn btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            ← Back to Fleet List
          </button>
        </div>

        <div className="glass-card" style={{ maxWidth: '600px', margin: '0 auto', padding: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--card-border)', paddingBottom: '1rem' }}>
            <span style={{ fontSize: '2rem' }}>🛠️</span>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--text-main)' }}>Record Vehicle Service</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Log maintenance history and update service schedules</p>
            </div>
          </div>

          <form onSubmit={handleLogServiceSubmit}>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Select Fleet Vehicle</label>
              <select 
                value={serviceForm.vehicle_id}
                onChange={e => setServiceForm({ ...serviceForm, vehicle_id: e.target.value })}
                required
              >
                <option value="">-- Choose Vehicle --</option>
                {vehicles.map(v => (
                  <option key={v.id} value={v.id}>{v.model} [{v.vehicle_no}]</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group">
                <label>Service Date</label>
                <input 
                  type="date" 
                  value={serviceForm.service_date}
                  onChange={e => setServiceForm({ ...serviceForm, service_date: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Service Cost (₹)</label>
                <input 
                  type="number" 
                  value={serviceForm.cost}
                  onChange={e => setServiceForm({ ...serviceForm, cost: e.target.value })}
                  placeholder="Service Bill Amount"
                  required
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Next Recommended Service Date</label>
              <input 
                type="date" 
                value={serviceForm.next_service_date}
                onChange={e => setServiceForm({ ...serviceForm, next_service_date: e.target.value })}
              />
            </div>

            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label>Work Carried Out / Remarks</label>
              <textarea 
                value={serviceForm.description}
                onChange={e => setServiceForm({ ...serviceForm, description: e.target.value })}
                placeholder="Engine oil change, wheel alignment, brake pads..."
                rows={3}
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
                Save Service Record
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
          💡 <strong>Tip:</strong> Keep track of next service dates and click the edit options button to modify vehicle details.
        </p>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={handleLogServiceClick}>
            🛠️ Log Service
          </button>
          <button className="btn btn-primary" onClick={handleAddClick}>
            + Add Vehicle
          </button>
        </div>
      </div>

      <div className="glass-card table-card">
        <DataTable 
          data={vehicles} 
          columns={vehicleCols} 
          searchPlaceholder="Search license plate, model, status..."
        />
      </div>
    </div>
  );
}
