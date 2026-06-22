import React, { useEffect, useRef, useState } from 'react';

// Help resolve locations to coordinates in Chennai
const getCoordinates = (locName, isDestination = false) => {
  const name = String(locName || '').toLowerCase();
  if (name.includes('airport')) {
    return [12.9815, 80.1800];
  } else if (name.includes('central') || name.includes('station')) {
    return [13.0827, 80.2707];
  } else if (name.includes('expressway') || name.includes('omr') || name.includes('it')) {
    return [12.9172, 80.2284];
  } else if (name.includes('beach') || name.includes('marina')) {
    return [13.0473, 80.2824];
  } else if (name.includes('t. nagar') || name.includes('tnagar')) {
    return [13.0403, 80.2448];
  } else if (name.includes('guindy')) {
    return [12.9734, 80.2222];
  } else if (name.includes('adyar')) {
    return [13.0067, 80.2578];
  }
  
  // Return different fallbacks for source and destination to prevent overlap
  return isDestination ? [12.9815, 80.1800] : [13.0827, 80.2707];
};

export default function LeafletMap({ 
  mode = 'fleet', // 'fleet' or 'route'
  vehicles = [], 
  pickup = '', 
  drop = '', 
  bookingStatus = 'Requested',
  bookingId = null
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef({});
  const routeLayerRef = useRef(null);
  const carMarkerRef = useRef(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const animationFrameRef = useRef(null);

  // Load Leaflet script/CSS from CDN
  useEffect(() => {
    let scriptLoaded = false;
    let linkAdded = false;

    const checkAndInit = () => {
      if (window.L) {
        setMapLoaded(true);
        initMap();
      }
    };

    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
      linkAdded = true;
    } else {
      linkAdded = true;
    }

    if (!window.L && !document.getElementById('leaflet-js')) {
      const script = document.createElement('script');
      script.id = 'leaflet-js';
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.onload = checkAndInit;
      document.body.appendChild(script);
      scriptLoaded = true;
    } else {
      scriptLoaded = true;
      checkAndInit();
    }

    // Secondary retry in case of load race conditions
    const checkTimer = setInterval(() => {
      if (window.L && !mapLoaded) {
        setMapLoaded(true);
        initMap();
        clearInterval(checkTimer);
      }
    }, 500);

    return () => {
      clearInterval(checkTimer);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  const initMap = () => {
    if (!window.L || !mapContainerRef.current || mapRef.current) return;

    // Center in Chennai
    mapRef.current = window.L.map(mapContainerRef.current).setView([13.0827, 80.2707], 11);

    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(mapRef.current);

    // Initial draw depending on mode
    if (mode === 'fleet') {
      updateFleetMarkers();
    } else {
      updateRouteMap();
    }
  };

  // Re-run whenever variables change
  useEffect(() => {
    if (!mapRef.current || !window.L) return;

    if (mode === 'fleet') {
      updateFleetMarkers();
    } else {
      updateRouteMap();
    }
  }, [vehicles, pickup, drop, bookingStatus, mapLoaded, mode]);

  // Update markers in fleet mode
  const updateFleetMarkers = () => {
    if (!window.L || !mapRef.current) return;

    const L = window.L;
    
    // Clear old markers that aren't in the list
    const currentIds = vehicles.map(v => String(v.vehicle_id));
    Object.keys(markersRef.current).forEach(id => {
      if (!currentIds.includes(id)) {
        markersRef.current[id].remove();
        delete markersRef.current[id];
      }
    });

    vehicles.forEach(v => {
      const id = String(v.vehicle_id);
      const coords = [v.latitude, v.longitude];
      
      const pinColor = v.status === 'Available' ? '#10b981' : (v.status === 'On Trip' ? '#ef4444' : '#fbbf24');
      const emoji = v.type === 'SUV' ? '🚙' : '🚗';

      // Create beautiful custom HTML divIcon
      const icon = L.divIcon({
        className: 'custom-leaflet-marker',
        html: `
          <div style="
            background-color: ${pinColor}; 
            width: 36px; 
            height: 36px; 
            border-radius: 50%; 
            display: flex; 
            align-items: center; 
            justify-content: center; 
            box-shadow: 0 4px 10px rgba(0,0,0,0.3);
            border: 2px solid white;
            font-size: 1.1rem;
            animation: ${v.status === 'On Trip' ? 'pulse 2s infinite' : 'none'};
          ">
            ${emoji}
          </div>
          <style>
            @keyframes pulse {
              0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.5); }
              70% { box-shadow: 0 0 0 10px rgba(239, 68, 68, 0); }
              100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
            }
          </style>
        `,
        iconSize: [36, 36],
        iconAnchor: [18, 18]
      });

      const popupContent = `
        <div style="font-family: sans-serif; padding: 5px;">
          <h4 style="margin: 0 0 4px 0; color: #1e293b;">${v.model}</h4>
          <code style="background-color: #f1f5f9; padding: 2px 4px; border-radius: 4px; font-weight: bold; color: #0f172a;">${v.vehicle_no}</code>
          <p style="margin: 6px 0 0 0; font-size: 0.85rem; color: #64748b;">
            Type: <strong>${v.type}</strong><br/>
            Status: <span style="color: ${pinColor}; font-weight: bold;">${v.status}</span>
            ${v.driver_name ? `<br/>Driver: <strong>${v.driver_name}</strong>` : ''}
            ${v.booking_id ? `<br/>Active Trip: <strong>#${v.booking_id}</strong>` : ''}
          </p>
        </div>
      `;

      if (markersRef.current[id]) {
        // Update coordinates
        markersRef.current[id].setLatLng(coords);
      } else {
        // Create marker
        markersRef.current[id] = L.marker(coords, { icon })
          .addTo(mapRef.current)
          .bindPopup(popupContent);
      }
    });

    // Adjust zoom if markers exist
    if (vehicles.length > 0) {
      const bounds = L.latLngBounds(vehicles.map(v => [v.latitude, v.longitude]));
      mapRef.current.fitBounds(bounds, { padding: [50, 50] });
    }
  };

  // Update route map in customer mode
  const updateRouteMap = () => {
    if (!window.L || !mapRef.current) return;

    const L = window.L;

    // Clear existing markers & route layer
    Object.keys(markersRef.current).forEach(key => {
      markersRef.current[key].remove();
      delete markersRef.current[key];
    });

    if (routeLayerRef.current) {
      routeLayerRef.current.remove();
      routeLayerRef.current = null;
    }

    if (carMarkerRef.current) {
      carMarkerRef.current.remove();
      carMarkerRef.current = null;
    }

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }

    const startCoords = getCoordinates(pickup, false);
    const endCoords = getCoordinates(drop, true);

    // 1. Create Pickup Marker
    const pickupIcon = L.divIcon({
      className: 'pickup-marker',
      html: `
        <div style="background-color: #2563eb; color: white; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; border: 2px solid white; box-shadow: 0 4px 8px rgba(0,0,0,0.25);">
          📍
        </div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });

    markersRef.current['pickup'] = L.marker(startCoords, { icon: pickupIcon })
      .addTo(mapRef.current)
      .bindPopup(`<strong>Pickup Point</strong><br/>${pickup || 'Chennai Central'}`);

    // 2. Create Destination Marker
    const dropIcon = L.divIcon({
      className: 'drop-marker',
      html: `
        <div style="background-color: #10b981; color: white; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; border: 2px solid white; box-shadow: 0 4px 8px rgba(0,0,0,0.25);">
          🏁
        </div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });

    markersRef.current['drop'] = L.marker(endCoords, { icon: dropIcon })
      .addTo(mapRef.current)
      .bindPopup(`<strong>Drop Destination</strong><br/>${drop || 'Chennai Airport'}`);

    // 3. Draw Route Path Line
    // To make it look like a real path, let's inject a curved/bending node in the middle
    const midPoint = [
      (startCoords[0] + endCoords[0]) / 2 + 0.015, 
      (startCoords[1] + endCoords[1]) / 2 - 0.015
    ];
    const pathCoords = [startCoords, midPoint, endCoords];

    routeLayerRef.current = L.polyline(pathCoords, {
      color: '#4f46e5',
      weight: 4,
      opacity: 0.75,
      dashArray: '8, 8'
    }).addTo(mapRef.current);

    // Fit bounds to show route
    mapRef.current.fitBounds(L.latLngBounds(pathCoords), { padding: [50, 50] });

    // 4. Create Moving Car Marker if active
    if (bookingStatus === 'Active' || bookingStatus === 'Assigned') {
      const carIcon = L.divIcon({
        className: 'car-tracking-marker',
        html: `
          <div style="font-size: 1.8rem; text-shadow: 0 2px 4px rgba(0,0,0,0.3); animation: float 1.5s ease-in-out infinite;">
            🚕
          </div>
        `,
        iconSize: [36, 36],
        iconAnchor: [18, 18]
      });

      // Place car initially at pickup
      carMarkerRef.current = L.marker(startCoords, { icon: carIcon }).addTo(mapRef.current);

      // Start animation loop along the route
      let progress = 0; // 0 to 1
      const animateCar = () => {
        progress += 0.001; // Speed control
        if (progress > 1) progress = 0; // Loop tracking simulation

        // Interpolate coordinate along the path segments
        const lat = startCoords[0] + (endCoords[0] - startCoords[0]) * progress;
        const lon = startCoords[1] + (endCoords[1] - startCoords[1]) * progress;
        
        if (carMarkerRef.current) {
          carMarkerRef.current.setLatLng([lat, lon]);
        }

        // Periodically update backend (mock telemetry simulation if in active screen)
        if (bookingId && progress > 0 && Math.floor(progress * 100) % 20 === 0) {
          fetch(`/api/v1/travel/bookings/${bookingId}/locations`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ latitude: lat, longitude: lon })
          }).catch(e => {}); // Fail silently
        }

        animationFrameRef.current = requestAnimationFrame(animateCar);
      };

      animateCar();
    }
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: '12px', overflow: 'hidden' }}>
      <div ref={mapContainerRef} style={{ width: '100%', height: '100%', minHeight: '300px' }} />
      {!mapLoaded && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontSize: '0.9rem',
          zIndex: 999
        }}>
          Connecting to satellite map tiles...
        </div>
      )}
    </div>
  );
}
