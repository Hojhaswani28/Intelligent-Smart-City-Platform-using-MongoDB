import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import toast from 'react-hot-toast';
import {
    HiOutlineMap,
    HiOutlineChatAlt2,
    HiOutlineLocationMarker,
    HiOutlineChevronDoubleRight,
    HiOutlineChevronDoubleLeft,
    HiOutlinePaperAirplane,
    HiOutlinePlus,
    HiOutlineTrash,
    HiOutlinePencil,
    HiOutlineCheck,
    HiOutlineX,
    HiOutlineChevronUp,
    HiOutlineChevronDown,
    HiOutlineRefresh,
    HiOutlineEye
} from 'react-icons/hi';

/* ─────────────────────────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────────────────────────── */
const API = 'http://localhost:5000/api/transport';

/* ─────────────────────────────────────────────────────────────
   3-D BUS SVG — drawn inline so no external file needed
   The container is rotated in the DOM to face the direction
   of travel.
───────────────────────────────────────────────────────────── */
function buildBusSVG(angleDeg) {
    return `
    <div style="
        width:52px;height:52px;
        transform:rotate(${angleDeg}deg);
        filter:drop-shadow(0 4px 8px rgba(59,130,246,0.6));
        transition:transform 0.2s linear;
    ">
        <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
            <!-- Shadow layer -->
            <ellipse cx="52" cy="78" rx="22" ry="6" fill="#000" fill-opacity="0.25"/>
            <!-- Main body -->
            <rect x="22" y="28" width="56" height="42" rx="9" fill="#1d4ed8"/>
            <!-- Top panel (lighter) -->
            <rect x="22" y="28" width="56" height="16" rx="9" fill="#3b82f6"/>
            <!-- Front grille strip -->
            <rect x="74" y="38" width="4" height="22" rx="2" fill="#60a5fa" fill-opacity="0.7"/>
            <!-- Windows row -->
            <rect x="28" y="33" width="11" height="9"  rx="2" fill="#bfdbfe" fill-opacity="0.75"/>
            <rect x="43" y="33" width="11" height="9"  rx="2" fill="#bfdbfe" fill-opacity="0.75"/>
            <rect x="58" y="33" width="11" height="9"  rx="2" fill="#bfdbfe" fill-opacity="0.75"/>
            <!-- Body highlight stripe -->
            <rect x="22" y="46" width="56" height="3"  rx="1" fill="#93c5fd" fill-opacity="0.25"/>
            <!-- Wheels -->
            <circle cx="35" cy="72" r="7" fill="#1e293b"/>
            <circle cx="35" cy="72" r="3" fill="#475569"/>
            <circle cx="65" cy="72" r="7" fill="#1e293b"/>
            <circle cx="65" cy="72" r="3" fill="#475569"/>
            <!-- Headlight -->
            <circle cx="78" cy="50" r="3" fill="#fde68a" fill-opacity="0.9"/>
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
   STOP MARKER icons
───────────────────────────────────────────────────────────── */
function makeStopIcon(label, isActive = false) {
    return L.divIcon({
        className: '',
        html: `
        <div style="
            display:flex;flex-direction:column;align-items:center;
            pointer-events:none;
        ">
            <div style="
                width:14px;height:14px;border-radius:50%;
                background:${isActive ? '#f59e0b' : '#3b82f6'};
                border:2px solid ${isActive ? '#fde68a' : '#93c5fd'};
                box-shadow:0 0 ${isActive ? '10px #f59e0b' : '6px rgba(59,130,246,0.5)'};
                transition:all 0.3s;
            "></div>
        </div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7]
    });
}

