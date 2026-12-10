async function loadFrankfordMap() {
    const count = document.querySelector('#map-count');
    const cutoffs = document.querySelector('#cutoffs');

    try {
        const response = await fetch('assets/data/frankford-map.json');
        if (!response.ok) throw new Error('Map data could not be loaded.');
        const data = await response.json();
        const map = L.map('map', { scrollWheelZoom: false });
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
        }).addTo(map);

        const studyArea = L.geoJSON(data.studyArea, {
            interactive: false,
            style: { color: '#343b37', weight: 2, fill: false, dashArray: '6 4' }
        }).addTo(map);
        const walkAreas = L.geoJSON(null, {
            interactive: false,
            style: { stroke: false, fillColor: '#659859', fillOpacity: 0.35 }
        }).addTo(map);
        const station = L.geoJSON(data.station, {
            pointToLayer: (_, location) => L.marker(location, {
                title: 'Frankford Transit Center', alt: 'Frankford Transit Center'
            }),
            onEachFeature: (_, layer) => layer.bindPopup('Frankford Transit Center')
        }).addTo(map);
        const parcels = L.geoJSON(data.parcels, {
            onEachFeature: (feature, layer) => {
                const { zoning, walkBand } = feature.properties;
                const ranges = { 5: '0–5', 10: '5–10', 15: '10–15' };
                const popup = document.createElement('div');
                const heading = document.createElement('strong');
                heading.textContent = 'Potentially vacant parcel';
                const details = document.createElement('div');
                details.textContent = walkBand === null
                    ? 'Outside the modeled 15-minute walk area'
                    : `Estimated walk: ${ranges[walkBand]} min`;
                popup.append(heading, details);
                if (zoning) {
                    const zone = document.createElement('div');
                    zone.textContent = `Zoning: ${zoning}`;
                    popup.append(zone);
                }
                layer.bindPopup(popup);
            }
        }).addTo(map);

        function updateCutoff(minutes) {
            const withinTime = feature => {
                const band = feature.properties.walkBand;
                return band !== null && band <= minutes;
            };
            walkAreas.clearLayers().addData(
                data.walkTimes.features.filter(feature => feature.properties.ToBreak <= minutes)
            ).bringToBack();
            parcels.setStyle(feature => {
                const highlighted = withinTime(feature);
                return {
                    color: highlighted ? '#862719' : '#315f79',
                    fillColor: highlighted ? '#b83d27' : '#4b83a5',
                    weight: 1,
                    fillOpacity: highlighted ? 0.85 : 0.45
                };
            });
            const matched = data.parcels.features.filter(withinTime).length;
            count.textContent = `${matched.toLocaleString()} of ${data.parcels.features.length.toLocaleString()} potentially vacant parcels within ${minutes} minutes`;
        }

        map.fitBounds(studyArea.getBounds().extend(station.getBounds()), { padding: [20, 20] });
        cutoffs.addEventListener('change', event => updateCutoff(Number(event.target.value)));
        updateCutoff(15);
        cutoffs.disabled = false;
    } catch (error) {
        count.textContent = 'The interactive map could not load. The static map is available on the Projects page.';
        console.error(error);
    }
}

loadFrankfordMap();
