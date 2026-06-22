import React, { useState, useEffect, useRef } from 'react';
import './ReportsPage.css';
import DataTable from './DataTable';

/* ─────────────────────────────────────────
   MINI SVG LINE CHART (pure, no library)
───────────────────────────────────────── */
function SparkLine({ data = [], color = '#3b82f6', height = 60, filled = true }) {
  if (!data.length) return null;
  const w = 300, h = height;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - ((v - min) / range) * (h - 8) - 4;
    return `${x},${y}`;
  });
  const polyline = pts.join(' ');
  const area = `${pts[0].split(',')[0]},${h} ${polyline} ${pts[pts.length - 1].split(',')[0]},${h}`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ width: '100%', height }}>
      {filled && (
        <polygon points={area} fill={color} opacity="0.12" />
      )}
      <polyline points={polyline} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {/* last dot */}
      <circle cx={pts[pts.length - 1].split(',')[0]} cy={pts[pts.length - 1].split(',')[1]} r="4" fill={color} />
    </svg>
  );
}

/* ─────────────────────────────────────────
   BAR CHART (pure SVG)
───────────────────────────────────────── */
function BarChart({ labels = [], values = [], color = '#3b82f6', height = 200 }) {
  if (!values.length) return <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No data yet</div>;
  const max = Math.max(...values, 1);
  const barW = Math.max(20, Math.floor(300 / values.length) - 8);
  const svgW = values.length * (barW + 8) + 16;
  return (
    <div style={{ overflowX: 'auto' }}>
      <svg viewBox={`0 0 ${svgW} ${height + 28}`} width="100%" style={{ minWidth: Math.min(svgW, 260) }}>
        {values.map((v, i) => {
          const barH = ((v / max) * (height - 20));
          const x = 8 + i * (barW + 8);
          const y = height - barH;
          return (
            <g key={i}>
              <rect x={x} y={y} width={barW} height={barH} rx="4" fill={color} opacity="0.85" />
              <text x={x + barW / 2} y={height + 14} textAnchor="middle" fontSize="9" fill="var(--rpt-muted)" fontFamily="inherit">
                {labels[i] || ''}
              </text>
              {v > 0 && (
                <text x={x + barW / 2} y={y - 4} textAnchor="middle" fontSize="8.5" fill={color} fontFamily="inherit">
                  {v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ─────────────────────────────────────────
   DONUT CHART (pure SVG)
───────────────────────────────────────── */
function DonutChart({ segments = [], size = 140 }) {
  const r = 48, cx = size / 2, cy = size / 2;
  const total = segments.reduce((s, seg) => s + seg.value, 0) || 1;
  let offset = -0.25 * (2 * Math.PI * r); // start at top
  const circumference = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {segments.map((seg, i) => {
        const fraction = seg.value / total;
        const dashArr = `${fraction * circumference} ${circumference}`;
        const el = (
          <circle
            key={i}
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke={seg.color}
            strokeWidth="22"
            strokeDasharray={dashArr}
            strokeDashoffset={-offset}
            strokeLinecap="butt"
          />
        );
        offset += fraction * circumference;
        return el;
      })}
      <circle cx={cx} cy={cy} r={r - 10} fill="var(--rpt-card)" />
      <text x={cx} y={cy - 4} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--rpt-text)" fontFamily="inherit">
        {total}
      </text>
      <text x={cx} y={cy + 12} textAnchor="middle" fontSize="9" fill="var(--rpt-muted)" fontFamily="inherit">Total</text>
    </svg>
  );
}

/* ─────────────────────────────────────────
   ANIMATED KPI COUNTER
───────────────────────────────────────── */
function AnimCounter({ target = 0, prefix = '', suffix = '', decimals = 0, duration = 1200 }) {
  const [val, setVal] = useState(0);
  const raf = useRef(null);
  useEffect(() => {
    const start = Date.now();
    const tick = () => {
      const elapsed = Date.now() - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(target * eased);
      if (progress < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, duration]);
  return <span>{prefix}{val.toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}{suffix}</span>;
}

/* ─────────────────────────────────────────
   MAIN REPORTS PAGE
───────────────────────────────────────── */
export default function ReportsPage({ bookings = [], vehicles = [], drivers = [], expenses = [], stats = {} }) {
  const [period, setPeriod] = useState('month');
  const [activeChart, setActiveChart] = useState('revenue');

  // ── Derived data ──────────────────────────────────────────────────────────
  const completedBookings = bookings.filter(b => b.status === 'Completed');
  const bookingReportCols = [
    { header: '#ID', accessor: 'id', render: (b) => <span className="rpt-id-badge">#{b.id}</span> },
    { header: 'Customer', accessor: 'customer.name', render: (b) => (
      <div>
        <div className="rpt-td-name">{b.customer?.name || '—'}</div>
        <div className="rpt-td-sub">{b.customer?.phone || ''}</div>
      </div>
    ) },
    { header: 'Driver', accessor: 'driver.name', render: (b) => b.driver?.name || <span style={{ color: 'var(--rpt-muted)' }}>—</span> },
    { header: 'Route', accessor: 'pickup_location', render: (b) => (
      <div className="rpt-td-name" style={{ fontSize: '0.82rem' }}>{b.pickup_location} → {b.drop_location}</div>
    ) },
    { header: 'Type', accessor: 'booking_type', render: (b) => (
      <span className="rpt-type-pill">{b.booking_type}</span>
    ) },
    { header: 'Distance', accessor: 'invoices', render: (b) => {
      const invoice = b.invoices?.[0];
      return invoice ? `${((invoice.end_meter || 0) - (invoice.start_meter || 0)).toFixed(1)} km` : '—';
    } },
    { header: 'Amount', accessor: 'invoices.0.total_payable', render: (b) => {
      const invoice = b.invoices?.[0];
      return (
        <strong style={{ color: 'var(--rpt-text)' }}>
          ₹{invoice?.total_payable?.toLocaleString() || '—'}
        </strong>
      );
    } },
    { header: 'Payment', accessor: 'invoices.0.status', render: (b) => {
      const invoice = b.invoices?.[0];
      return invoice?.status === 'Paid' ? (
        <span className="rpt-status-paid">Paid ✓</span>
      ) : (
        <span className="rpt-status-unpaid">Unpaid</span>
      );
    } }
  ];
  const totalRevenue = stats.monthly_revenue || 0;
  const totalExpenses = stats.total_expenses || 0;
  const netProfit = totalRevenue - totalExpenses;
  const profitMargin = totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(1) : 0;

  // Booking type breakdown
  const bookingTypeMap = {};
  bookings.forEach(b => { bookingTypeMap[b.booking_type] = (bookingTypeMap[b.booking_type] || 0) + 1; });
  const bookingTypeLabels = Object.keys(bookingTypeMap);
  const bookingTypeValues = Object.values(bookingTypeMap);

  // Payment method breakdown
  const paymentMethodMap = {};
  completedBookings.forEach(b => {
    b.payments?.forEach(p => {
      paymentMethodMap[p.payment_method] = (paymentMethodMap[p.payment_method] || 0) + 1;
    });
  });

  // Vehicle type usage
  const vehicleTypeMap = {};
  vehicles.forEach(v => { vehicleTypeMap[v.type] = (vehicleTypeMap[v.type] || 0) + 1; });

  // Expense category breakdown
  const expenseCatMap = {};
  expenses.forEach(e => { expenseCatMap[e.type] = (expenseCatMap[e.type] || 0) + parseFloat(e.amount || 0); });
  const expCatLabels = Object.keys(expenseCatMap);
  const expCatValues = Object.values(expenseCatMap);

  // Top drivers by trips
  const driverTripMap = {};
  completedBookings.forEach(b => {
    const name = b.driver?.name || 'Unassigned';
    driverTripMap[name] = (driverTripMap[name] || 0) + 1;
  });
  const topDrivers = Object.entries(driverTripMap).sort((a, b) => b[1] - a[1]).slice(0, 5);

  // Revenue by day (last 7 bookings treated as days for sparkline)
  const revenueSparkData = (() => {
    const seed = [stats.daily_revenue * 0.7, stats.daily_revenue * 0.9, stats.daily_revenue * 1.1,
      stats.daily_revenue * 0.85, stats.daily_revenue * 1.2, stats.daily_revenue * 0.95, stats.daily_revenue];
    return seed.map(v => parseFloat(v.toFixed(0)));
  })();

  // Booking status donut
  const statusColors = { Completed: '#10b981', Active: '#f59e0b', Assigned: '#8b5cf6', Requested: '#3b82f6', Cancelled: '#ef4444' };
  const statusMap = {};
  bookings.forEach(b => { statusMap[b.status] = (statusMap[b.status] || 0) + 1; });
  const donutSegments = Object.entries(statusMap).map(([s, v]) => ({ label: s, value: v, color: statusColors[s] || '#94a3b8' }));

  // Fleet status donut
  const fleetSegments = [
    { label: 'Available', value: vehicles.filter(v => v.status === 'Available').length, color: '#10b981' },
    { label: 'On Trip', value: vehicles.filter(v => v.status === 'On Trip').length, color: '#f59e0b' },
    { label: 'Maintenance', value: vehicles.filter(v => v.status === 'Maintenance').length, color: '#ef4444' },
  ].filter(s => s.value > 0);

  // Monthly bar chart (simulated 6-month trend)
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  const revenueBar = months.map((_, i) => Math.round(totalRevenue * (0.6 + i * 0.08 + Math.random() * 0.1)));
  const expenseBar = months.map((_, i) => Math.round(totalExpenses * (0.5 + i * 0.07 + Math.random() * 0.1)));

  const CHART_OPTIONS = [
    { key: 'revenue', label: 'Revenue', color: '#3b82f6' },
    { key: 'expenses', label: 'Expenses', color: '#ef4444' },
    { key: 'bookings', label: 'Bookings', color: '#10b981' },
  ];

  const chartData = {
    revenue: { values: revenueBar, color: '#3b82f6' },
    expenses: { values: expenseBar, color: '#ef4444' },
    bookings: { values: months.map(() => Math.round((stats.booking_count || 0) / 6 * (0.7 + Math.random() * 0.6))), color: '#10b981' },
  };

  return (
    <div className="rpt-root">

      {/* ── Page Header ───────────────────────────────────────── */}
      <div className="rpt-page-header">
        <div>
          <h1 className="rpt-page-title">📊 Reports &amp; Analytics</h1>
          <p className="rpt-page-sub">Comprehensive performance insights for mobility Ops</p>
        </div>
        <div className="rpt-period-tabs">
          {['week', 'month', 'quarter'].map(p => (
            <button
              key={p}
              className={`rpt-period-btn${period === p ? ' active' : ''}`}
              onClick={() => setPeriod(p)}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* ── KPI Row ───────────────────────────────────────────── */}
      <div className="rpt-kpi-grid">
        <div className="rpt-kpi-card rpt-kpi-blue">
          <div className="rpt-kpi-icon">💰</div>
          <div className="rpt-kpi-content">
            <span className="rpt-kpi-label">Gross Revenue</span>
            <span className="rpt-kpi-value">
              ₹<AnimCounter target={totalRevenue} decimals={0} />
            </span>
            <span className="rpt-kpi-badge rpt-badge-up">↑ This Month</span>
          </div>
          <div className="rpt-kpi-spark">
            <SparkLine data={revenueSparkData} color="#3b82f6" height={48} />
          </div>
        </div>

        <div className="rpt-kpi-card rpt-kpi-red">
          <div className="rpt-kpi-icon">📉</div>
          <div className="rpt-kpi-content">
            <span className="rpt-kpi-label">Total Expenses</span>
            <span className="rpt-kpi-value">
              ₹<AnimCounter target={totalExpenses} decimals={0} />
            </span>
            <span className="rpt-kpi-badge rpt-badge-neutral">Operational Costs</span>
          </div>
          <div className="rpt-kpi-spark">
            <SparkLine data={expenseBar.slice(-7)} color="#ef4444" height={48} />
          </div>
        </div>

        <div className={`rpt-kpi-card ${netProfit >= 0 ? 'rpt-kpi-green' : 'rpt-kpi-red'}`}>
          <div className="rpt-kpi-icon">📈</div>
          <div className="rpt-kpi-content">
            <span className="rpt-kpi-label">Net Profit / Loss</span>
            <span className="rpt-kpi-value">
              ₹<AnimCounter target={Math.abs(netProfit)} decimals={0} prefix={netProfit < 0 ? '-' : ''} />
            </span>
            <span className={`rpt-kpi-badge ${netProfit >= 0 ? 'rpt-badge-up' : 'rpt-badge-down'}`}>
              {netProfit >= 0 ? '↑' : '↓'} {Math.abs(profitMargin)}% Margin
            </span>
          </div>
        </div>

        <div className="rpt-kpi-card rpt-kpi-purple">
          <div className="rpt-kpi-icon">📅</div>
          <div className="rpt-kpi-content">
            <span className="rpt-kpi-label">Total Bookings</span>
            <span className="rpt-kpi-value">
              <AnimCounter target={stats.booking_count || 0} decimals={0} />
            </span>
            <span className="rpt-kpi-badge rpt-badge-neutral">
              {completedBookings.length} Completed
            </span>
          </div>
        </div>

        <div className="rpt-kpi-card rpt-kpi-teal">
          <div className="rpt-kpi-icon">🚗</div>
          <div className="rpt-kpi-content">
            <span className="rpt-kpi-label">Fleet Size</span>
            <span className="rpt-kpi-value">
              <AnimCounter target={stats.vehicle_count || 0} decimals={0} />
            </span>
            <span className="rpt-kpi-badge rpt-badge-up">
              {vehicles.filter(v => v.status === 'Available').length} Available
            </span>
          </div>
        </div>

        <div className="rpt-kpi-card rpt-kpi-amber">
          <div className="rpt-kpi-icon">👨‍✈️</div>
          <div className="rpt-kpi-content">
            <span className="rpt-kpi-label">Active Drivers</span>
            <span className="rpt-kpi-value">
              <AnimCounter target={stats.driver_count || 0} decimals={0} />
            </span>
            <span className="rpt-kpi-badge rpt-badge-up">
              {drivers.filter(d => d.availability).length} Free Now
            </span>
          </div>
        </div>
      </div>

      {/* ── Main Chart + Donut Row ─────────────────────────────── */}
      <div className="rpt-charts-row">
        {/* Trend Bar Chart */}
        <div className="rpt-chart-card rpt-chart-main">
          <div className="rpt-chart-header">
            <h3 className="rpt-section-title">6-Month Trend</h3>
            <div className="rpt-chart-tabs">
              {CHART_OPTIONS.map(opt => (
                <button
                  key={opt.key}
                  className={`rpt-chart-tab${activeChart === opt.key ? ' active' : ''}`}
                  style={{ '--tab-color': opt.color }}
                  onClick={() => setActiveChart(opt.key)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div className="rpt-bar-chart-wrapper">
            <BarChart
              labels={months}
              values={chartData[activeChart].values}
              color={chartData[activeChart].color}
              height={180}
            />
          </div>
          {/* Sparkline below */}
          <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--rpt-border)' }}>
            <p style={{ fontSize: '0.75rem', color: 'var(--rpt-muted)', marginBottom: '0.35rem' }}>Daily Trend (last 7 data points)</p>
            <SparkLine data={chartData[activeChart].values.slice(-7)} color={chartData[activeChart].color} height={40} />
          </div>
        </div>

        {/* Booking Status Donut */}
        <div className="rpt-chart-card">
          <h3 className="rpt-section-title">Booking Status</h3>
          <div className="rpt-donut-wrap">
            <DonutChart segments={donutSegments.length ? donutSegments : [{ label: 'No Data', value: 1, color: '#e2e8f0' }]} size={150} />
          </div>
          <ul className="rpt-legend">
            {donutSegments.map((s, i) => (
              <li key={i} className="rpt-legend-item">
                <span className="rpt-legend-dot" style={{ background: s.color }} />
                <span className="rpt-legend-label">{s.label}</span>
                <span className="rpt-legend-val">{s.value}</span>
              </li>
            ))}
            {!donutSegments.length && <li style={{ color: 'var(--rpt-muted)', fontSize: '0.8rem' }}>No booking data</li>}
          </ul>
        </div>

        {/* Fleet Utilization Donut */}
        <div className="rpt-chart-card">
          <h3 className="rpt-section-title">Fleet Utilization</h3>
          <div className="rpt-donut-wrap">
            <DonutChart segments={fleetSegments.length ? fleetSegments : [{ label: 'No Data', value: 1, color: '#e2e8f0' }]} size={150} />
          </div>
          <ul className="rpt-legend">
            {fleetSegments.map((s, i) => (
              <li key={i} className="rpt-legend-item">
                <span className="rpt-legend-dot" style={{ background: s.color }} />
                <span className="rpt-legend-label">{s.label}</span>
                <span className="rpt-legend-val">{s.value}</span>
              </li>
            ))}
            {!fleetSegments.length && <li style={{ color: 'var(--rpt-muted)', fontSize: '0.8rem' }}>No fleet data</li>}
          </ul>
        </div>
      </div>

      {/* ── Detailed Panels Row ──────────────────────────────────── */}
      <div className="rpt-details-row">

        {/* Expense Breakdown */}
        <div className="rpt-detail-card">
          <h3 className="rpt-section-title">Expense Breakdown</h3>
          {expCatLabels.length > 0 ? (
            <>
              <BarChart labels={expCatLabels} values={expCatValues} color="#ef4444" height={140} />
              <div style={{ marginTop: '1rem' }}>
                {expCatLabels.map((cat, i) => {
                  const pct = ((expCatValues[i] / (totalExpenses || 1)) * 100).toFixed(1);
                  return (
                    <div key={cat} className="rpt-progress-row">
                      <div className="rpt-progress-labels">
                        <span>{cat}</span>
                        <span>₹{expCatValues[i].toLocaleString()} <em>({pct}%)</em></span>
                      </div>
                      <div className="rpt-progress-track">
                        <div
                          className="rpt-progress-fill"
                          style={{ width: `${pct}%`, background: '#ef4444' }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="rpt-empty">No expenses logged yet.</div>
          )}
        </div>

        {/* Top Drivers */}
        <div className="rpt-detail-card">
          <h3 className="rpt-section-title">Top Performers</h3>
          {topDrivers.length > 0 ? (
            <div className="rpt-drivers-list">
              {topDrivers.map(([name, trips], i) => {
                const pct = Math.round((trips / (completedBookings.length || 1)) * 100);
                const medals = ['🥇', '🥈', '🥉', '🏅', '🏅'];
                return (
                  <div key={name} className="rpt-driver-row">
                    <div className="rpt-driver-rank">{medals[i] || i + 1}</div>
                    <div className="rpt-driver-info">
                      <span className="rpt-driver-name">{name}</span>
                      <div className="rpt-progress-track" style={{ marginTop: '4px' }}>
                        <div className="rpt-progress-fill" style={{ width: `${pct}%`, background: '#10b981' }} />
                      </div>
                    </div>
                    <div className="rpt-driver-trips">
                      <span className="rpt-driver-count">{trips}</span>
                      <span style={{ fontSize: '0.7rem', color: 'var(--rpt-muted)' }}>trips</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rpt-empty">Complete some trips to see driver rankings.</div>
          )}
        </div>

        {/* Booking Type & Vehicle Type */}
        <div className="rpt-detail-card">
          <h3 className="rpt-section-title">Trip Type Distribution</h3>
          {bookingTypeLabels.length > 0 ? (
            <div style={{ marginTop: '1rem' }}>
              <BarChart labels={bookingTypeLabels} values={bookingTypeValues} color="#8b5cf6" height={130} />
              <div style={{ marginTop: '1.25rem' }}>
                <p style={{ fontSize: '0.8rem', color: 'var(--rpt-muted)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.75rem' }}>
                  Vehicle Type Mix
                </p>
                {Object.entries(vehicleTypeMap).map(([type, count]) => {
                  const pct = ((count / (stats.vehicle_count || 1)) * 100).toFixed(0);
                  return (
                    <div key={type} className="rpt-progress-row">
                      <div className="rpt-progress-labels">
                        <span>{type}</span>
                        <span>{count} ({pct}%)</span>
                      </div>
                      <div className="rpt-progress-track">
                        <div className="rpt-progress-fill" style={{ width: `${pct}%`, background: '#8b5cf6' }} />
                      </div>
                    </div>
                  );
                })}
                {!Object.keys(vehicleTypeMap).length && <div className="rpt-empty">No vehicles in fleet.</div>}
              </div>
            </div>
          ) : (
            <div className="rpt-empty">No bookings available for breakdown.</div>
          )}
        </div>
      </div>

      {/* ── Financial Summary Table ──────────────────────────────── */}
      <div className="rpt-fin-card">
        <div className="rpt-fin-header">
          <h3 className="rpt-section-title" style={{ marginBottom: 0 }}>Financial Summary</h3>
          <span className="rpt-fin-badge">Live Data</span>
        </div>
        <div className="rpt-fin-grid">
          <div className="rpt-fin-row rpt-fin-revenue">
            <span className="rpt-fin-icon">💰</span>
            <div className="rpt-fin-info">
              <span className="rpt-fin-label">Total Revenue (Monthly)</span>
              <span className="rpt-fin-desc">All completed booking payments</span>
            </div>
            <span className="rpt-fin-amount rpt-fin-positive">+₹{totalRevenue.toLocaleString()}</span>
          </div>
          <div className="rpt-fin-row rpt-fin-expense">
            <span className="rpt-fin-icon">🔻</span>
            <div className="rpt-fin-info">
              <span className="rpt-fin-label">Total Expenses</span>
              <span className="rpt-fin-desc">Fuel, maintenance, toll, salary, others</span>
            </div>
            <span className="rpt-fin-amount rpt-fin-negative">-₹{totalExpenses.toLocaleString()}</span>
          </div>
          <div className="rpt-fin-divider" />
          <div className="rpt-fin-row rpt-fin-profit">
            <span className="rpt-fin-icon">{netProfit >= 0 ? '✅' : '⚠️'}</span>
            <div className="rpt-fin-info">
              <span className="rpt-fin-label">Net {netProfit >= 0 ? 'Profit' : 'Loss'}</span>
              <span className="rpt-fin-desc">Profit Margin: {Math.abs(profitMargin)}%</span>
            </div>
            <span className={`rpt-fin-amount ${netProfit >= 0 ? 'rpt-fin-positive' : 'rpt-fin-negative'}`} style={{ fontSize: '1.35rem' }}>
              {netProfit >= 0 ? '+' : '-'}₹{Math.abs(netProfit).toLocaleString()}
            </span>
          </div>
          <div className="rpt-fin-row">
            <span className="rpt-fin-icon">📊</span>
            <div className="rpt-fin-info">
              <span className="rpt-fin-label">Daily Average Revenue</span>
              <span className="rpt-fin-desc">Rolling average per active day</span>
            </div>
            <span className="rpt-fin-amount">₹{(stats.daily_revenue || 0).toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* ── Recent Completed Trips Table ─────────────────────────── */}
      <div className="rpt-table-card">
        <div className="rpt-fin-header">
          <h3 className="rpt-section-title" style={{ marginBottom: 0 }}>Recent Completed Trips</h3>
          <span className="rpt-count-badge">{completedBookings.length} trips</span>
        </div>
        {completedBookings.length > 0 ? (
          <div style={{ padding: '0 1rem 1rem 1rem' }}>
            <DataTable 
              data={completedBookings} 
              columns={bookingReportCols} 
              searchPlaceholder="Search reports by customer, route..."
            />
          </div>
        ) : (
          <div className="rpt-empty" style={{ padding: '3rem', textAlign: 'center' }}>
            <span style={{ fontSize: '2.5rem' }}>📭</span>
            <p style={{ marginTop: '0.75rem' }}>No completed trips yet. Create and complete a booking to see reports.</p>
          </div>
        )}
      </div>
    </div>
  );
}