/* ─────────────────────────────────────────────────────────────
   CITIZEN MAP VIEW (read-only — bus simulation + comments)
───────────────────────────────────────────────────────────── */
const CitizenView = ({ user, socket }) => {
    /* State */
    const mapRef        = useRef(null);
    const mapInst       = useRef(null);
    const busMarker     = useRef(null);
    const routeLine     = useRef(null);
    const stopMarkers   = useRef([]);
    const animFrame     = useRef(null);
    const simState      = useRef({ idx: 0, dir: 1, t: 0, paused: false });

    const [routes,        setRoutes]        = useState([]);
    const [selectedRoute, setSelectedRoute] = useState(null);
    const [stops,         setStops]         = useState([]);
    const [comments,      setComments]      = useState([]);
    const [newComment,    setNewComment]    = useState('');
    const [selectedStopId, setSelectedStopId] = useState('');
    const [currentStop,   setCurrentStop]   = useState(null);
    const [direction,     setDirection]      = useState(1);
    const [busStatus,     setBusStatus]      = useState('');

    /* Init map */
    useEffect(() => {
        if (mapInst.current || !mapRef.current) return;
        mapInst.current = L.map(mapRef.current, {
            zoomControl: false,
            attributionControl: false,
        }).setView([12.9716, 77.5946], 13);
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            maxZoom: 19
        }).addTo(mapInst.current);

        // Re-add zoom in a corner
        L.control.zoom({ position: 'bottomright' }).addTo(mapInst.current);
    }, []);

    /* Fetch routes on mount */
    useEffect(() => {
        const cfg = { headers: { Authorization: `Bearer ${user.token}` } };
        axios.get(`${API}/routes`, cfg)
            .then(r => {
                setRoutes(r.data);
                if (r.data.length > 0) selectRoute(r.data[0], cfg);
            })
            .catch(() => toast.error('Failed to load routes'));
    }, []);

    /* Socket – live comments */
    useEffect(() => {
        if (!socket) return;
        const handler = (c) => {
            if (selectedRoute && c.routeId === selectedRoute._id) {
                setComments(prev => [c, ...prev]);
            }
        };
        socket.on('newTransportComment', handler);
        return () => socket.off('newTransportComment', handler);
    }, [socket, selectedRoute]);

    /* Select a route and load stops + comments */
    const selectRoute = async (route, cfgOverride) => {
        const cfg = cfgOverride || { headers: { Authorization: `Bearer ${user.token}` } };
        setSelectedRoute(route);
        cancelAnimation();

        try {
            const [stopsRes, cmtsRes] = await Promise.all([
                axios.get(`${API}/routes/${route._id}/stops`, cfg),
                axios.get(`${API}/routes/${route._id}/comments`, cfg),
            ]);
            setStops(stopsRes.data);
            setComments(cmtsRes.data);
            drawRoute(stopsRes.data);
            startSimulation(stopsRes.data);
        } catch {
            toast.error('Failed to load route details');
        }
    };

    /* Draw polyline + stop markers */
    const drawRoute = (stopsData) => {
        const map = mapInst.current;
        if (!map) return;

        // Clear old layers
        if (routeLine.current) map.removeLayer(routeLine.current);
        stopMarkers.current.forEach(m => map.removeLayer(m));
        stopMarkers.current = [];
        if (busMarker.current) { map.removeLayer(busMarker.current); busMarker.current = null; }

        if (stopsData.length < 2) return;

        const latlngs = stopsData.map(s => [s.latitude, s.longitude]);

        // Animated dashed route line
        routeLine.current = L.polyline(latlngs, {
            color: '#3b82f6',
            weight: 4,
            opacity: 0.7,
            dashArray: '12, 8',
            lineJoin: 'round',
        }).addTo(map);

        // Stop markers (clean dots only)
        stopsData.forEach((s) => {
            const m = L.marker([s.latitude, s.longitude], { icon: makeStopIcon('', false) }).addTo(map);
            stopMarkers.current.push(m);
        });

        map.fitBounds(routeLine.current.getBounds(), { padding: [60, 60] });
    };

    /* Animation loop using requestAnimationFrame */
    const STEPS    = 80;   // frames between stops
    const PAUSE_MS = 2200; // pause at each stop

    const cancelAnimation = () => {
        if (animFrame.current) cancelAnimationFrame(animFrame.current);
        animFrame.current = null;
    };

    const startSimulation = (stopsData) => {
        cancelAnimation();
        if (stopsData.length < 2) return;

        simState.current = { idx: 0, dir: 1, t: 0, paused: false };
        setDirection(1);

        const tick = () => {
            const st = simState.current;
            if (st.paused) { animFrame.current = requestAnimationFrame(tick); return; }

            const from = stopsData[st.idx];
            const to   = stopsData[st.idx + st.dir];

            if (!to) {
                // Flip direction
                st.dir *= -1;
                setDirection(d => d * -1);
                st.t = 0;
                animFrame.current = requestAnimationFrame(tick);
                return;
            }

            const pos    = lerp([from.latitude, from.longitude], [to.latitude, to.longitude], st.t / STEPS);
            const angle  = Math.atan2(to.latitude - from.latitude, to.longitude - from.longitude) * (180 / Math.PI);
            const svgAngle = 90 - angle;

            /* Update bus marker */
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

            st.t++;
            if (st.t > STEPS) {
                // Arrived at next stop
                st.t = 0;
                st.idx += st.dir;

                /* Highlight arrived stop */
                const arrivedIdx = st.idx;
                setCurrentStop(stopsData[arrivedIdx]);
                setBusStatus(`Arrived at ${stopsData[arrivedIdx]?.name}`);

                // Light up the marker
                stopMarkers.current.forEach((m, i) => {
                    m.setIcon(makeStopIcon('', i === arrivedIdx));
                });

                /* Pause at stop */
                st.paused = true;
                setTimeout(() => {
                    st.paused = false;
                    // Reset marker color
                    stopMarkers.current.forEach((m, i) => {
                        m.setIcon(makeStopIcon('', false));
                    });
                    const nextStop = stopsData[arrivedIdx + st.dir];
                    setBusStatus(nextStop ? `On the way to ${nextStop.name}` : 'Reversing…');
                }, PAUSE_MS);
            }

            animFrame.current = requestAnimationFrame(tick);
        };

        animFrame.current = requestAnimationFrame(tick);
    };

    /* Cleanup on unmount */
    useEffect(() => () => cancelAnimation(), []);

    /* Post comment */
    const postComment = async (e) => {
        e.preventDefault();
        if (!newComment.trim() || !selectedRoute) return;
        try {
            const cfg = { headers: { Authorization: `Bearer ${user.token}` } };
            await axios.post(`${API}/comments`, {
                routeId: selectedRoute._id,
                stopId: selectedStopId || undefined,
                message: newComment
            }, cfg);
            setNewComment('');
            setSelectedStopId('');
        } catch {
            toast.error('Failed to post comment');
        }
    };

    return (
        <div className="h-[calc(100vh-120px)] flex flex-col lg:flex-row gap-5">
            {/* ── MAP PANEL ─────────────────────────────── */}
            <div className="flex-1 glass-card p-0 overflow-hidden relative rounded-2xl border border-blue-500/20 shadow-[0_0_60px_rgba(59,130,246,0.08)]">
                <div ref={mapRef} className="w-full h-full z-0" />

                {/* Route selector chips – top-left */}
                <div className="absolute top-5 left-5 z-10 flex flex-col gap-2">
                    {routes.map(r => (
                        <button
                            key={r._id}
                            onClick={() => selectRoute(r)}
                            className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider border transition-all shadow-lg ${
                                selectedRoute?._id === r._id
                                    ? 'bg-blue-600 text-white border-blue-400 shadow-blue-500/40'
                                    : 'bg-slate-900/80 text-slate-400 border-white/10 hover:bg-slate-800 hover:text-white'
                            }`}
                        >
                            <HiOutlineMap size={14} />
                            {r.startLocation} → {r.destination}
                        </button>
                    ))}
                    {routes.length === 0 && (
                        <div className="px-4 py-2 rounded-full bg-slate-900/80 text-slate-500 text-xs border border-white/10">
                            No routes configured yet
                        </div>
                    )}
                </div>

                {/* Status badge – bottom-left */}
                {busStatus && (
                    <div className="absolute bottom-5 left-5 z-10 glass px-4 py-2.5 rounded-2xl border border-white/10 flex items-center gap-3">
                        <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
                        <span className="text-xs font-bold text-blue-300 tracking-wide">{busStatus}</span>
                    </div>
                )}

                {/* Direction indicator – bottom-right */}
                <div className="absolute bottom-5 right-14 z-10 glass px-3 py-2 rounded-xl border border-white/10 flex items-center gap-2">
                    {direction === 1 ? <HiOutlineChevronDoubleRight className="text-emerald-400" /> : <HiOutlineChevronDoubleLeft className="text-amber-400" />}
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        {direction === 1 ? 'Outbound' : 'Return'}
                    </span>
                </div>
            </div>

            {/* ── SIDEBAR: Comments + Next Stop ─────────── */}
            <div className="w-full lg:w-80 flex flex-col gap-4">
                {/* Next stop card */}
                <div className="glass-card p-5 border border-amber-500/20 bg-amber-500/5 rounded-2xl">
                    <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                        <HiOutlineLocationMarker /> Next Stop
                    </p>
                    <p className="text-base font-bold text-white">
                        {currentStop ? currentStop.name : (stops[0]?.name || '—')}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-1">Simulation checkpoint</p>
                </div>

                {/* Comments panel */}
                <div className="flex-1 glass-card flex flex-col p-5 rounded-2xl border border-white/10 min-h-0">
                    <h3 className="text-sm font-bold mb-4 flex items-center gap-2 text-white">
                        <HiOutlineChatAlt2 className="text-blue-400" /> Route Timeline
                    </h3>

                    {/* Comment list */}
                    <div className="flex-1 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
                        <AnimatePresence initial={false}>
                            {comments.map(c => (
                                <motion.div
                                    key={c._id}
                                    initial={{ opacity: 0, x: 16 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    className="p-3 rounded-xl bg-white/5 border border-white/5"
                                >
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-[10px] font-black text-blue-400">{c.userId?.name}</span>
                                        <span className="text-[9px] text-slate-600">{new Date(c.createdAt).toLocaleTimeString()}</span>
                                    </div>
                                    {c.stopId?.name && (
                                        <div className="flex items-center gap-1 mb-1">
                                            <HiOutlineLocationMarker size={10} className="text-amber-400" />
                                            <span className="text-[9px] text-amber-400 font-bold">{c.stopId.name}</span>
                                        </div>
                                    )}
                                    <p className="text-xs text-slate-300 leading-relaxed">{c.message}</p>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                        {comments.length === 0 && (
                            <div className="h-full flex flex-col items-center justify-center text-slate-600 text-center py-8">
                                <HiOutlineChatAlt2 size={36} className="mb-2 opacity-20" />
                                <p className="text-xs italic">No updates yet. Be the first!</p>
                            </div>
                        )}
                    </div>

                    {/* Comment input */}
                    <form onSubmit={postComment} className="mt-4 space-y-2">
                        {/* Stop tag selector */}
                        <select
                            value={selectedStopId}
                            onChange={e => setSelectedStopId(e.target.value)}
                            className="w-full bg-slate-900/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-400 outline-none focus:ring-1 focus:ring-blue-500"
                        >
                            <option value="">— Tag a Stop (optional) —</option>
                            {stops.map(s => (
                                <option key={s._id} value={s._id}>{s.name}</option>
                            ))}
                        </select>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                placeholder='e.g. "Bus near Stop 2"'
                                className="flex-1 bg-slate-900/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:ring-1 focus:ring-blue-500"
                                value={newComment}
                                onChange={e => setNewComment(e.target.value)}
                            />
                            <button type="submit" className="p-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20">
                                <HiOutlinePaperAirplane size={16} className="rotate-90" />
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            <style>{`
                .custom-scrollbar::-webkit-scrollbar { width: 3px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(59,130,246,0.25); border-radius: 10px; }
                .leaflet-container { background: #0f172a !important; }
            `}</style>
        </div>
    );
};

/* ─────────────────────────────────────────────────────────────
   ADMIN ROUTE BUILDER VIEW
───────────────────────────────────────────────────────────── */
const AdminView = ({ user }) => {
    /* State */
    const mapRef      = useRef(null);
    const mapInst     = useRef(null);
    const routeLine   = useRef(null);
    const stopMarkers = useRef([]);

    const [routes,        setRoutes]        = useState([]);
    const [selectedRoute, setSelectedRoute] = useState(null);
    const [stops,         setStops]         = useState([]);

    const [newRoute, setNewRoute]   = useState({ startLocation: '', destination: '' });
    const [newStop,  setNewStop]    = useState({ name: '', latitude: '', longitude: '' });
    const [editStop, setEditStop]   = useState(null); // { _id, name, lat, lng }
    const [loading,  setLoading]    = useState(false);

    /* Init map */
    useEffect(() => {
        if (mapInst.current || !mapRef.current) return;
        mapInst.current = L.map(mapRef.current, { zoomControl: true, attributionControl: false })
            .setView([12.9716, 77.5946], 13);
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            maxZoom: 19
        }).addTo(mapInst.current);

        // Click on map → auto-fill lat/lng for new stop
        mapInst.current.on('click', (e) => {
            setNewStop(prev => ({
                ...prev,
                latitude: e.latlng.lat.toFixed(6),
                longitude: e.latlng.lng.toFixed(6),
            }));
            toast('📍 Coordinates filled from map click!', { icon: null, duration: 2000 });
        });
    }, []);

    const cfg = { headers: { Authorization: `Bearer ${user.token}` } };

    /* Fetch routes */
    const fetchRoutes = useCallback(async () => {
        try {
            const { data } = await axios.get(`${API}/routes`, cfg);
            setRoutes(data);
        } catch { toast.error('Failed to fetch routes'); }
    }, []);

    useEffect(() => { fetchRoutes(); }, []);

    /* Fetch stops for selected route */
    const fetchStops = useCallback(async (route) => {
        if (!route) return;
        try {
            const { data } = await axios.get(`${API}/routes/${route._id}/stops`, cfg);
            setStops(data);
            drawAdminRoute(data);
        } catch { toast.error('Failed to fetch stops'); }
    }, []);

    useEffect(() => { fetchStops(selectedRoute); }, [selectedRoute]);

    /* Draw route on admin map */
    const drawAdminRoute = (stopsData) => {
        const map = mapInst.current;
        if (!map) return;

        // Clear
        if (routeLine.current) map.removeLayer(routeLine.current);
        stopMarkers.current.forEach(m => map.removeLayer(m));
        stopMarkers.current = [];

        if (stopsData.length === 0) return;

        const latlngs = stopsData.map(s => [s.latitude, s.longitude]);

        if (stopsData.length >= 2) {
            routeLine.current = L.polyline(latlngs, {
                color: '#3b82f6',
                weight: 4,
                opacity: 0.8,
                dashArray: '10, 6',
            }).addTo(map);
            map.fitBounds(routeLine.current.getBounds(), { padding: [60, 60] });
        } else {
            map.setView(latlngs[0], 15);
        }

        stopsData.forEach((s, i) => {
            const icon = L.divIcon({
                className: '',
                html: `<div style="
                    background:#3b82f6;color:white;
                    width:24px;height:24px;border-radius:50%;
                    display:flex;align-items:center;justify-content:center;
                    font-size:10px;font-weight:900;
                    border:2px solid #93c5fd;
                    box-shadow:0 0 10px rgba(59,130,246,0.5);
                ">${i + 1}</div>`,
                iconSize: [24, 24],
                iconAnchor: [12, 12]
            });
            L.marker([s.latitude, s.longitude], { icon }).addTo(map);
            stopMarkers.current.push({ marker: L.marker([s.latitude, s.longitude], { icon }).addTo(map) });
        });
    };

    /* Create route */
    const handleCreateRoute = async (e) => {
        e.preventDefault();
        if (!newRoute.startLocation.trim() || !newRoute.destination.trim()) return;
        setLoading(true);
        try {
            const { data } = await axios.post(`${API}/routes`, newRoute, cfg);
            toast.success('Route created!');
            setRoutes(prev => [...prev, data]);
            setSelectedRoute(data);
            setNewRoute({ startLocation: '', destination: '' });
        } catch { toast.error('Failed to create route'); }
        finally { setLoading(false); }
    };

    /* Delete route */
    const handleDeleteRoute = async (routeId) => {
        if (!window.confirm('Delete this route and all its stops?')) return;
        try {
            await axios.delete(`${API}/routes/${routeId}`, cfg);
            toast.success('Route deleted');
            setRoutes(prev => prev.filter(r => r._id !== routeId));
            if (selectedRoute?._id === routeId) {
                setSelectedRoute(null);
                setStops([]);
            }
        } catch { toast.error('Failed to delete route'); }
    };

    /* Add stop */
    const handleAddStop = async (e) => {
        e.preventDefault();
        if (!selectedRoute) return toast.error('Select a route first');
        if (!newStop.name || !newStop.latitude || !newStop.longitude) return toast.error('Fill all stop fields');
        setLoading(true);
        try {
            const order = stops.length > 0 ? Math.max(...stops.map(s => s.stopOrder)) + 1 : 1;
            await axios.post(`${API}/stops`, {
                routeId: selectedRoute._id,
                name: newStop.name,
                latitude: parseFloat(newStop.latitude),
                longitude: parseFloat(newStop.longitude),
                stopOrder: order
            }, cfg);
            toast.success('Stop added!');
            setNewStop({ name: '', latitude: '', longitude: '' });
            fetchStops(selectedRoute);
        } catch { toast.error('Failed to add stop'); }
        finally { setLoading(false); }
    };

    /* Delete stop */
    const handleDeleteStop = async (stopId) => {
        try {
            await axios.delete(`${API}/stops/${stopId}`, cfg);
            toast.success('Stop deleted');
            fetchStops(selectedRoute);
        } catch { toast.error('Failed to delete stop'); }
    };

    /* Save edited stop */
    const handleSaveEditStop = async () => {
        if (!editStop) return;
        try {
            await axios.put(`${API}/stops/${editStop._id}`, {
                name: editStop.name,
                latitude: parseFloat(editStop.latitude),
                longitude: parseFloat(editStop.longitude),
            }, cfg);
            toast.success('Stop updated');
            setEditStop(null);
            fetchStops(selectedRoute);
        } catch { toast.error('Failed to update stop'); }
    };

    /* Move stop order */
    const moveStop = async (stop, delta) => {
        const sorted = [...stops].sort((a, b) => a.stopOrder - b.stopOrder);
        const idx = sorted.findIndex(s => s._id === stop._id);
        const swapWith = sorted[idx + delta];
        if (!swapWith) return;

        try {
            await axios.put(`${API}/stops/reorder`, {
                stops: [
                    { _id: stop._id,    stopOrder: swapWith.stopOrder },
                    { _id: swapWith._id, stopOrder: stop.stopOrder },
                ]
            }, cfg);
            fetchStops(selectedRoute);
        } catch { toast.error('Failed to reorder'); }
    };

    return (
        <div className="flex flex-col xl:flex-row gap-5 h-[calc(100vh-120px)]">
            {/* ── LEFT PANEL: Route + Stop management ─── */}
            <div className="w-full xl:w-96 flex flex-col gap-4 overflow-y-auto custom-scrollbar pr-1">
                {/* Create Route card */}
                <div className="glass-card rounded-2xl p-5 border border-blue-500/20">
                    <h3 className="text-sm font-black text-blue-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                        <HiOutlinePlus /> Create New Route
                    </h3>
                    <form onSubmit={handleCreateRoute} className="space-y-3">
                        <input
                            required
                            placeholder="Start Location (e.g. City Centre)"
                            className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:ring-2 focus:ring-blue-500 transition"
                            value={newRoute.startLocation}
                            onChange={e => setNewRoute({ ...newRoute, startLocation: e.target.value })}
                        />
                        <input
                            required
                            placeholder="Destination (e.g. Airport)"
                            className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:ring-2 focus:ring-blue-500 transition"
                            value={newRoute.destination}
                            onChange={e => setNewRoute({ ...newRoute, destination: e.target.value })}
                        />
                        <button
                            type="submit" disabled={loading}
                            className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold rounded-xl transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50"
                        >
                            {loading ? 'Creating…' : 'Create Route'}
                        </button>
                    </form>
                </div>

                {/* Routes list */}
                <div className="glass-card rounded-2xl p-5 border border-white/10">
                    <h3 className="text-sm font-black text-slate-300 uppercase tracking-widest mb-4 flex items-center gap-2">
                        <HiOutlineMap /> All Routes
                    </h3>
                    <div className="space-y-2">
                        {routes.map(r => (
                            <div
                                key={r._id}
                                className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                                    selectedRoute?._id === r._id
                                        ? 'bg-blue-600/20 border-blue-500/50 text-white'
                                        : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
                                }`}
                                onClick={() => setSelectedRoute(r)}
                            >
                                <div>
                                    <p className="text-xs font-bold">{r.startLocation} → {r.destination}</p>
                                    <p className="text-[10px] text-slate-500 mt-0.5">
                                        {selectedRoute?._id === r._id ? `${stops.length} stops configured` : 'Click to manage'}
                                    </p>
                                </div>
                                <button
                                    onClick={e => { e.stopPropagation(); handleDeleteRoute(r._id); }}
                                    className="p-1.5 text-red-400 hover:bg-red-500/20 rounded-lg transition-all"
                                    title="Delete route"
                                >
                                    <HiOutlineTrash size={14} />
                                </button>
                            </div>
                        ))}
                        {routes.length === 0 && (
                            <p className="text-center text-slate-600 text-xs py-4 italic">No routes yet. Create one above.</p>
                        )}
                    </div>
                </div>

                {/* Add stop form (only if route selected) */}
                {selectedRoute && (
                    <div className="glass-card rounded-2xl p-5 border border-emerald-500/20 bg-emerald-500/5">
                        <h3 className="text-sm font-black text-emerald-400 uppercase tracking-widest mb-1 flex items-center gap-2">
                            <HiOutlineLocationMarker /> Add Stop
                        </h3>
                        <p className="text-[10px] text-slate-500 mb-4">
                            Route: <span className="text-white font-bold">{selectedRoute.startLocation} → {selectedRoute.destination}</span>
                            <br/>💡 Click on map to auto-fill coordinates
                        </p>
                        <form onSubmit={handleAddStop} className="space-y-3">
                            <input
                                required
                                placeholder="Stop Name"
                                className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:ring-2 focus:ring-emerald-500 transition"
                                value={newStop.name}
                                onChange={e => setNewStop({ ...newStop, name: e.target.value })}
                            />
                            <div className="grid grid-cols-2 gap-2">
                                <input
                                    required
                                    placeholder="Latitude"
                                    type="number"
                                    step="any"
                                    className="bg-slate-800/60 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white outline-none focus:ring-2 focus:ring-emerald-500 transition"
                                    value={newStop.latitude}
                                    onChange={e => setNewStop({ ...newStop, latitude: e.target.value })}
                                />
                                <input
                                    required
                                    placeholder="Longitude"
                                    type="number"
                                    step="any"
                                    className="bg-slate-800/60 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white outline-none focus:ring-2 focus:ring-emerald-500 transition"
                                    value={newStop.longitude}
                                    onChange={e => setNewStop({ ...newStop, longitude: e.target.value })}
                                />
                            </div>
                            <button
                                type="submit" disabled={loading}
                                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold rounded-xl transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50"
                            >
                                {loading ? 'Adding…' : 'Add Stop to Route'}
                            </button>
                        </form>
                    </div>
                )}

                {/* Stops list */}
                {selectedRoute && (
                    <div className="glass-card rounded-2xl p-5 border border-white/10">
                        <h3 className="text-sm font-black text-slate-300 uppercase tracking-widest mb-4 flex items-center justify-between">
                            <span className="flex items-center gap-2"><HiOutlineEye /> Stop Sequence</span>
                            <span className="text-xs font-normal text-slate-500">{stops.length} stops</span>
                        </h3>
                        <div className="space-y-2">
                            {[...stops].sort((a, b) => a.stopOrder - b.stopOrder).map((s, i, arr) => (
                                <div key={s._id} className="rounded-xl border border-white/5 bg-white/5 overflow-hidden">
                                    {editStop?._id === s._id ? (
                                        /* Edit mode */
                                        <div className="p-3 space-y-2">
                                            <input
                                                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white outline-none focus:ring-1 focus:ring-blue-500"
                                                value={editStop.name}
                                                onChange={e => setEditStop({ ...editStop, name: e.target.value })}
                                                placeholder="Stop Name"
                                            />
                                            <div className="grid grid-cols-2 gap-2">
                                                <input
                                                    className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-[10px] text-white outline-none focus:ring-1 focus:ring-blue-500"
                                                    type="number" step="any"
                                                    value={editStop.latitude}
                                                    onChange={e => setEditStop({ ...editStop, latitude: e.target.value })}
                                                    placeholder="Lat"
                                                />
                                                <input
                                                    className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-[10px] text-white outline-none focus:ring-1 focus:ring-blue-500"
                                                    type="number" step="any"
                                                    value={editStop.longitude}
                                                    onChange={e => setEditStop({ ...editStop, longitude: e.target.value })}
                                                    placeholder="Lng"
                                                />
                                            </div>
                                            <div className="flex gap-2">
                                                <button onClick={handleSaveEditStop} className="flex-1 py-1.5 bg-blue-600 text-white text-xs rounded-lg hover:bg-blue-500 transition font-bold flex items-center justify-center gap-1">
                                                    <HiOutlineCheck /> Save
                                                </button>
                                                <button onClick={() => setEditStop(null)} className="flex-1 py-1.5 bg-slate-700 text-slate-300 text-xs rounded-lg hover:bg-slate-600 transition font-bold flex items-center justify-center gap-1">
                                                    <HiOutlineX /> Cancel
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        /* View mode */
                                        <div className="flex items-center gap-3 p-3">
                                            {/* Order number */}
                                            <div className="w-6 h-6 rounded-full bg-blue-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                                                {i + 1}
                                            </div>
                                            {/* Info */}
                                            <div className="flex-1 min-w-0">
                                                <p className="text-xs font-bold text-white truncate">{s.name}</p>
                                                <p className="text-[9px] text-slate-500 font-mono">{s.latitude.toFixed(4)}, {s.longitude.toFixed(4)}</p>
                                            </div>
                                            {/* Actions */}
                                            <div className="flex items-center gap-1 shrink-0">
                                                <button onClick={() => moveStop(s, -1)} disabled={i === 0} className="p-1 text-slate-500 hover:text-blue-400 disabled:opacity-20 transition">
                                                    <HiOutlineChevronUp size={14} />
                                                </button>
                                                <button onClick={() => moveStop(s, 1)} disabled={i === arr.length - 1} className="p-1 text-slate-500 hover:text-blue-400 disabled:opacity-20 transition">
                                                    <HiOutlineChevronDown size={14} />
                                                </button>
                                                <button
                                                    onClick={() => setEditStop({ _id: s._id, name: s.name, latitude: s.latitude, longitude: s.longitude })}
                                                    className="p-1.5 text-blue-400 hover:bg-blue-500/20 rounded-lg transition"
                                                >
                                                    <HiOutlinePencil size={13} />
                                                </button>
                                                <button onClick={() => handleDeleteStop(s._id)} className="p-1.5 text-red-400 hover:bg-red-500/20 rounded-lg transition">
                                                    <HiOutlineTrash size={13} />
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                            {stops.length === 0 && (
                                <p className="text-center text-slate-600 text-xs py-6 italic">No stops yet. Add stops using the form above.</p>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* ── RIGHT PANEL: Map preview ────────────── */}
            <div className="flex-1 glass-card p-0 overflow-hidden rounded-2xl border border-blue-500/20 shadow-[0_0_60px_rgba(59,130,246,0.08)] min-h-[400px]">
                <div ref={mapRef} className="w-full h-full z-0" />
                {/* Hint overlay */}
                {!selectedRoute && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="glass px-6 py-4 rounded-2xl border border-white/10 text-center">
                            <HiOutlineMap size={32} className="text-blue-400 mx-auto mb-2 opacity-60" />
                            <p className="text-slate-400 text-sm">Select or create a route to see the map preview</p>
                            <p className="text-slate-600 text-xs mt-1">Click on the map to auto-fill stop coordinates</p>
                        </div>
                    </div>
                )}
            </div>

            <style>{`
                .custom-scrollbar::-webkit-scrollbar { width: 3px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(59,130,246,0.25); border-radius: 10px; }
                .leaflet-container { background: #0f172a !important; }
            `}</style>
        </div>
    );
};

/* ─────────────────────────────────────────────────────────────
   ROOT COMPONENT — switches between Admin & Citizen views
───────────────────────────────────────────────────────────── */
const PublicTransport = () => {
    const { user } = useAuth();
    const socket   = useSocket();
    const isAdmin  = user?.role === 'Admin';

    return (
        <div className="space-y-6">
            {/* Page header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-black text-white flex items-center gap-3">
                        <span className="text-2xl">🚌</span>
                        <span className="bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
                            Public Transport
                        </span>
                    </h1>
                    <p className="text-slate-500 text-sm mt-1">
                        {isAdmin
                            ? 'Build & manage bus routes — add stops and preview on map'
                            : 'Track the live bus simulation and share route updates'}
                    </p>
                </div>

                {/* Mode badge */}
                <div className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border ${
                    isAdmin
                        ? 'bg-violet-600/20 text-violet-400 border-violet-500/30'
                        : 'bg-blue-600/20 text-blue-400 border-blue-500/30'
                }`}>
                    {isAdmin ? '⚙️  Admin Builder' : '👁 Citizen View'}
                </div>
            </div>

            {/* Render correct view */}
            {isAdmin
                ? <AdminView user={user} />
                : <CitizenView user={user} socket={socket} />
            }
        </div>
    );
};

export default PublicTransport;
