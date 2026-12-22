import * as Location from 'expo-location';

export interface CoarseCoordinates {
  latitude: number;
  longitude: number;
}

/**
 * Capture approximate device coordinates rounded to 2 decimal places (~1.1 km grid)
 * so exact residential addresses are never uploaded or stored.
 */
export async function getApproximateLocation(): Promise<CoarseCoordinates> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Location permission was denied. You can still browse or filter by city.');
  }

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  return {
    latitude: Number(position.coords.latitude.toFixed(2)),
    longitude: Number(position.coords.longitude.toFixed(2)),
  };
}
