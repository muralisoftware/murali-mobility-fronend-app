import React from 'react';
import ReportsPage from '../ReportsPage';

export default function DashboardPage({
  stats,
  bookings,
  vehicles,
  drivers,
  expenses
}) {
  return (
    <ReportsPage 
      bookings={bookings} 
      vehicles={vehicles} 
      drivers={drivers} 
      expenses={expenses} 
      stats={stats} 
    />
  );
}
