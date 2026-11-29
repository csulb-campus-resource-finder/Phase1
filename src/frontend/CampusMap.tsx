import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface CampusResource {
  id: string;
  name: string;
  shortLabel: string;
  category: 'study' | 'food' | 'services' | 'parking';
  status: string;
  walkTime: string;
  amenities: string;
  address: string;
  description: string;
  lat: number;
  lng: number;
  zoom: number;
  concept3dLocationId?: string;
}

const CSULB_MAP_ID = '1314';
const CSULB_CENTER: [number, number] = [33.7815, -118.114];

const normalizeSearchText = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const isTypoClose = (a: string, b: string): boolean => {
  if (a === b) return true;
  if (a.includes(b) || b.includes(a)) return true;
  if (Math.min(a.length, b.length) < 4) return false;
  if (Math.abs(a.length - b.length) > 2) return false;

  let diffs = 0;
  const maxLen = Math.max(a.length, b.length);
  for (let i = 0; i < maxLen; i++) {
    if (a[i] !== b[i]) diffs++;
    if (diffs > 2) return false;
  }
  return true;
};

const matchesResourceQuery = (res: CampusResource, rawQuery: string): boolean => {
  const qNorm = normalizeSearchText(rawQuery);
  if (!qNorm) return true;

  const searchable = normalizeSearchText(
    `${res.name} ${res.shortLabel} ${res.category} ${res.amenities} ${res.address}`
  );
  if (searchable.includes(qNorm)) return true;

  const qTokens = qNorm.split(' ').filter(Boolean);
  const targetTokens = searchable.split(' ').filter(Boolean);

  return qTokens.every((qTok) =>
    targetTokens.some((tTok) => isTypoClose(qTok, tTok))
  );
};

