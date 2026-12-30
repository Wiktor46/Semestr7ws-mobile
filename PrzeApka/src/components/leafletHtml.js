export const LEAFLET_HTML = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; }
    .popup-title { font-weight: 700; font-size: 14px; margin-bottom: 4px; color: #0f172a; }
    .popup-meta { font-size: 12px; color: #475569; line-height: 1.4; }
    .popup-btn {
      margin-top: 8px;
      width: 100%;
      padding: 6px 10px;
      background: #2563eb;
      color: #fff;
      border: none;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const map = L.map('map', { zoomControl: true }).setView([52.069, 19.480], 6);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);

    function statusColor(status) {
      if (status === 'aktywny') return '#16a34a';
      if (status === 'testowany') return '#d97706';
      return '#dc2626';
    }

    function escapeHtml(value) {
      return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    window.selectRepeater = function(id) {
      const payload = JSON.stringify({ type: 'select', id: id });
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(payload);
      } else if (window.parent && window.parent !== window) {
        window.parent.postMessage(payload, '*');
      }
    };

    window.setRepeaters = function(list) {
      markersLayer.clearLayers();
      if (!Array.isArray(list)) return;

      list.forEach(function(r) {
        if (typeof r.latitude !== 'number' || typeof r.longitude !== 'number') return;
        const color = statusColor(r.status);
        const marker = L.circleMarker([r.latitude, r.longitude], {
          radius: 7,
          fillColor: color,
          color: '#ffffff',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.9
        });

        const html =
          '<div class="popup-title">' + escapeHtml(r.callsign) + ' (' + escapeHtml(r.band) + ' ' + escapeHtml(r.mode) + ')</div>' +
          '<div class="popup-meta">' +
          'TX: ' + Number(r.txFrequency).toFixed(4) + ' MHz<br/>' +
          'RX: ' + Number(r.rxFrequency).toFixed(4) + ' MHz<br/>' +
          escapeHtml(r.qth) +
          '</div>' +
          '<button class="popup-btn" onclick="window.selectRepeater(' + Number(r.id) + ')">Szczegóły</button>';

        marker.bindPopup(html);
        marker.addTo(markersLayer);
      });
    };

    window.addEventListener('message', function(event) {
      try {
        const msg = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (msg && msg.type === 'setRepeaters') {
          window.setRepeaters(msg.repeaters);
        }
      } catch (e) {
        // ignore
      }
    });
  </script>
</body>
</html>`;
