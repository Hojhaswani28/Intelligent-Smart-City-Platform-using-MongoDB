import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import toast from 'react-hot-toast';
import {
    HiOutlineMap,
    HiOutlineLocationMarker,
    HiOutlineChevronDoubleRight,
    HiOutlineChevronDoubleLeft,
    HiOutlinePlus,
    HiOutlineTrash,
    HiOutlineClock,
    HiOutlineEye
} from 'react-icons/hi';

/* ─────────────────────────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────────────────────────── */
const API = 'http://localhost:5000/api/smart-transport';

/* ─────────────────────────────────────────────────────────────
   3-D BUS SVG — Isometric styles on a dark map
───────────────────────────────────────────────────────────── */
function buildBusSVG(angleDeg) {
    return `
    <div style="
        width:52px;height:52px;
        transform:rotate(${angleDeg}deg);
        filter:drop-shadow(0 4px 10px rgba(0, 255, 255, 0.4));
        transition:transform 0.1s linear;
    ">
        <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
            <!-- Shadow layer -->
            <ellipse cx="52" cy="78" rx="22" ry="6" fill="#000" fill-opacity="0.5"/>
            <!-- Main body -->
            <rect x="22" y="28" width="56" height="42" rx="9" fill="#06b6d4"/> <!-- Cyan-500 -->
            <!-- Top panel (lighter neon) -->
            <rect x="22" y="28" width="56" height="16" rx="9" fill="#22d3ee"/> <!-- Cyan-400 -->
            <!-- Front grille strip -->
            <rect x="74" y="38" width="4" height="22" rx="2" fill="#a5f3fc" fill-opacity="0.8"/>
            <!-- Windows row -->
            <rect x="28" y="33" width="11" height="9"  rx="2" fill="#cffafe" fill-opacity="0.85"/>
            <rect x="43" y="33" width="11" height="9"  rx="2" fill="#cffafe" fill-opacity="0.85"/>
            <rect x="58" y="33" width="11" height="9"  rx="2" fill="#cffafe" fill-opacity="0.85"/>
            <!-- Body highlight stripe -->
            <rect x="22" y="46" width="56" height="3"  rx="1" fill="#ecfeff" fill-opacity="0.3"/>
            <!-- Wheels -->
            <circle cx="35" cy="72" r="7" fill="#1e293b"/>
            <circle cx="35" cy="72" r="3" fill="#475569"/>
            <circle cx="65" cy="72" r="7" fill="#1e293b"/>
            <circle cx="65" cy="72" r="3" fill="#475569"/>
            <!-- Headlight -->
            <circle cx="78" cy="50" r="3" fill="#fde047" fill-opacity="0.9"/>
        </svg>
    </div>`;
}