export const CampusMap: React.FC = () => {
  const [isFullScreen, setIsFullScreen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [showResults, setShowResults] = useState<boolean>(false);
  const [isRoutingActive, setIsRoutingActive] = useState<boolean>(false);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(['lib']);
  const [currentZoom, setCurrentZoom] = useState<number>(16);
  const [zoomNotice, setZoomNotice] = useState<string | null>(null);
  const [showMapLabels, setShowMapLabels] = useState<boolean>(true);

  const initialResources: CampusResource[] = [
    {
      id: 'lib',
      name: 'University Library',
      shortLabel: 'Library',
      category: 'study',
      status: 'Open until 11 PM',
      walkTime: '4 min walk',
      amenities: 'Wi-Fi • Quiet Study • Computer Labs',
      address: 'University Library, CSULB',
      description:
        'Five-story academic center along Friendship Walk offering study carrels, group rooms, computer labs, printing, and the Spidell Technology Center.',
      lat: 33.7772,
      lng: -118.1144,
      zoom: 18,
      concept3dLocationId: '91209',
    },
    {
      id: 'usu',
      name: 'University Student Union (USU)',
      shortLabel: 'USU',
      category: 'food',
      status: 'Open until 9 PM',
      walkTime: '7 min walk',
      amenities: 'Food Court • Lounge • Games Room',
      address: 'University Student Union, CSULB',
      description:
        'Central student hub with dining options, lounges, meeting rooms, and the Beach Games Center.',
      lat: 33.7812,
      lng: -118.1137,
      zoom: 18,
      concept3dLocationId: '91380',
    },
    {
      id: 'bookstore',
      name: 'CSULB Bookstore',
      shortLabel: 'Bookstore',
      category: 'services',
      status: 'Open until 6 PM',
      walkTime: '6 min walk',
      amenities: 'Textbooks • Supplies • Beach Gear',
      address: '49er Shops Bookstore, CSULB',
      description:
        'Official campus bookstore operated by 49er Shops for course materials, tech accessories, and CSULB apparel.',
      lat: 33.7801,
      lng: -118.1132,
      zoom: 18,
      concept3dLocationId: '91382',
    },
    {
      id: 'vec',
      name: 'Vivian Engineering Center (VEC)',
      shortLabel: 'VEC',
      category: 'study',
      status: 'Open until 10 PM',
      walkTime: '5 min walk',
      amenities: 'CECS Labs • Study Lounges • Tutoring',
      address: 'Vivian Engineering Center, CSULB',
      description:
        'Engineering and computer science building featuring instructional labs, project spaces, and tutoring areas.',
      lat: 33.7828,
      lng: -118.1105,
      zoom: 18,
    },
    {
      id: 'ecs',
      name: 'Engineering & Computer Science (ECS)',
      shortLabel: 'ECS',
      category: 'study',
      status: 'Open until 10 PM',
      walkTime: '5 min walk',
      amenities: 'CS Labs • Lecture Halls • Faculty Offices',
      address: 'Engineering and Computer Science Building, CSULB',
      description:
        'Primary instructional and lab building for Computer Science and Engineering coursework on the east side of campus.',
      lat: 33.7824,
      lng: -118.1116,
      zoom: 18,
    },
    {
      id: 'horn',
      name: 'Horn Center',
      shortLabel: 'Horn Center',
      category: 'study',
      status: 'Open Weekday Hours',
      walkTime: '4 min walk',
      amenities: 'Computer Labs • Study Rooms • Advising',
      address: 'Horn Center, CSULB',
      description:
        'Academic computing and study hub near the center of campus with open workstations and group study spaces.',
      lat: 33.7805,
      lng: -118.1155,
      zoom: 18,
    },
    {
      id: 'brotman',
      name: 'Brotman Hall',
      shortLabel: 'Brotman',
      category: 'services',
      status: 'Open Weekday Hours',
      walkTime: '5 min walk',
      amenities: 'Enrollment Services • Financial Aid • Advising',
      address: 'Brotman Hall, CSULB',
      description:
        'Administrative building housing admissions, registration, financial aid, and student support offices.',
      lat: 33.7796,
      lng: -118.1149,
      zoom: 18,
    },
    {
      id: 'peterson',
      name: 'Peterson Hall 1 (PH1)',
      shortLabel: 'PH1',
      category: 'study',
      status: 'Open Weekday Hours',
      walkTime: '5 min walk',
      amenities: 'Lecture Halls • Classrooms • Study Areas',
      address: 'Peterson Hall 1, CSULB',
      description:
        'Central classroom and lecture building serving undergraduate general education and upper-division courses.',
      lat: 33.7788,
      lng: -118.1125,
      zoom: 18,
    },
    {
      id: 'hsci',
      name: 'Hall of Science (HSCI)',
      shortLabel: 'HSCI',
      category: 'study',
      status: 'Open Weekday Hours',
      walkTime: '6 min walk',
      amenities: 'Science Labs • Lecture Halls • Faculty Labs',
      address: 'Hall of Science, CSULB',
      description:
        'Natural sciences facility with teaching and research laboratories and lecture auditoriums.',
      lat: 33.7816,
      lng: -118.1124,
      zoom: 18,
    },
    {
      id: 'cob',
      name: 'College of Business (COB)',
      shortLabel: 'COB',
      category: 'study',
      status: 'Open Weekday Hours',
      walkTime: '6 min walk',
      amenities: 'Classrooms • Advising • Career Center',
      address: 'College of Business, CSULB',
      description:
        'Academic facility for business programs, student organizations, and career services.',
      lat: 33.7819,
      lng: -118.1162,
      zoom: 18,
    },
    {
      id: 'srwc',
      name: 'Student Recreation & Wellness Center (SRWC)',
      shortLabel: 'SRWC',
      category: 'services',
      status: 'Open Daily',
      walkTime: '8 min walk',
      amenities: 'Fitness Center • Indoor Pool • Climbing Wall',
      address: 'Student Recreation & Wellness Center, CSULB',
      description:
        'Campus recreation complex featuring cardio and strength floors, courts, climbing wall, and aquatics.',
      lat: 33.7836,
      lng: -118.1135,
      zoom: 18,
    },
    {
      id: 'pyramid',
      name: 'Walter Pyramid',
      shortLabel: 'Pyramid',
      category: 'services',
      status: 'Open Event Hours',
      walkTime: '8 min walk',
      amenities: 'Athletics • Fitness • Arena',
      address: 'Walter Pyramid, CSULB',
      description:
        'Multi-purpose indoor arena on north campus hosting Beach Athletics events and campus programs.',
      lat: 33.7874,
      lng: -118.1144,
      zoom: 18,
    },
    {
      id: 'outpost',
      name: 'The Outpost Grill & Dining',
      shortLabel: 'Outpost',
      category: 'food',
      status: 'Open Campus Hours',
      walkTime: '7 min walk',
      amenities: 'Dining • Casual Meals • Seating',
      address: 'The Outpost, CSULB',
      description:
        'Campus dining spot on the northern side of campus convenient to residence halls and north parking lots.',
      lat: 33.7852,
      lng: -118.1123,
      zoom: 18,
    },
    {
      id: 'g1',
      name: 'G1 Parking Lot',
      shortLabel: 'Lot G1',
      category: 'parking',
      status: 'Student Permit Parking',
      walkTime: '6 min walk',
      amenities: 'General Student Parking • East Campus Access',
      address: 'G1 Parking Lot, CSULB',
      description:
        'Student permit lot providing access toward the engineering and central campus zones.',
      lat: 33.7814,
      lng: -118.1095,
      zoom: 18,
    },
    {
      id: 'g2',
      name: 'G2 Parking Lot',
      shortLabel: 'Lot G2',
      category: 'parking',
      status: 'Student Permit Parking',
      walkTime: '5 min walk',
      amenities: 'General Student Parking • EV Chargers nearby',
      address: 'G2 Parking Lot, CSULB',
      description:
        'North campus general student parking lot near the Pyramid Parking Structure and north campus walkways.',
      lat: 33.7865,
      lng: -118.1147,
      zoom: 18,
      concept3dLocationId: '91383',
    },
    {
      id: 'g3',
      name: 'G3 Parking Lot',
      shortLabel: 'Lot G3',
      category: 'parking',
      status: 'Student Permit Parking',
      walkTime: '5 min walk',
      amenities: 'General Student Parking • Central-East Access',
      address: 'G3 Parking Lot, CSULB',
      description:
        'General student parking lot serving eastern and central academic buildings.',
      lat: 33.7832,
      lng: -118.1168,
      zoom: 18,
    },
    {
      id: 'g4',
      name: 'G4 Parking Lot',
      shortLabel: 'Lot G4',
      category: 'parking',
      status: 'Student Permit Parking',
      walkTime: '5 min walk',
      amenities: 'General Student Parking • Near COB & Horn Center',
      address: 'G4 Parking Lot, CSULB',
      description:
        'Convenient student parking lot near the College of Business and central campus walkways.',
      lat: 33.7826,
      lng: -118.1179,
      zoom: 18,
    },
    {
      id: 'g6',
      name: 'G6 Parking Lot',
      shortLabel: 'Lot G6',
      category: 'parking',
      status: 'Student Permit Parking',
      walkTime: '6 min walk',
      amenities: 'General Student Parking • Near USU & Library',
      address: 'G6 Parking Lot, CSULB',
      description:
        'General student parking area with direct pedestrian routes toward the USU and University Library.',
      lat: 33.7785,
      lng: -118.1169,
      zoom: 18,
    },
    {
      id: 'pyramid-structure',
      name: 'Pyramid Parking Structure',
      shortLabel: 'Pyramid Lot',
      category: 'parking',
      status: 'Multi-Level Permit Parking',
      walkTime: '6 min walk',
      amenities: 'Covered Parking • EV Stations • North Campus',
      address: 'Pyramid Parking Structure, CSULB',
      description:
        'Multi-level parking structure on north campus near the Walter Pyramid and SRWC.',
      lat: 33.7859,
      lng: -118.1162,
      zoom: 18,
    },
  ];

  const [resources, setResources] = useState<CampusResource[]>(initialResources);
  const [selectedResource, setSelectedResource] = useState<CampusResource>(initialResources[0]);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);
  const selectResourceRef = useRef<(res: CampusResource) => void>(() => {});

  const focusAndZoomLocation = (
    resource: CampusResource,
    routing = false,
    targetZoom = resource.zoom
  ) => {
    setSelectedResource(resource);
    setIsRoutingActive(routing);
    setShowResults(false);
    setCurrentZoom(targetZoom);
    setZoomNotice(`Zoomed to ${resource.name} (z${targetZoom})`);

    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([resource.lat, resource.lng], targetZoom, {
        duration: 0.65,
      });
    }
  };

  selectResourceRef.current = (resource: CampusResource) => {
    setSearchQuery(resource.name);
    focusAndZoomLocation(resource, false, resource.zoom);
  };

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: CSULB_CENTER,
      zoom: 16,
      zoomControl: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 20,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    markersLayerRef.current = layerGroup;
    mapInstanceRef.current = map;

    requestAnimationFrame(() => {
      map.invalidateSize();
    });

    map.on('zoomend', () => {
      setCurrentZoom(map.getZoom());
    });

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
      routeLineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const timer = window.setTimeout(() => {
      mapInstanceRef.current?.invalidateSize();
    }, 100);
    return () => window.clearTimeout(timer);
  }, [isFullScreen]);

  useEffect(() => {
    const layerGroup = markersLayerRef.current;
    if (!layerGroup) return;

    layerGroup.clearLayers();

    resources.forEach((res) => {
      if (activeCategory !== 'all' && res.category !== activeCategory) return;

      const isSelected = selectedResource.id === res.id;
      const html = showMapLabels
        ? `<div style="
            display: inline-flex;
            align-items: center;
            gap: 4px;
            padding: ${isSelected ? '4px 9px' : '3px 7px'};
            border-radius: 999px;
            background: ${isSelected ? '#FFC72C' : 'rgba(0, 43, 73, 0.92)'};
            color: ${isSelected ? '#002B49' : '#FFFFFF'};
            border: 2px solid ${isSelected ? '#002B49' : '#FFC72C'};
            font-size: ${isSelected ? '11px' : '10px'};
            font-weight: 900;
            white-space: nowrap;
            transform: translate(-50%, -50%);
            box-shadow: 0 3px 8px rgba(0,0,0,0.3);
          ">${isSelected ? '📍 ' : ''}${res.shortLabel}</div>`
        : `<div style="
            width: ${isSelected ? '14px' : '10px'};
            height: ${isSelected ? '14px' : '10px'};
            border-radius: 50%;
            background: ${isSelected ? '#FFC72C' : '#002B49'};
            border: 2px solid ${isSelected ? '#002B49' : '#FFC72C'};
            transform: translate(-50%, -50%);
            box-shadow: 0 2px 6px rgba(0,0,0,0.35);
          "></div>`;

      const icon = L.divIcon({
        html,
        className: 'csulb-geo-marker',
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([res.lat, res.lng], {
        icon,
        zIndexOffset: isSelected ? 1000 : 0,
      });

      marker.on('click', () => {
        selectResourceRef.current(res);
      });

      marker.addTo(layerGroup);
    });
  }, [resources, selectedResource, activeCategory, showMapLabels]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (routeLineRef.current) {
      map.removeLayer(routeLineRef.current);
      routeLineRef.current = null;
    }

    if (isRoutingActive) {
      const origin: [number, number] = [33.7772, -118.1144];
      const dest: [number, number] = [selectedResource.lat, selectedResource.lng];
      routeLineRef.current = L.polyline([origin, dest], {
        color: '#002B49',
        weight: 4,
        dashArray: '8, 8',
      }).addTo(map);
    }
  }, [isRoutingActive, selectedResource]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;

    const matched = resources.filter((res) => matchesResourceQuery(res, trimmed));

    if (matched.length > 0) {
      focusAndZoomLocation(matched[0], false, matched[0].zoom);
      return;
    }

    const formattedName = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
    const customResource: CampusResource = {
      id: `custom-${Date.now()}`,
      name: formattedName,
      shortLabel: formattedName,
      category: 'services',
      status: 'Campus Facility Located',
      walkTime: '5-8 min walk',
      amenities: 'CSULB Campus Location',
      address: `${trimmed}, CSULB`,
      description: `${formattedName} is a designated location within the California State University, Long Beach campus perimeter with accessible pedestrian pathways.`,
      lat: CSULB_CENTER[0],
      lng: CSULB_CENTER[1],
      zoom: 18,
    };

    setResources((prev) => [customResource, ...prev]);
    focusAndZoomLocation(customResource, false, customResource.zoom);
  };

  const handleSelectResource = (resource: CampusResource) => {
    setSearchQuery(resource.name);
    focusAndZoomLocation(resource, false, resource.zoom);
  };

  const toggleBookmark = (id: string) => {
    setBookmarkedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredResources = resources.filter((item) => {
    const matchesSearch = matchesResourceQuery(item, searchQuery);
    const matchesCategory = activeCategory === 'all' || item.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  const handleGetDirections = () => {
    focusAndZoomLocation(selectedResource, true, Math.max(17, selectedResource.zoom - 1));
  };

  const getConcept3dDirectionsUrl = (res: CampusResource): string => {
    const baseUrl = `https://map.concept3d.com/?id=${CSULB_MAP_ID}`;
    if (res.concept3dLocationId) {
      return `${baseUrl}#!ct/91209,${res.concept3dLocationId}`;
    }
    return `${baseUrl}#!s/${encodeURIComponent(res.name)}/mc/${res.lat},${res.lng}/z/${res.zoom}`;
  };

  const isBookmarked = bookmarkedIds.includes(selectedResource.id);

  return (
    <div
      style={{
        padding: '24px 20px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        maxWidth: '1200px',
        margin: '0 auto',
        color: '#1A1A1A',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: '20px',
        }}
      >
        <div>
          <span
            style={{
              fontSize: '11px',
              fontWeight: '800',
              color: '#6B7280',
              letterSpacing: '1.2px',
              textTransform: 'uppercase',
            }}
          >
            CAMPUS RESOURCE FINDER
          </span>
          <h2
            style={{
              margin: '4px 0 0 0',
              fontSize: '28px',
              fontWeight: '900',
              color: '#002B49',
              letterSpacing: '-0.5px',
            }}
          >
            Explore the Beach
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setIsFullScreen(!isFullScreen)}
          style={{
            padding: '10px 16px',
            background: '#002B49',
            color: '#FFC72C',
            border: 'none',
            borderRadius: '0.75rem',
            cursor: 'pointer',
            fontWeight: '800',
            fontSize: '13px',
            boxShadow: '0 2px 4px rgba(0,43,73,0.2)',
          }}
        >
          {isFullScreen ? 'Exit Fullscreen' : '🗺️ Expand Fullscreen'}
        </button>
      </div>

      <form
        onSubmit={handleSearchSubmit}
        style={{ marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}
      >
        <div style={{ display: 'flex', gap: '10px' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <span
              style={{
                position: 'absolute',
                left: '16px',
                top: '50%',
                transform: 'translateY(-50%)',
                fontSize: '16px',
                color: '#6B7280',
              }}
            >
              🔍
            </span>
            <input
              type="text"
              placeholder="Search buildings, food, or parking (e.g. G2, G4, Pyramid Structure, Brotman, ECS)..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowResults(true);
              }}
              onFocus={() => setShowResults(true)}
              style={{
                width: '100%',
                padding: '14px 16px 14px 46px',
                borderRadius: '1rem',
                border: '1.5px solid #D1D5DB',
                fontSize: '15px',
                outline: 'none',
                background: '#FFFFFF',
                boxSizing: 'border-box',
                fontWeight: '600',
                color: '#1F2937',
                boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
              }}
            />
          </div>
          <button
            type="submit"
            style={{
              padding: '0 24px',
              background: '#002B49',
              color: '#FFC72C',
              border: 'none',
              borderRadius: '1rem',
              fontWeight: '900',
              fontSize: '15px',
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(0,43,73,0.2)',
            }}
          >
            Search & Zoom
          </button>
        </div>

        <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '4px' }}>
          {[
            { id: 'all', label: 'All', icon: '☷' },
            { id: 'study', label: 'Study', icon: '📖' },
            { id: 'food', label: 'Food', icon: '🍽️' },
            { id: 'services', label: 'Services', icon: '🏢' },
            { id: 'parking', label: 'Parking', icon: '🅿️' },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setActiveCategory(cat.id);
                setShowResults(true);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '10px 18px',
                borderRadius: '2rem',
                border: activeCategory === cat.id ? 'none' : '1.5px solid #E5E7EB',
                background: activeCategory === cat.id ? '#002B49' : '#FFFFFF',
                color: activeCategory === cat.id ? '#FFC72C' : '#374151',
                fontWeight: '800',
                fontSize: '14px',
                cursor: 'pointer',
                boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                whiteSpace: 'nowrap',
              }}
            >
              <span>{cat.icon}</span> {cat.label}
            </button>
          ))}
        </div>
      </form>

      {showResults && (
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: '1rem',
            border: '1.5px solid #E5E7EB',
            boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
            marginBottom: '20px',
            padding: '16px',
            maxHeight: '300px',
            overflowY: 'auto',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '10px',
            }}
          >
            <span
              style={{
                fontSize: '12px',
                fontWeight: '800',
                color: '#6B7280',
                textTransform: 'uppercase',
              }}
            >
              Campus Locations ({filteredResources.length})
            </span>
            <button
              type="button"
              onClick={() => setShowResults(false)}
              style={{
                background: 'none',
                border: 'none',
                color: '#6B7280',
                fontWeight: '800',
                cursor: 'pointer',
                fontSize: '12px',
              }}
            >
              Close ✕
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {filteredResources.map((res) => (
              <div
                key={res.id}
                onClick={() => handleSelectResource(res)}
                style={{
                  padding: '12px 14px',
                  borderRadius: '0.75rem',
                  background: selectedResource.id === res.id ? '#FEF3C7' : '#F9FAFB',
                  border:
                    selectedResource.id === res.id
                      ? '1.5px solid #FFC72C'
                      : '1px solid #E5E7EB',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontWeight: '900', color: '#002B49', fontSize: '15px' }}>
                    {res.name}
                  </div>
                  <div style={{ fontSize: '12px', color: '#4B5563', marginTop: '2px' }}>
                    {res.status} &nbsp;•&nbsp; {res.walkTime} &nbsp;•&nbsp; Zoom z{res.zoom}
                  </div>
                </div>
                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: '800',
                    color: '#002B49',
                    background: '#FFC72C',
                    padding: '4px 12px',
                    borderRadius: '1rem',
                  }}
                >
                  Zoom & Select 🔍
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div
        style={{
          width: '100%',
          border: '1px solid #E5E7EB',
          borderRadius: '1.25rem',
          overflow: 'hidden',
          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.08)',
          position: isFullScreen ? 'fixed' : 'relative',
          top: isFullScreen ? 0 : 'auto',
          left: isFullScreen ? 0 : 'auto',
          zIndex: isFullScreen ? 9999 : 1,
          background: '#ffffff',
          height: isFullScreen ? '100vh' : '520px',
          marginBottom: '20px',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '14px',
            left: '14px',
            zIndex: 500,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: 'rgba(0, 43, 73, 0.92)',
            color: '#FFFFFF',
            padding: '8px 12px',
            borderRadius: '0.75rem',
            fontSize: '12px',
            fontWeight: '800',
            boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
          }}
        >
          <span style={{ color: '#FFC72C' }}>📍 {selectedResource.name}</span>
          <span>•</span>
          <span>z{currentZoom}</span>
          <button
            type="button"
            onClick={() => mapInstanceRef.current?.zoomIn()}
            title="Zoom In"
            style={{
              background: '#FFC72C',
              color: '#002B49',
              border: 'none',
              borderRadius: '6px',
              width: '24px',
              height: '24px',
              fontWeight: '900',
              cursor: 'pointer',
            }}
          >
            +
          </button>
          <button
            type="button"
            onClick={() => mapInstanceRef.current?.zoomOut()}
            title="Zoom Out"
            style={{
              background: '#FFFFFF',
              color: '#002B49',
              border: 'none',
              borderRadius: '6px',
              width: '24px',
              height: '24px',
              fontWeight: '900',
              cursor: 'pointer',
            }}
          >
            −
          </button>
          <button
            type="button"
            onClick={() => setShowMapLabels((prev) => !prev)}
            style={{
              background: showMapLabels ? '#FFC72C' : 'transparent',
              color: showMapLabels ? '#002B49' : '#FFFFFF',
              border: '1px solid rgba(255,199,44,0.6)',
              borderRadius: '6px',
              padding: '2px 8px',
              fontSize: '11px',
              fontWeight: '800',
              cursor: 'pointer',
            }}
          >
            {showMapLabels ? 'Labels: On' : 'Labels: Off'}
          </button>
          <button
            type="button"
            onClick={() => {
              mapInstanceRef.current?.flyTo(CSULB_CENTER, 16);
              setZoomNotice(null);
            }}
            style={{
              background: 'transparent',
              color: '#FFC72C',
              border: '1px solid rgba(255,199,44,0.5)',
              borderRadius: '6px',
              padding: '2px 8px',
              fontSize: '11px',
              fontWeight: '800',
              cursor: 'pointer',
            }}
          >
            Reset
          </button>
        </div>

        {zoomNotice && (
          <div
            style={{
              position: 'absolute',
              bottom: '14px',
              left: '14px',
              zIndex: 500,
              background: '#FFC72C',
              color: '#002B49',
              padding: '6px 12px',
              borderRadius: '0.6rem',
              fontSize: '12px',
              fontWeight: '900',
              boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
            }}
          >
            🔍 {zoomNotice}
          </div>
        )}

        {isFullScreen && (
          <button
            type="button"
            onClick={() => setIsFullScreen(false)}
            style={{
              position: 'absolute',
              top: '20px',
              right: '20px',
              zIndex: 10000,
              background: '#DC2626',
              color: '#fff',
              border: 'none',
              padding: '10px 16px',
              borderRadius: '0.75rem',
              cursor: 'pointer',
              fontWeight: '900',
              boxShadow: '0 4px 6px rgba(0,0,0,0.2)',
            }}
          >
            Close X
          </button>
        )}

        <style>{`
          .csulb-geo-marker {
            background: transparent !important;
            border: none !important;
          }
        `}</style>
        <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />
      </div>

      <div
        style={{
          background: '#FFFFFF',
          borderRadius: '1.5rem',
          padding: '24px',
          border: '1px solid #E5E7EB',
          boxShadow: '0 10px 25px -5px rgba(0,0,0,0.08)',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <span
              style={{
                fontSize: '11px',
                fontWeight: '800',
                color: '#6B7280',
                letterSpacing: '1px',
                textTransform: 'uppercase',
              }}
            >
              SELECTED LOCATION (ZOOM z{currentZoom} • TARGET z{selectedResource.zoom})
            </span>
            <h3
              style={{
                margin: '4px 0 6px 0',
                fontSize: '24px',
                fontWeight: '900',
                color: '#002B49',
                letterSpacing: '-0.3px',
              }}
            >
              {selectedResource.name}
            </h3>
            <p
              style={{
                margin: 0,
                fontSize: '14px',
                color: '#047857',
                fontWeight: '700',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: '#10B981',
                  display: 'inline-block',
                }}
              />
              {selectedResource.status} &nbsp;•&nbsp;{' '}
              <span style={{ color: '#4B5563' }}>{selectedResource.walkTime}</span> &nbsp;•&nbsp;{' '}
              <span style={{ color: '#4B5563' }}>{selectedResource.amenities}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => toggleBookmark(selectedResource.id)}
            title={isBookmarked ? 'Remove Bookmark' : 'Save Location'}
            style={{
              background: isBookmarked ? '#FEF3C7' : '#F3F4F6',
              border: isBookmarked ? '1.5px solid #FFC72C' : '1px solid #D1D5DB',
              borderRadius: '0.75rem',
              padding: '8px 12px',
              cursor: 'pointer',
              fontSize: '18px',
            }}
          >
            {isBookmarked ? '⭐ Saved' : '🔖 Save'}
          </button>
        </div>

        <div
          style={{
            backgroundColor: '#FAF9F5',
            borderRadius: '1rem',
            padding: '16px',
            border: '1px solid #E5E7EB',
            marginTop: '4px',
          }}
        >
          <h4
            style={{
              margin: '0 0 6px 0',
              fontSize: '13px',
              fontWeight: '800',
              color: '#002B49',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
            }}
          >
            📍 Location Details & Overview
          </h4>
          <p
            style={{
              margin: 0,
              fontSize: '14px',
              color: '#374151',
              lineHeight: '1.6',
              fontWeight: '500',
            }}
          >
            {selectedResource.description}
          </p>
        </div>

        {isRoutingActive && (
          <div
            style={{
              background: '#FEF3C7',
              color: '#92400E',
              padding: '10px 14px',
              borderRadius: '0.5rem',
              fontSize: '13px',
              fontWeight: '800',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>
              🧭 Route preview active to {selectedResource.name} ({selectedResource.lat.toFixed(4)},{' '}
              {selectedResource.lng.toFixed(4)})
            </span>
            <button
              type="button"
              onClick={() => focusAndZoomLocation(selectedResource, false, 16)}
              style={{
                background: 'none',
                border: 'none',
                color: '#92400E',
                fontWeight: '900',
                cursor: 'pointer',
                fontSize: '12px',
                textDecoration: 'underline',
              }}
            >
              Reset View
            </button>
          </div>
        )}

        <div style={{ display: 'flex', gap: '12px', marginTop: '4px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleGetDirections}
            style={{
              flex: 1,
              minWidth: '180px',
              background: '#FFC72C',
              color: '#002B49',
              border: 'none',
              borderRadius: '1rem',
              padding: '16px',
              fontWeight: '900',
              fontSize: '15px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              boxShadow: '0 4px 12px rgba(255, 199, 44, 0.35)',
            }}
          >
            <span>🧭 Show route on map</span>
          </button>

          <button
            type="button"
            onClick={() => {
              window.location.assign(getConcept3dDirectionsUrl(selectedResource));
            }}
            style={{
              flex: 1,
              minWidth: '200px',
              background: '#002B49',
              color: '#FFC72C',
              border: 'none',
              borderRadius: '1rem',
              padding: '16px',
              fontWeight: '900',
              fontSize: '15px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            <span>↗ CSULB Map Directions</span>
          </button>

          <button
            type="button"
            onClick={() => focusAndZoomLocation(selectedResource, isRoutingActive, selectedResource.zoom)}
            style={{
              padding: '16px 20px',
              background: '#002B49',
              color: '#FFC72C',
              border: 'none',
              borderRadius: '1rem',
              fontWeight: '800',
              fontSize: '15px',
              cursor: 'pointer',
            }}
          >
            🎯 Zoom & Re-center
          </button>

          <button
            type="button"
            onClick={() =>
              alert(
                `Details for ${selectedResource.name}:\nAddress: ${selectedResource.address}\nCoordinates: ${selectedResource.lat}, ${selectedResource.lng}\nStatus: ${selectedResource.status}\nFacilities: ${selectedResource.amenities}`
              )
            }
            style={{
              padding: '16px 24px',
              background: '#F3F4F6',
              color: '#1F2937',
              border: '1.5px solid #D1D5DB',
              borderRadius: '1rem',
              fontWeight: '800',
              fontSize: '15px',
              cursor: 'pointer',
            }}
          >
            View details
          </button>
        </div>
      </div>
    </div>
  );
};
