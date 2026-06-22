import React from 'react';
import LeafletMap from '../LeafletMap';

export default function MapTrackingPage({ vehicleLocations }) {
  return (
    <div className="tab-pane" style={{ height: 'calc(100vh - 180px)' }}>
      <div className="glass-card" style={{ height: '100%', padding: '1rem' }}>
        <LeafletMap mode="fleet" vehicles={vehicleLocations} />
      </div>
    </div>
  );
}
