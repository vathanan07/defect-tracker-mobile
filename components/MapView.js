import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Text } from 'react-native';

const MapView = ({ latitude, longitude }) => {
  const [MapComponent, setMapComponent] = useState(() => PlaceholderMap);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Load Leaflet components only on the client side
    if (typeof window !== 'undefined') {
      import('react-leaflet').then((L) => {
        // Fix for default markers
        const Leaflet = require('leaflet');
        delete Leaflet.Icon.Default.prototype._getIconUrl;
        Leaflet.Icon.Default.mergeOptions({
          iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
          iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
          shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
        });

        const MapContainer = L.MapContainer;
        const TileLayer = L.TileLayer;
        const Marker = L.Marker;
        const Popup = L.Popup;

        const DynamicMap = ({ lat, lng }) => (
          <MapContainer
            center={[lat, lng]}
            zoom={13}
            style={styles.leafletMap}
            zoomControl={true}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Marker position={[lat, lng]}>
              <Popup>Your current location</Popup>
            </Marker>
          </MapContainer>
        );

        setMapComponent(() => DynamicMap);
        setIsLoading(false);
      }).catch(error => {
        console.error('Failed to load map components:', error);
        setIsLoading(false);
      });
    }
  }, []);

  if (isLoading) {
    return (
      <View style={styles.mapPlaceholder}>
        <Text>Loading map...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapComponent lat={latitude} lng={longitude} />
    </View>
  );
};

// Placeholder component for when map is loading or not available
const PlaceholderMap = () => (
  <View style={styles.mapPlaceholder}>
    <Text>Map loading...</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: 400,
    zIndex: 1,
  },
  leafletMap: {
    width: '100%',
    height: '100%',
    borderRadius: 10,
  },
  mapPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#e0e0e0',
    borderRadius: 10,
  },
});

export default MapView;