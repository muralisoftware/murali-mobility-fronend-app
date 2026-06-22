import React, { useState, useEffect } from 'react';
import DataTable from '../DataTable';

export default function ExpensesPage({
  expenses = [],
  vehicleServices = [],
  vehicles = [],
  fetchData,
  showToast
}) {
  const [subTab, setSubTab] = useState('service'); // 'service', 'fuel', 'emi', 'other'
  const [showModal, setShowModal] = useState(null); // null, 'add-service', 'add-fuel', 'add-emi', 'add-other'

  // EMI Loans state stored in localStorage
  const [emiLoans, setEmiLoans] = useState([]);

  // Initialize Default Loans if none exist in localStorage
  useEffect(() => {
    const saved = localStorage.getItem('murali_vehicle_emis');
    if (saved) {
      setEmiLoans(JSON.parse(saved));
    } else {
      const defaults = [
        {
          id: 1,
          vehicle_no: vehicles[0]?.vehicle_no || 'TN02CD5678',
          bank: 'SBI Commercial Loan',
          loan_amount: 1500000,
          emi_amount: 32000,
          tenure: 60,
          paid: 24,
          interest_rate: 8.5,
          next_due: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0]
        },
        {
          id: 2,
          vehicle_no: vehicles[1]?.vehicle_no || 'TN01AB1234',
          bank: 'HDFC Auto Finance',
          loan_amount: 600000,
          emi_amount: 14500,
          tenure: 48,
          paid: 18,
          interest_rate: 9.0,
          next_due: new Date(Date.now() + 20 * 86400000).toISOString().split('T')[0]
        }
      ];
      setEmiLoans(defaults);
      localStorage.setItem('murali_vehicle_emis', JSON.stringify(defaults));
    }
  }, [vehicles]);

  const saveLoans = (updated) => {
    setEmiLoans(updated);
    localStorage.setItem('murali_vehicle_emis', JSON.stringify(updated));
  };

  // Forms State
  const [serviceForm, setServiceForm] = useState({
    vehicle_id: '',
    service_date: new Date().toISOString().split('T')[0],
    cost: '',
    description: '',
    next_service_date: ''
  });

  const [fuelForm, setFuelForm] = useState({
    vehicle_no: '',
    fuel_type: 'Petrol',
    liters: '',
    rate: '',
    total_cost: '',
    odometer: '',
    station: '',
    date: new Date().toISOString().split('T')[0]
  });

  const [loanForm, setLoanForm] = useState({
    vehicle_no: '',
    bank: '',
    loan_amount: '',
    emi_amount: '',
    tenure: '',
    interest_rate: '',
    start_date: new Date().toISOString().split('T')[0],
    paid: '0'
  });

  const [otherForm, setOtherForm] = useState({
    type: 'Driver Allowance',
    amount: '',
    description: '',
    date: new Date().toISOString().split('T')[0]
  });

  // Calculate quick stats
  const totalServiceSpend = vehicleServices.reduce((sum, s) => sum + (s.cost || 0), 0);
  const totalFuelSpend = expenses.filter(e => e.type === 'Fuel').reduce((sum, e) => sum + (e.amount || 0), 0);
  const totalEmiSpend = expenses.filter(e => e.type === 'EMI' || e.type === 'Vehicle Loan EMI').reduce((sum, e) => sum + (e.amount || 0), 0);
  const totalOtherSpend = expenses.filter(e => e.type !== 'Fuel' && e.type !== 'EMI' && e.type !== 'Vehicle Loan EMI').reduce((sum, e) => sum + (e.amount || 0), 0);

  const totalOutstandingDebt = emiLoans.reduce((sum, l) => sum + ((l.loan_amount - (l.emi_amount * l.paid)) > 0 ? (l.loan_amount - (l.emi_amount * l.paid)) : 0), 0);

  // Helper selectors
  const selectVehicles = vehicles.length > 0 ? vehicles : [
    { id: 1, vehicle_no: 'TN02CD5678', model: 'Innova Crysta' },
    { id: 2, vehicle_no: 'TN01AB1234', model: 'Swift Dzire' }
  ];

  // Forms Submits
  const handleServiceSubmit = async (e) => {
    e.preventDefault();
    if (!serviceForm.vehicle_id) {
      showToast("Please select a vehicle", "error");
      return;
    }
    try {
      const res = await fetch('/api/v1/travel/vehicle-services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicle_id: parseInt(serviceForm.vehicle_id),
          service_date: serviceForm.service_date,
          cost: parseFloat(serviceForm.cost),
          description: serviceForm.description,
          next_service_date: serviceForm.next_service_date || null
        })
      });
      if (res.ok) {
        showToast("Service log & expense added successfully!");
        setShowModal(null);
        setServiceForm({
          vehicle_id: '',
          service_date: new Date().toISOString().split('T')[0],
          cost: '',
          description: '',
          next_service_date: ''
        });
        fetchData();
      } else {
        const err = await res.json();
        showToast(err.detail || "Error saving service details", "error");
      }
    } catch (err) {
      showToast("Error connecting to database", "error");
    }
  };

  const handleFuelSubmit = async (e) => {
    e.preventDefault();
    if (!fuelForm.vehicle_no) {
      showToast("Please select a vehicle", "error");
      return;
    }
    const cost = parseFloat(fuelForm.total_cost) || (parseFloat(fuelForm.liters) * parseFloat(fuelForm.rate));
    try {
      const res = await fetch('/api/v1/travel/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'Fuel',
          amount: cost,
          description: `Fuel refill: ${fuelForm.liters}L of ${fuelForm.fuel_type} @ ₹${fuelForm.rate}/L at ${fuelForm.station || 'Local Station'}. Odometer: ${fuelForm.odometer || 'N/A'} KM. Ref: ${fuelForm.vehicle_no}`,
          date: fuelForm.date
        })
      });
      if (res.ok) {
        showToast("Fuel expense logged successfully!");
        setShowModal(null);
        setFuelForm({
          vehicle_no: '',
          fuel_type: 'Petrol',
          liters: '',
          rate: '',
          total_cost: '',
          odometer: '',
          station: '',
          date: new Date().toISOString().split('T')[0]
        });
        fetchData();
      } else {
        const err = await res.json();
        showToast(err.detail || "Error logging fuel expense", "error");
      }
    } catch (err) {
      showToast("Error connecting to server", "error");
    }
  };

  const handleLoanSubmit = (e) => {
    e.preventDefault();
    if (!loanForm.vehicle_no) {
      showToast("Please select a vehicle", "error");
      return;
    }
    const nextDue = new Date();
    nextDue.setMonth(nextDue.getMonth() + 1);
    
    const newLoan = {
      id: Date.now(),
      vehicle_no: loanForm.vehicle_no,
      bank: loanForm.bank,
      loan_amount: parseFloat(loanForm.loan_amount),
      emi_amount: parseFloat(loanForm.emi_amount),
      tenure: parseInt(loanForm.tenure),
      paid: parseInt(loanForm.paid) || 0,
      interest_rate: parseFloat(loanForm.interest_rate) || 8.5,
      next_due: nextDue.toISOString().split('T')[0]
    };
    saveLoans([...emiLoans, newLoan]);
    showToast("EMI details and loan schedule configured!");
    setShowModal(null);
    setLoanForm({
      vehicle_no: '',
      bank: '',
      loan_amount: '',
      emi_amount: '',
      tenure: '',
      interest_rate: '',
      start_date: new Date().toISOString().split('T')[0],
      paid: '0'
    });
  };

  const handlePayEmi = async (loan) => {
    if (loan.paid >= loan.tenure) {
      showToast("Loan is fully paid and cleared!", "success");
      return;
    }
    try {
      const res = await fetch('/api/v1/travel/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'Vehicle Loan EMI',
          amount: loan.emi_amount,
          description: `EMI Payment for ${loan.vehicle_no}: Installment #${loan.paid + 1} of ${loan.tenure} to ${loan.bank}`,
          date: new Date().toISOString().split('T')[0]
        })
      });
      if (res.ok) {
        // Increment paid EMIs count in dynamic loans state
        const updated = emiLoans.map(l => {
          if (l.id === loan.id) {
            const nextDue = new Date(l.next_due);
            nextDue.setMonth(nextDue.getMonth() + 1);
            return {
              ...l,
              paid: l.paid + 1,
              next_due: nextDue.toISOString().split('T')[0]
            };
          }
          return l;
        });
        saveLoans(updated);
        showToast(`EMI of ₹${loan.emi_amount.toLocaleString()} paid successfully!`);
        fetchData();
      } else {
        const err = await res.json();
        showToast(err.detail || "Error recording EMI payment", "error");
      }
    } catch (err) {
      showToast("Error connecting to server", "error");
    }
  };

  const handleOtherSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/travel/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: otherForm.type,
          amount: parseFloat(otherForm.amount),
          description: otherForm.description,
          date: otherForm.date
        })
      });
      if (res.ok) {
        showToast("General expense recorded!");
        setShowModal(null);
        setOtherForm({
          type: 'Driver Allowance',
          amount: '',
          description: '',
          date: new Date().toISOString().split('T')[0]
        });
        fetchData();
      } else {
        const err = await res.json();
        showToast(err.detail || "Error recording expense", "error");
      }
    } catch (err) {
      showToast("Error connecting to server", "error");
    }
  };

  // Tables Columns
  const serviceCols = [
    { header: 'Vehicle Number', accessor: 'vehicle_id', render: (s) => {
      const v = vehicles.find(item => item.id === s.vehicle_id);
      return <strong>{v ? v.vehicle_no : `Vehicle #${s.vehicle_id}`}</strong>;
    }},
    { header: 'Service Date', accessor: 'service_date' },
    { header: 'Service Cost', accessor: 'cost', render: (s) => <strong style={{ color: 'var(--danger)' }}>₹{s.cost.toLocaleString()}</strong> },
    { header: 'Next Service Due', accessor: 'next_service_date', render: (s) => s.next_service_date ? (
      <span style={{ color: new Date(s.next_service_date) < new Date() ? 'var(--danger)' : 'var(--text-main)', fontWeight: '600' }}>
        {s.next_service_date}
      </span>
    ) : 'N/A' },
    { header: 'Remarks / Scope', accessor: 'description', render: (s) => s.description || 'Routine service' }
  ];

  const fuelCols = [
    { header: 'Log Date', accessor: 'date' },
    { header: 'Details / Vehicle / station', accessor: 'description', render: (f) => f.description },
    { header: 'Total Spend', accessor: 'amount', render: (f) => <strong style={{ color: 'var(--text-main)' }}>₹{f.amount.toLocaleString()}</strong> }
  ];

  const emiCols = [
    { header: 'Vehicle Plate', accessor: 'vehicle_no', render: (l) => <strong>{l.vehicle_no}</strong> },
    { header: 'Bank Lender', accessor: 'bank' },
    { header: 'Loan Amount', accessor: 'loan_amount', render: (l) => `₹${l.loan_amount.toLocaleString()}` },
    { header: 'Interest Rate', accessor: 'interest_rate', render: (l) => `${l.interest_rate}%` },
    { header: 'Monthly EMI', accessor: 'emi_amount', render: (l) => <strong>₹{l.emi_amount.toLocaleString()}</strong> },
    { header: 'Tenure Paid Progress', accessor: 'paid', render: (l) => {
      const pct = Math.min((l.paid / l.tenure) * 100, 100);
      return (
        <div style={{ width: '100px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', marginBottom: '2px', fontWeight: 'bold' }}>
            <span>{l.paid}/{l.tenure} m</span>
            <span>{pct.toFixed(0)}%</span>
          </div>
          <div style={{ height: '4px', background: 'var(--progress-track)', borderRadius: '2px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${pct}%`, background: 'var(--success)' }} />
          </div>
        </div>
      );
    }},
    { header: 'Next Due Date', accessor: 'next_due' },
    { header: 'Action Payment', accessor: 'action', sortable: false, render: (l) => (
      <button 
        className="btn btn-sm btn-success" 
        onClick={() => handlePayEmi(l)}
        disabled={l.paid >= l.tenure}
        style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}
      >
        Pay EMI
      </button>
    )}
  ];

  const otherCols = [
    { header: 'Expense Category', accessor: 'type', render: (o) => <strong>{o.type}</strong> },
    { header: 'Spend Date', accessor: 'date' },
    { header: 'Total Value', accessor: 'amount', render: (o) => <strong style={{ color: 'var(--text-main)' }}>₹{o.amount.toLocaleString()}</strong> },
    { header: 'Description Remarks', accessor: 'description', render: (o) => o.description || 'N/A' }
  ];

  return (
    <div className="tab-pane" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* ── KPI Summary Banner ─────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>
        
        <div className="glass-card" style={{ borderLeft: '4px solid var(--danger)', display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem' }}>
          <span style={{ fontSize: '2rem' }}>🔧</span>
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Maintenance cost</div>
            <strong style={{ fontSize: '1.25rem', color: 'var(--text-main)' }}>₹{totalServiceSpend.toLocaleString()}</strong>
          </div>
        </div>

        <div className="glass-card" style={{ borderLeft: '4px solid var(--warning)', display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem' }}>
          <span style={{ fontSize: '2rem' }}>⛽</span>
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Petrol / Fuel Cost</div>
            <strong style={{ fontSize: '1.25rem', color: 'var(--text-main)' }}>₹{totalFuelSpend.toLocaleString()}</strong>
          </div>
        </div>

        <div className="glass-card" style={{ borderLeft: '4px solid var(--success)', display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem' }}>
          <span style={{ fontSize: '2rem' }}>🏦</span>
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase' }}>EMI Payments Paid</div>
            <strong style={{ fontSize: '1.25rem', color: 'var(--text-main)' }}>₹{totalEmiSpend.toLocaleString()}</strong>
          </div>
        </div>

        <div className="glass-card" style={{ borderLeft: '4px solid var(--primary)', display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem' }}>
          <span style={{ fontSize: '2rem' }}>📉</span>
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Remaining Loan Debt</div>
            <strong style={{ fontSize: '1.25rem', color: 'var(--primary)' }}>₹{totalOutstandingDebt.toLocaleString()}</strong>
          </div>
        </div>

      </div>

      {/* ── Sub-Navigation tabs ─────────────────────────────────── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', borderBottom: '1px solid var(--card-border)', paddingBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.4rem', background: 'var(--bg-widget)', padding: '0.2rem', borderRadius: '10px', border: '1px solid var(--card-border)' }}>
          <button 
            className={`btn btn-sm ${subTab === 'service' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSubTab('service')}
            style={{ padding: '0.45rem 1rem', display: 'flex', alignItems: 'center', gap: '0.4rem', border: 'none' }}
          >
            🔧 Maintenance
          </button>
          <button 
            className={`btn btn-sm ${subTab === 'fuel' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSubTab('fuel')}
            style={{ padding: '0.45rem 1rem', display: 'flex', alignItems: 'center', gap: '0.4rem', border: 'none' }}
          >
            ⛽ Fuel Refills
          </button>
          <button 
            className={`btn btn-sm ${subTab === 'emi' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSubTab('emi')}
            style={{ padding: '0.45rem 1rem', display: 'flex', alignItems: 'center', gap: '0.4rem', border: 'none' }}
          >
            🏦 Vehicle EMIs
          </button>
          <button 
            className={`btn btn-sm ${subTab === 'other' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSubTab('other')}
            style={{ padding: '0.45rem 1rem', display: 'flex', alignItems: 'center', gap: '0.4rem', border: 'none' }}
          >
            💸 Other Expenses
          </button>
        </div>

        <div>
          {subTab === 'service' && (
            <button className="btn btn-primary" onClick={() => setShowModal('add-service')}>
              + Log Maintenance Service
            </button>
          )}
          {subTab === 'fuel' && (
            <button className="btn btn-primary" onClick={() => setShowModal('add-fuel')} style={{ backgroundColor: 'var(--primary)', color: 'white' }}>
              + Log Petrol refill
            </button>
          )}
          {subTab === 'emi' && (
            <button className="btn btn-primary" onClick={() => setShowModal('add-emi')}>
              + Add Vehicle Loan
            </button>
          )}
          {subTab === 'other' && (
            <button className="btn btn-primary" onClick={() => setShowModal('add-other')}>
              + Log General Expense
            </button>
          )}
        </div>
      </div>

      {/* ── Tab Content Tables ──────────────────────────────────── */}
      <div className="glass-card table-card">
        {subTab === 'service' && (
          <DataTable 
            data={vehicleServices}
            columns={serviceCols}
            searchPlaceholder="Search maintenance, service description, dates..."
          />
        )}
        {subTab === 'fuel' && (
          <DataTable 
            data={expenses.filter(e => e.type === 'Fuel')}
            columns={fuelCols}
            searchPlaceholder="Search fuel refuels, vehicle number, fuel stations..."
          />
        )}
        {subTab === 'emi' && (
          <DataTable 
            data={emiLoans}
            columns={emiCols}
            searchPlaceholder="Search vehicle numbers, bank lenders, Loan details..."
          />
        )}
        {subTab === 'other' && (
          <DataTable 
            data={expenses.filter(e => e.type !== 'Fuel' && e.type !== 'EMI' && e.type !== 'Vehicle Loan EMI')}
            columns={otherCols}
            searchPlaceholder="Search toll fees, allowances, custom logs..."
          />
        )}
      </div>

      {/* ─── MODALS ─────────────────────────────────────────────── */}
      
      {/* 1. Modal Log Service */}
      {showModal === 'add-service' && (
        <div className="modal-overlay">
          <div className="modal-body">
            <h3 className="modal-title">🔧 Log Maintenance Service</h3>
            <form onSubmit={handleServiceSubmit}>
              <div className="form-group">
                <label>Select Fleet Vehicle</label>
                <select 
                  value={serviceForm.vehicle_id}
                  onChange={e => setServiceForm({ ...serviceForm, vehicle_id: e.target.value })}
                  required
                >
                  <option value="">-- Choose Vehicle --</option>
                  {selectVehicles.map(v => (
                    <option key={v.id} value={v.id}>{v.vehicle_no} - {v.model}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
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
                    step="any"
                    value={serviceForm.cost}
                    onChange={e => setServiceForm({ ...serviceForm, cost: e.target.value })}
                    placeholder="e.g. 4500"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Next Service Reminder Date (Optional)</label>
                <input 
                  type="date"
                  value={serviceForm.next_service_date}
                  onChange={e => setServiceForm({ ...serviceForm, next_service_date: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Service Description / Remarks</label>
                <textarea 
                  value={serviceForm.description}
                  onChange={e => setServiceForm({ ...serviceForm, description: e.target.value })}
                  placeholder="e.g. Front brake pads replacement & engine oil flush"
                  rows={3}
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Log Service & Spend</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Modal Log Fuel Refill */}
      {showModal === 'add-fuel' && (
        <div className="modal-overlay">
          <div className="modal-body">
            <h3 className="modal-title">⛽ Log Petrol / Fuel Refill</h3>
            <form onSubmit={handleFuelSubmit}>
              <div className="form-group">
                <label>Select Fleet Vehicle</label>
                <select 
                  value={fuelForm.vehicle_no}
                  onChange={e => setFuelForm({ ...fuelForm, vehicle_no: e.target.value })}
                  required
                >
                  <option value="">-- Choose Vehicle --</option>
                  {selectVehicles.map(v => (
                    <option key={v.id} value={v.vehicle_no}>{v.vehicle_no} - {v.model}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>Fuel Type</label>
                  <select 
                    value={fuelForm.fuel_type}
                    onChange={e => setFuelForm({ ...fuelForm, fuel_type: e.target.value })}
                  >
                    <option value="Petrol">Petrol</option>
                    <option value="Diesel">Diesel</option>
                    <option value="CNG">CNG</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Date Refilled</label>
                  <input 
                    type="date"
                    value={fuelForm.date}
                    onChange={e => setFuelForm({ ...fuelForm, date: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>Liters Refilled</label>
                  <input 
                    type="number"
                    step="any"
                    value={fuelForm.liters}
                    onChange={e => setFuelForm({ ...fuelForm, liters: e.target.value })}
                    placeholder="e.g. 42.5"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Rate Per Liter (₹)</label>
                  <input 
                    type="number"
                    step="any"
                    value={fuelForm.rate}
                    onChange={e => setFuelForm({ ...fuelForm, rate: e.target.value })}
                    placeholder="e.g. 102.6"
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>Current Odometer (KM)</label>
                  <input 
                    type="number"
                    value={fuelForm.odometer}
                    onChange={e => setFuelForm({ ...fuelForm, odometer: e.target.value })}
                    placeholder="e.g. 24890"
                  />
                </div>
                <div className="form-group">
                  <label>Fuel Station (Optional)</label>
                  <input 
                    type="text"
                    value={fuelForm.station}
                    onChange={e => setFuelForm({ ...fuelForm, station: e.target.value })}
                    placeholder="e.g. HP Petrol bunk, Chennai"
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Total Cost (Calculated automatically if empty)</label>
                <input 
                  type="number"
                  step="any"
                  value={fuelForm.total_cost}
                  onChange={e => setFuelForm({ ...fuelForm, total_cost: e.target.value })}
                  placeholder={fuelForm.liters && fuelForm.rate ? `Estimated: ₹${(parseFloat(fuelForm.liters) * parseFloat(fuelForm.rate)).toFixed(2)}` : 'e.g. 4360'}
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Log Fuel Refill</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Add Loan EMI modal */}
      {showModal === 'add-emi' && (
        <div className="modal-overlay">
          <div className="modal-body">
            <h3 className="modal-title">🏦 Configure Vehicle Loan Schedule</h3>
            <form onSubmit={handleLoanSubmit}>
              <div className="form-group">
                <label>Select Loan Vehicle</label>
                <select 
                  value={loanForm.vehicle_no}
                  onChange={e => setLoanForm({ ...loanForm, vehicle_no: e.target.value })}
                  required
                >
                  <option value="">-- Choose Vehicle --</option>
                  {selectVehicles.map(v => (
                    <option key={v.id} value={v.vehicle_no}>{v.vehicle_no} - {v.model}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>Lender Bank</label>
                  <input 
                    type="text"
                    value={loanForm.bank}
                    onChange={e => setLoanForm({ ...loanForm, bank: e.target.value })}
                    placeholder="e.g. SBI Commercial Finance"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Interest Rate (%)</label>
                  <input 
                    type="number"
                    step="any"
                    value={loanForm.interest_rate}
                    onChange={e => setLoanForm({ ...loanForm, interest_rate: e.target.value })}
                    placeholder="e.g. 8.5"
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>Sanctioned Loan Amount (₹)</label>
                  <input 
                    type="number"
                    value={loanForm.loan_amount}
                    onChange={e => setLoanForm({ ...loanForm, loan_amount: e.target.value })}
                    placeholder="e.g. 1200000"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Monthly EMI Amount (₹)</label>
                  <input 
                    type="number"
                    value={loanForm.emi_amount}
                    onChange={e => setLoanForm({ ...loanForm, emi_amount: e.target.value })}
                    placeholder="e.g. 26000"
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>Tenure Duration (Months)</label>
                  <input 
                    type="number"
                    value={loanForm.tenure}
                    onChange={e => setLoanForm({ ...loanForm, tenure: e.target.value })}
                    placeholder="e.g. 60"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Installments Already Paid</label>
                  <input 
                    type="number"
                    value={loanForm.paid}
                    onChange={e => setLoanForm({ ...loanForm, paid: e.target.value })}
                    placeholder="e.g. 12"
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Loan Schedule</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Log General Expense */}
      {showModal === 'add-other' && (
        <div className="modal-overlay">
          <div className="modal-body">
            <h3 className="modal-title">💸 Record General Expense</h3>
            <form onSubmit={handleOtherSubmit}>
              <div className="form-group">
                <label>Expense Type</label>
                <select 
                  value={otherForm.type}
                  onChange={e => setOtherForm({ ...otherForm, type: e.target.value })}
                >
                  <option value="Driver Allowance">Driver Allowance</option>
                  <option value="Insurance">Insurance Renewal</option>
                  <option value="Toll">Toll Expense</option>
                  <option value="Office Expense">Office / Miscellaneous</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>Expense Cost (₹)</label>
                  <input 
                    type="number"
                    step="any"
                    value={otherForm.amount}
                    onChange={e => setOtherForm({ ...otherForm, amount: e.target.value })}
                    placeholder="e.g. 1500"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Record Date</label>
                  <input 
                    type="date"
                    value={otherForm.date}
                    onChange={e => setOtherForm({ ...otherForm, date: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Description / Details</label>
                <textarea 
                  value={otherForm.description}
                  onChange={e => setOtherForm({ ...otherForm, description: e.target.value })}
                  placeholder="e.g. Permit renewal allowance given to Captain Murali"
                  rows={3}
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Record Expense</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
