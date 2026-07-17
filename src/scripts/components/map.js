import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const LANDMARKS = Object.freeze([
  { name: 'Louvre Museum', coordinates: [48.86062, 2.33764] },
  { name: 'Arc de Triomphe du Carrousel', coordinates: [48.86112, 2.33285] },
  { name: 'Musée des Arts Décoratifs', coordinates: [48.86305, 2.3337] },
  { name: 'Hôtel du Louvre', coordinates: [48.86275, 2.3369] },
  { name: "Sarcophage d'Abou Roach", coordinates: [48.85935, 2.34255] },
]);

function createMap(container) {
  if (container.dataset.mapReady === 'true') return null;

  const map = L.map(container, {
    center: [48.8609, 2.3364],
    zoom: 16,
    scrollWheelZoom: false,
    zoomControl: false,
    keyboard: true,
  });

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  L.control.zoom({ position: 'topright' }).addTo(map);

  const markerIcon = L.divIcon({
    className: 'contacts-map__marker',
    html: '',
    iconSize: [24, 32],
    iconAnchor: [12, 31],
    popupAnchor: [0, -32],
  });

  LANDMARKS.forEach(({ name, coordinates }) => {
    L.marker(coordinates, { icon: markerIcon, title: name, alt: name })
      .addTo(map)
      .bindPopup(name);
  });

  container.dataset.mapReady = 'true';
  container.dataset.mapZoom = String(map.getZoom());
  map.on('zoomend', () => {
    container.dataset.mapZoom = String(map.getZoom());
  });

  requestAnimationFrame(() => map.invalidateSize());
  return map;
}

export function initMap(container = document.querySelector('[data-map]')) {
  if (!container || container.dataset.initialized === 'true') return null;
  container.dataset.initialized = 'true';

  if (!('IntersectionObserver' in window)) return createMap(container);

  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    createMap(container);
    observer.disconnect();
  }, { rootMargin: '600px 0px' });

  observer.observe(container);
  return Object.freeze({ disconnect: () => observer.disconnect() });
}
