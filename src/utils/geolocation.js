/**
 * Browser Geolocation Utility for LineKural
 * Requests and manages real live GPS coordinates via navigator.geolocation.getCurrentPosition.
 * When permission is granted, attaches true live GPS coordinates to new voice tickets.
 */

let cachedPosition = null;

export function requestLiveGps(onSuccess, onError) {
  if (typeof window === 'undefined' || !navigator.geolocation) {
    if (onError) onError(new Error('Geolocation not supported by browser'));
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const liveData = {
        lat: Number(position.coords.latitude.toFixed(4)),
        lng: Number(position.coords.longitude.toFixed(4)),
        accuracy: `${Math.round(position.coords.accuracy)}m Live GPS`,
        rawAccuracy: position.coords.accuracy,
        timestamp: position.timestamp,
        isLive: true,
      };
      cachedPosition = liveData;
      if (onSuccess) onSuccess(liveData);
    },
    (err) => {
      if (onError) onError(err);
    },
    {
      enableHighAccuracy: true,
      timeout: 8000,
      maximumAge: 30000,
    }
  );
}

export function getCachedLiveGps() {
  return cachedPosition;
}
