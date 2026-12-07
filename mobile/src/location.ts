import * as Location from 'expo-location';

export interface DevicePosition {
  lat: number;
  lng: number;
  accuracy: number;
}

/** Asks for foreground location only, and resolves to null if it is refused or slow. */
export async function getDevicePosition(): Promise<DevicePosition | null> {
  try {
    const current = await Location.getForegroundPermissionsAsync();
    const granted = current.granted || (await Location.requestForegroundPermissionsAsync()).granted;
    if (!granted) return null;

    const position = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 10000)),
    ]);
    if (!position) return null;
    return {
      lat: position.coords.latitude,
      lng: position.coords.longitude,
      accuracy: position.coords.accuracy ?? 0,
    };
  } catch {
    return null;
  }
}