/* ─────────────────────────────────────────────────────────────
   HELPER – lerp between two lat/lng coordinates
───────────────────────────────────────────────────────────── */
function lerp(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

/* ─────────────────────────────────────────────────────────────
   STOP MARKER icons (Neon Blue)
───────────────────────────────────────────────────────────── */
function makeStopIcon(isActive = false) {
    return L.divIcon({
        className: '',
        html: `
        <div style="
            display:flex;flex-direction:column;align-items:center;
            pointer-events:none;
        ">
            <div style="
                width:14px;height:14px;border-radius:50%;
                background:${isActive ? '#f59e0b' : '#06b6d4'};
                border:2px solid ${isActive ? '#fde68a' : '#22d3ee'};
                box-shadow:0 0 ${isActive ? '14px #f59e0b' : '10px rgba(6,182,212,0.8)'};
                transition:all 0.3s;
            "></div>
        </div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7]
    });
}

const CitizenView = ({ user }) => {
    const mapRef        = useRef(null);
    const mapInst       = useRef(null);
    const busMarker     = useRef(null);
    const routeLine     = useRef(null);
    const stopMarkers   = useRef([]);
    const animFrame     = useRef(null);
    const simState      = useRef({ idx: 0, dir: 1, startTime: null, duration: 0 });

    const [routes,        setRoutes]        = useState([]);
    const [selectedRoute, setSelectedRoute] = useState(null);
    const [stops,         setStops]         = useState([]);
    
    // UI state
    const [currentStop,   setCurrentStop]   = useState(null);
    const [nextStop,      setNextStop]      = useState(null);
    const [busStatus,     setBusStatus]     = useState('');
    const [timeRemaining, setTimeRemaining] = useState('');
    const [direction,     setDirection]     = useState(1);
    const [showStopDetails, setShowStopDetails] = useState(false);

    // Initial Config
    useEffect(() => {
        if (mapInst.current || !mapRef.current) return;
        mapInst.current = L.map(mapRef.current, {
            zoomControl: false,
            attributionControl: false,
        }).setView([12.9716, 77.5946], 13);
        
        // Pure dark map
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png', {
            maxZoom: 19
        }).addTo(mapInst.current);
        L.control.zoom({ position: 'bottomright' }).addTo(mapInst.current);
    }, []);

    // Load Routes
    useEffect(() => {
        const fetchRoutes = async () => {
            try {
                const cfg = { headers: { Authorization: `Bearer ${user.token}` } };
                const r = await axios.get(`${API}/routes`, cfg);
                setRoutes(r.data);
                if (r.data.length > 0) selectRoute(r.data[0], cfg);
            } catch {
                toast.error('Failed to load public transport routes');
            }
        };
        fetchRoutes();
    }, [user.token]);

    const selectRoute = async (route, cfgOverride) => {
        const cfg = cfgOverride || { headers: { Authorization: `Bearer ${user.token}` } };
        setSelectedRoute(route);
        cancelAnimation();

        try {
            const stopsRes = await axios.get(`${API}/routes/${route._id}/stops`, cfg);
            setStops(stopsRes.data);
            drawRoute(stopsRes.data);
            startSimulation(stopsRes.data);
        } catch {
            toast.error('Failed to load route details');
        }
    };

    const drawRoute = (stopsData) => {
        const map = mapInst.current;
        if (!map) return;
        if (routeLine.current) map.removeLayer(routeLine.current);
        stopMarkers.current.forEach(m => map.removeLayer(m));
        stopMarkers.current = [];
        if (busMarker.current) { map.removeLayer(busMarker.current); busMarker.current = null; }

        if (stopsData.length < 2) return;

        const latlngs = stopsData.map(s => [s.latitude, s.longitude]);

        routeLine.current = L.polyline(latlngs, {
            color: '#06b6d4', // neon blue
            weight: 8, // Thicker so it's easier to click
            opacity: 0.9,
            lineJoin: 'round',
        }).addTo(map);

        routeLine.current.on('click', () => {
            setShowStopDetails(true);
        });

        stopsData.forEach((s) => {
            const m = L.marker([s.latitude, s.longitude], { icon: makeStopIcon(false) }).addTo(map);
            stopMarkers.current.push(m);
        });

        map.fitBounds(routeLine.current.getBounds(), { padding: [60, 60] });
    };

    const cancelAnimation = () => {
        if (animFrame.current) cancelAnimationFrame(animFrame.current);
        animFrame.current = null;
    };

    const formatTime = (secs) => {
        if (secs < 60) return `${Math.ceil(secs)} seconds`;
        const m = Math.floor(secs / 60);
        const s = Math.ceil(secs % 60);
        return `${m}m ${s}s`;
    };

    const PAUSE_MS = 3000;

    const startSimulation = (stopsData) => {
        cancelAnimation();
        if (stopsData.length < 2) return;

        simState.current = { idx: 0, dir: 1, startTime: null, duration: stopsData[0].timeToNext * 1000, pausedUntil: null };
        setDirection(1);

        const tick = (timestamp) => {
            const st = simState.current;
            if (!st.startTime) st.startTime = timestamp;

            // Handle Stop Pauses
            if (st.pausedUntil) {
                if (timestamp >= st.pausedUntil) {
                    st.pausedUntil = null;
                    st.startTime = timestamp;
                    st.duration = (stopsData[st.idx]?.timeToNext || 30) * 1000;
                } else {
                    animFrame.current = requestAnimationFrame(tick);
                    return;
                }
            }

            const from = stopsData[st.idx];
            const to   = stopsData[st.idx + st.dir];

            // Reached array bounds => reverse!
            if (!to) {
                st.dir *= -1;
                setDirection(d => d * -1);
                st.startTime = timestamp;
                animFrame.current = requestAnimationFrame(tick);
                return;
            }

            const elapsed = timestamp - st.startTime;
            let progress = elapsed / st.duration;
            if (progress > 1) progress = 1;

            const pos    = lerp([from.latitude, from.longitude], [to.latitude, to.longitude], progress);
            const angle  = Math.atan2(to.latitude - from.latitude, to.longitude - from.longitude) * (180 / Math.PI);
            const svgAngle = 90 - angle;

            // Map update
            const map = mapInst.current;
            if (map) {
                const busIcon = L.divIcon({
                    className: '',
                    html: buildBusSVG(svgAngle),
                    iconSize: [52, 52],
                    iconAnchor: [26, 26]
                });
                if (!busMarker.current) {
                    busMarker.current = L.marker(pos, { icon: busIcon, zIndexOffset: 1000 }).addTo(map);
                } else {
                    busMarker.current.setLatLng(pos).setIcon(busIcon);
                }
            }

            // Sync UI
            const remainingSecs = (st.duration - elapsed) / 1000;
            setTimeRemaining(formatTime(remainingSecs > 0 ? remainingSecs : 0));
            setBusStatus(`On the way to ${to.name}`);
            setCurrentStop(null);
            setNextStop(to);
            stopMarkers.current.forEach(m => m.setIcon(makeStopIcon(false)));

            // Arrived
            if (progress >= 1) {
                st.idx += st.dir;
                st.pausedUntil = timestamp + PAUSE_MS;
                
                const arrivedStop = stopsData[st.idx];
                setCurrentStop(arrivedStop);
                setNextStop(stopsData[st.idx + st.dir] || null);
                setBusStatus(`At ${arrivedStop.name}`);
                setTimeRemaining('0 seconds');

                if (stopMarkers.current[st.idx]) {
                    stopMarkers.current[st.idx].setIcon(makeStopIcon(true));
                }
            }

            animFrame.current = requestAnimationFrame(tick);
        };

        animFrame.current = requestAnimationFrame(tick);
    };

    useEffect(() => () => cancelAnimation(), []);

    return (
        <div className="h-[calc(100vh-120px)] flex flex-col gap-5">
            {/* Top Bar for selection */}
            <div className="glass-card px-5 py-3 rounded-2xl flex items-center justify-between border border-cyan-500/20">
                <div className="flex gap-2 w-full max-w-xl overflow-x-auto custom-scrollbar pb-1">
                    {routes.map(r => (
                        <button
                            key={r._id}
                            onClick={() => selectRoute(r)}
                            className={`whitespace-nowrap flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider border transition-all ${
                                selectedRoute?._id === r._id
                                    ? 'bg-cyan-600 text-white border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.4)]'
                                    : 'bg-slate-900/80 text-slate-400 border-white/10 hover:bg-slate-800 hover:text-white'
                            }`}
                        >
                            <HiOutlineMap size={14} /> {r.startLocation} → {r.destination}
                        </button>
                    ))}
                    {routes.length === 0 && <p className="text-sm text-slate-400 italic">No routes available</p>}
                </div>
                
                {/* Live Tracking Box */}
                <div className="flex bg-slate-900/60 rounded-xl overflow-hidden border border-white/10 shrink-0 shadow-lg">
                    <div className="px-5 py-2.5 bg-cyan-500/10 border-r border-white/10 flex flex-col justify-center">
                        <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest flex items-center gap-1">
                            <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-pulse" /> Live Status
                        </span>
                        <span className="text-sm font-bold text-white mt-1">{busStatus || 'Waiting...'}</span>
                    </div>
                    <div className="px-5 py-2.5 flex flex-col justify-center">
                         <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest flex items-center gap-1">
                            <HiOutlineClock className="text-amber-400" /> Arrival Time
                        </span>
                        <span className="text-sm font-black text-amber-400 mt-1">{timeRemaining || '--'}</span>
                    </div>
                </div>
            </div>

            {/* Map and Details Wrapper */}
            <div className="flex-1 flex flex-col lg:flex-row gap-5 min-h-0">
                {/* Map Area */}
                <div className="flex-1 glass-card p-0 overflow-hidden relative rounded-2xl border border-cyan-500/20 shadow-[0_0_80px_rgba(6,182,212,0.06)] bg-slate-950">
                    <div ref={mapRef} className="w-full h-full z-0" style={{ backgroundColor: '#020617' }} />
                    
                    {/* Direction indicator overlay */}
                    <div className="absolute bottom-6 left-6 z-10 glass px-4 py-3 rounded-xl border border-white/10 flex items-center gap-3 backdrop-blur-md shadow-xl w-48">
                        {direction === 1 ? <HiOutlineChevronDoubleRight size={20} className="text-emerald-400" /> : <HiOutlineChevronDoubleLeft size={20} className="text-amber-400" />}
                        <div className="flex flex-col">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                Direction
                            </span>
                            <span className="text-xs font-bold text-white">
                                {direction === 1 ? 'Outbound' : 'Return Journey'}
                            </span>
                        </div>
                    </div>
                    
                    {/* Click tip overlay */}
                    {!showStopDetails && (
                        <div className="absolute top-6 right-6 z-10 bg-black/60 px-3 py-1.5 rounded text-[10px] text-cyan-300 border border-cyan-500/20 pointer-events-none">
                            💡 Click the blue route line to view stop details
                        </div>
                    )}
                </div>

                {/* Stop Details Side Panel */}
                {showStopDetails && (
                    <div className="w-full lg:w-80 glass-card p-5 rounded-2xl border border-white/10 flex flex-col h-full overflow-hidden">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-sm font-black text-slate-300 uppercase flex items-center gap-2">
                                <HiOutlineEye className="text-cyan-400" /> Route Stops
                            </h3>
                            <button 
                                onClick={() => setShowStopDetails(false)}
                                className="text-slate-500 hover:text-white transition-colors"
                            >
                                ✕
                            </button>
                        </div>
                        <p className="text-xs text-slate-400 mb-4 pb-4 border-b border-white/10">
                            {selectedRoute?.startLocation} → {selectedRoute?.destination}
                        </p>
                        
                        <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 pr-2">
                            {stops.map((s, i) => (
                                <div key={s._id} className="p-3 bg-white/5 rounded-xl border border-white/5 relative">
                                    {i < stops.length - 1 && (
                                        <div className="absolute left-[21px] top-10 bottom-[-16px] w-[2px] bg-slate-800"></div>
                                    )}
                                    <div className="flex items-center gap-3">
                                        <div className="w-6 h-6 rounded-full bg-slate-800 border border-cyan-500 flex items-center justify-center text-[10px] font-bold text-cyan-400 shrink-0 relative z-10">
                                            {i + 1}
                                        </div>
                                        <div>
                                            <p className="text-base font-bold text-cyan-400 capitalize">{s.name}</p>
                                            <p className="text-base font-medium text-cyan-400 mt-0.5">Wait time: {s.timeToNext}s</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
            
            <style>{`
                .custom-scrollbar::-webkit-scrollbar { height: 6px; width: 6px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(6,182,212,0.3); border-radius: 10px; }
                .leaflet-container { background: #020617 !important; }
            `}</style>
        </div>
    );
};

const AdminView = ({ user }) => {
    const mapRef      = useRef(null);
    const mapInst     = useRef(null);
    const routeLine   = useRef(null);
    const stopMarkers = useRef([]);

    const [routes,        setRoutes]        = useState([]);
    const [selectedRoute, setSelectedRoute] = useState(null);
    const [stops,         setStops]         = useState([]);

    const [newRoute, setNewRoute]   = useState({ startLocation: '', destination: '' });
    const [newStop,  setNewStop]    = useState({ name: '', latitude: '', longitude: '', timeToNext: 60 });
    const [loading,  setLoading]    = useState(false);

    useEffect(() => {
        if (mapInst.current || !mapRef.current) return;
        mapInst.current = L.map(mapRef.current, { zoomControl: true, attributionControl: false }).setView([12.9716, 77.5946], 13);
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png', { maxZoom: 19 }).addTo(mapInst.current);

        mapInst.current.on('click', (e) => {
            setNewStop(prev => ({ ...prev, latitude: e.latlng.lat.toFixed(6), longitude: e.latlng.lng.toFixed(6) }));
            toast('📍 Stop Coordinates marked');
        });
    }, []);

    const fetchRoutes = useCallback(async () => {
        try {
            const cfg = { headers: { Authorization: `Bearer ${user.token}` } };
            const { data } = await axios.get(`${API}/routes`, cfg);
            setRoutes(data);
        } catch { toast.error('Failed to fetch routes'); }
    }, [user.token]);

    useEffect(() => { fetchRoutes(); }, [fetchRoutes]);

    const fetchStops = useCallback(async (route) => {
        if (!route) return;
        try {
            const cfg = { headers: { Authorization: `Bearer ${user.token}` } };
            const { data } = await axios.get(`${API}/routes/${route._id}/stops`, cfg);
            setStops(data);
            drawAdminRoute(data);
        } catch { toast.error('Failed to fetch stops'); }
    }, [user.token]);

    useEffect(() => { fetchStops(selectedRoute); }, [selectedRoute, fetchStops]);

    const drawAdminRoute = (stopsData) => {
        const map = mapInst.current;
        if (!map) return;
        if (routeLine.current) map.removeLayer(routeLine.current);
        stopMarkers.current.forEach(m => map.removeLayer(m));
        stopMarkers.current = [];

        if (stopsData.length === 0) return;
        const latlngs = stopsData.map(s => [s.latitude, s.longitude]);

        if (stopsData.length >= 2) {
            routeLine.current = L.polyline(latlngs, { color: '#06b6d4', weight: 4, opacity: 0.8 }).addTo(map);
            map.fitBounds(routeLine.current.getBounds(), { padding: [60, 60] });
        } else {
            map.setView(latlngs[0], 15);
        }

        stopsData.forEach((s, i) => {
            const icon = L.divIcon({
                className: '',
                html: `<div style="
                    background:#06b6d4;color:#000;
                    width:24px;height:24px;border-radius:50%;
                    display:flex;align-items:center;justify-content:center;
                    font-size:10px;font-weight:900;
                    border:2px solid #a5f3fc;
                    box-shadow:0 0 10px rgba(6,182,212,0.8);
                ">${i + 1}</div>`,
                iconSize: [24, 24], iconAnchor: [12, 12]
            });
            stopMarkers.current.push(L.marker([s.latitude, s.longitude], { icon }).addTo(map));
        });
    };

    const handleCreateRoute = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const cfg = { headers: { Authorization: `Bearer ${user.token}` } };
            const { data } = await axios.post(`${API}/routes`, newRoute, cfg);
            toast.success('Route created!');
            setRoutes([...routes, data]);
            setSelectedRoute(data);
            setNewRoute({ startLocation: '', destination: '' });
        } catch { toast.error('Failed to create route'); }
        finally { setLoading(false); }
    };

    const handleAddStop = async (e) => {
        e.preventDefault();
        if (!selectedRoute) return toast.error('Select a route');
        setLoading(true);
        try {
            const cfg = { headers: { Authorization: `Bearer ${user.token}` } };
            const order = stops.length > 0 ? Math.max(...stops.map(s => s.stopOrder)) + 1 : 1;
            await axios.post(`${API}/stops`, {
                routeId: selectedRoute._id,
                name: newStop.name,
                latitude: parseFloat(newStop.latitude),
                longitude: parseFloat(newStop.longitude),
                stopOrder: order,
                timeToNext: parseFloat(newStop.timeToNext) || 60
            }, cfg);
            toast.success('Stop added!');
            setNewStop({ name: '', latitude: '', longitude: '', timeToNext: 60 });
            fetchStops(selectedRoute);
        } catch { toast.error('Failed to add stop'); }
        finally { setLoading(false); }
    };

    const handleDeleteStop = async (stopId) => {
        try {
            const cfg = { headers: { Authorization: `Bearer ${user.token}` } };
            await axios.delete(`${API}/stops/${stopId}`, cfg);
            fetchStops(selectedRoute);
        } catch { toast.error('Failed to delete'); }
    };

    return (
        <div className="flex flex-col xl:flex-row gap-5 h-[calc(100vh-120px)]">
            <div className="w-full xl:w-96 flex flex-col gap-4 overflow-y-auto pr-1">
                {/* Create Route */}
                <div className="glass-card rounded-2xl p-5 border border-cyan-500/20">
                    <h3 className="text-sm font-black text-cyan-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                        <HiOutlinePlus /> Create Route
                    </h3>
                    <form onSubmit={handleCreateRoute} className="space-y-3">
                        <input required placeholder="Start Location" className="w-full bg-slate-800/60 border border-slate-700/50 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:ring-2 focus:ring-cyan-500" value={newRoute.startLocation} onChange={e => setNewRoute({...newRoute, startLocation: e.target.value})} />
                        <input required placeholder="Destination" className="w-full bg-slate-800/60 border border-slate-700/50 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:ring-2 focus:ring-cyan-500" value={newRoute.destination} onChange={e => setNewRoute({...newRoute, destination: e.target.value})} />
                        <button type="submit" disabled={loading} className="w-full py-2.5 bg-cyan-600 font-bold rounded-xl text-white">Create</button>
                    </form>
                </div>

                {/* Select Route */}
                <div className="glass-card rounded-2xl p-5 border border-white/10">
                    <h3 className="text-sm font-black text-slate-300 uppercase mb-4 flex items-center gap-2"><HiOutlineMap /> Routes</h3>
                    <div className="space-y-2">
                        {routes.map(r => (
                            <div key={r._id} onClick={() => setSelectedRoute(r)} className={`p-3 rounded-xl border cursor-pointer ${selectedRoute?._id === r._id ? 'bg-cyan-600/20 border-cyan-500 text-white' : 'bg-white/5 border-white/5 text-slate-400'}`}>
                                <p className="text-xs font-bold">{r.startLocation} → {r.destination}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Add Stop */}
                {selectedRoute && (
                    <div className="glass-card rounded-2xl p-5 border border-amber-500/20 bg-amber-500/5">
                        <h3 className="text-sm font-black text-amber-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                            <HiOutlineLocationMarker /> Add Stop
                        </h3>
                        <form onSubmit={handleAddStop} className="space-y-3">
                            <input required placeholder="Stop Name" className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white outline-none" value={newStop.name} onChange={e => setNewStop({...newStop, name: e.target.value})} />
                            <div className="flex gap-2">
                                <input required placeholder="Lat" type="number" step="any" className="w-1/2 bg-slate-800/60 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" value={newStop.latitude} onChange={e => setNewStop({...newStop, latitude: e.target.value})} />
                                <input required placeholder="Lng" type="number" step="any" className="w-1/2 bg-slate-800/60 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" value={newStop.longitude} onChange={e => setNewStop({...newStop, longitude: e.target.value})} />
                            </div>
                            <div>
                                <label className="text-[10px] text-amber-400 mb-1 block uppercase">Time to Next Stop (Secs)</label>
                                <input required type="number" min="1" className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white outline-none" value={newStop.timeToNext} onChange={e => setNewStop({...newStop, timeToNext: e.target.value})} />
                            </div>
                            <button type="submit" disabled={loading} className="w-full py-2.5 bg-amber-600 text-white font-bold rounded-xl mt-2">Add Stop</button>
                        </form>
                    </div>
                )}
                
                {/* List Stops */}
                {selectedRoute && stops.length > 0 && (
                    <div className="glass-card rounded-2xl p-5 border border-white/10 space-y-2">
                        <h3 className="text-sm font-black text-slate-300 uppercase flex gap-2"><HiOutlineEye /> Stop Sequence</h3>
                        {stops.map((s, i) => (
                            <div key={s._id} className="p-3 bg-white/5 rounded-xl flex justify-between items-center">
                                <div>
                                    <span className="text-cyan-400 font-black text-base mr-2">{i + 1}.</span>
                                    <span className="text-cyan-400 font-bold text-base capitalize">{s.name}</span>
                                    <p className="text-base font-medium text-cyan-400 mt-1">To next: {s.timeToNext}s</p>
                                </div>
                                <button onClick={() => handleDeleteStop(s._id)} className="text-red-400 p-1.5 hover:bg-white/5 rounded-lg"><HiOutlineTrash /></button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
            
            {/* Admin Map */}
            <div className="flex-1 glass-card p-0 overflow-hidden relative rounded-2xl border border-cyan-500/20 bg-slate-950">
                <div ref={mapRef} className="w-full h-full z-0" style={{ backgroundColor: '#020617' }} />
            </div>
        </div>
    );
};

export default function SmartTransport() {
    const { user } = useAuth();
    if (!user) return null;
    return user.role === 'Admin' ? <AdminView user={user} /> : <CitizenView user={user} />;
}
