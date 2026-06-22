import React, { useState, useEffect } from 'react';
import DataTable from '../DataTable';

export default function LeaveApprovalsPage({
  showToast
}) {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(false);

  const adminLeaveCols = [
    { header: 'ID', accessor: 'id', render: (l) => `#${l.id}` },
    { header: 'Captain Name', accessor: 'driver.name', render: (l) => (
      <div>
        <strong>{l.driver?.name}</strong>
        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{l.driver?.phone}</div>
      </div>
    ) },
    { header: 'License Plate No', accessor: 'driver.license_no', render: (l) => <code>{l.driver?.license_no}</code> },
    { header: 'Start Date', accessor: 'start_date' },
    { header: 'End Date', accessor: 'end_date' },
    { header: 'Reason', accessor: 'reason', render: (l) => l.reason || 'N/A' },
    { header: 'Status', accessor: 'status', render: (l) => (
      <span className={`status-badge ${l.status.toLowerCase()}`}>{l.status}</span>
    ) },
    { header: 'Actions', accessor: 'actions', sortable: false, render: (l) => (
      l.status === 'Pending' ? (
        <div style={{ display: 'flex', gap: '0.4rem' }}>
          <button 
            className="btn btn-sm btn-success" 
            onClick={() => handleApprove(l.id)}
            style={{ padding: '0.2rem 0.6rem', fontSize: '0.8rem' }}
          >
            Approve
          </button>
          <button 
            className="btn btn-sm btn-danger" 
            onClick={() => handleReject(l.id)}
            style={{ padding: '0.2rem 0.6rem', fontSize: '0.8rem' }}
          >
            Reject
          </button>
        </div>
      ) : (
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '500' }}>Processed</span>
      )
    ) }
  ];

  const fetchLeaves = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/travel/driver-leaves');
      if (res.ok) setLeaves(await res.json());
    } catch (err) {
      console.error("Error loading leave applications:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  const handleApprove = async (id) => {
    try {
      const res = await fetch(`/api/v1/travel/driver-leaves/${id}/approve`, {
        method: 'POST'
      });
      if (res.ok) {
        showToast("Driver leave request approved!");
        fetchLeaves();
      } else {
        showToast("Failed to approve leave request", "error");
      }
    } catch (err) {
      showToast("Error connecting to server", "error");
    }
  };

  const handleReject = async (id) => {
    try {
      const res = await fetch(`/api/v1/travel/driver-leaves/${id}/reject`, {
        method: 'POST'
      });
      if (res.ok) {
        showToast("Driver leave request rejected.");
        fetchLeaves();
      } else {
        showToast("Failed to reject leave request", "error");
      }
    } catch (err) {
      showToast("Error connecting to server", "error");
    }
  };

  return (
    <div className="tab-pane">
      <div style={{ marginBottom: '1.25rem' }}>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          💡 <strong>Duty Roster:</strong> Approving a leave request will automatically set the driver's duty roster to inactive during their period of absence.
        </p>
      </div>

      <div className="glass-card table-card">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
            Loading approvals data...
          </div>
        ) : (
          <DataTable 
            data={leaves} 
            columns={adminLeaveCols} 
            searchPlaceholder="Search captain name, status, license..."
          />
        )}
      </div>
    </div>
  );
}
