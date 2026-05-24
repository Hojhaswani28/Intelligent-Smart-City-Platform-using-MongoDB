import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    HiOutlineMicrophone, 
    HiOutlineStop, 
    HiOutlinePaperAirplane, 
    HiOutlineTruck, 
    HiOutlineShieldCheck, 
    HiOutlineFire, 
    HiOutlineExclamationCircle 
} from 'react-icons/hi';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import toast from 'react-hot-toast';

const EmergencyServices = () => {
    const { user } = useAuth();
    const [selectedService, setSelectedService] = useState(null);
    const [isRecording, setIsRecording] = useState(false);
    const [audioBlob, setAudioBlob] = useState(null);
    const [recordingTime, setRecordingTime] = useState(0);
    const [isSending, setIsSending] = useState(false);
    const [emergencies, setEmergencies] = useState([]);
    const mediaRecorderRef = useRef(null);
    const timerRef = useRef(null);
    const socket = useSocket();

    const services = [
        { name: 'Ambulance', icon: HiOutlineTruck, color: 'text-blue-400', bg: 'bg-blue-500/10' },
        { name: 'Police', icon: HiOutlineShieldCheck, color: 'text-blue-400', bg: 'bg-blue-500/10' },
        { name: 'Fire Service', icon: HiOutlineFire, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    ];

    const fetchMyEmergencies = async () => {
        try {
            const { data } = await axios.get('http://localhost:5000/api/emergency/me', {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setEmergencies(data);
        } catch (error) {
            console.error('Failed to fetch history');
        }
    };

    useEffect(() => {
        fetchMyEmergencies();
    }, []);

    useEffect(() => {
        if (socket) {
            socket.on('emergencyUpdated', (updated) => {
                setEmergencies(prev => prev.map(e => e._id === updated._id ? { ...e, status: updated.status } : e));
                if (updated.status !== 'Pending') {
                    toast.success(`Emergency Alert Status: ${updated.status}`, { position: 'bottom-right' });
                }
            });
            return () => socket.off('emergencyUpdated');
        }
    }, [socket]);

    useEffect(() => {
        if (isRecording) {
            timerRef.current = setInterval(() => {
                setRecordingTime(prev => prev + 1);
            }, 1000);
        } else {
            clearInterval(timerRef.current);
            setRecordingTime(0);
        }
        return () => clearInterval(timerRef.current);
    }, [isRecording]);

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            const chunks = [];

            mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
            mediaRecorder.onstop = () => {
                const blob = new Blob(chunks, { type: 'audio/webm' });
                setAudioBlob(blob);
                stream.getTracks().forEach(track => track.stop());
            };

            mediaRecorder.start();
            setIsRecording(true);
            setAudioBlob(null);
        } catch (err) {
            toast.error('Microphone access denied');
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
        }
    };

    const handleSOS = async () => {
        const confirmSOS = window.confirm('DANGER: This will send an immediate HIGH-PRIORITY SOS alert to all emergency departments. Proceed?');
        if (!confirmSOS) return;

        try {
            setIsSending(true);
            await axios.post('http://localhost:5000/api/emergency', {
                type: 'SOS',
                isSOS: true
            }, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success('SOS ALERT SENT SUCCESSFULLY!', { duration: 5000, position: 'top-center', style: { background: '#ef4444', color: '#fff', fontWeight: 'bold' } });
        } catch (error) {
            toast.error('Failed to send SOS');
        } finally {
            setIsSending(false);
        }
    };

    const submitRequest = async () => {
        if (!selectedService) {
            toast.error('Please select a service type first');
            return;
        }

        try {
            setIsSending(true);
            const formData = new FormData();
            formData.append('type', selectedService);
            formData.append('isSOS', false);
            if (audioBlob) {
                formData.append('audio', audioBlob, 'report.webm');
            }

            await axios.post('http://localhost:5000/api/emergency', formData, {
                headers: { 
                    Authorization: `Bearer ${user.token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });

            toast.success(`${selectedService} request submitted`);
            setSelectedService(null);
            setAudioBlob(null);
            fetchMyEmergencies();
        } catch (error) {
            toast.error('Failed to submit request');
        } finally {
            setIsSending(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8 animate-fade-in text-white pb-12">
            <header className="text-center space-y-2">
                <h1 className="text-4xl font-extrabold bg-gradient-to-r from-red-400 to-rose-600 bg-clip-text text-transparent">
                    Emergency Services
                </h1>
                <p className="text-slate-400">Immediate assistance at your fingertips</p>
            </header>

            {/* SOS Section */}
            <div className="flex justify-center">
                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleSOS}
                    disabled={isSending}
                    className="w-48 h-48 rounded-full bg-red-600 shadow-[0_0_50px_rgba(239,68,68,0.4)] flex flex-col items-center justify-center border-8 border-red-500/50 relative overflow-hidden group"
                >
                    <div className="absolute inset-0 bg-red-500 animate-ping opacity-20 pointer-events-none"></div>
                    <HiOutlineExclamationCircle size={56} className="mb-2 text-white" />
                    <span className="text-3xl font-black text-white tracking-tighter italic">SOS</span>
                    <span className="text-[10px] font-bold text-red-200 mt-1 uppercase">Instant Panic</span>
                </motion.button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-12">
                {/* Normal Request Form */}
                <div className="glass-card p-6 space-y-6">
                    <h3 className="text-xl font-bold border-b border-white/10 pb-4">Standard Response</h3>
                    
                    <div className="grid grid-cols-1 gap-3">
                        {services.map((s) => (
                            <button
                                key={s.name}
                                onClick={() => setSelectedService(s.name)}
                                className={`flex items-center p-4 rounded-2xl transition-all border ${selectedService === s.name ? 'bg-blue-600/20 border-blue-500 text-blue-400' : 'bg-white/5 border-white/5 hover:bg-white/10 text-blue-400'}`}
                            >
                                <div className={`p-3 rounded-xl bg-blue-500/10 text-blue-400 mr-4`}>
                                    <s.icon size={24} />
                                </div>
                                <span className="font-bold flex-grow text-left">{s.name}</span>
                                {selectedService === s.name && <div className="w-3 h-3 rounded-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]"></div>}
                            </button>
                        ))}
                    </div>

                    <div className="space-y-4 pt-4 border-t border-white/10">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-400 font-medium">Voice Report (Optional)</span>
                            {recordingTime > 0 && <span className="text-red-400 font-mono text-xs">{Math.floor(recordingTime / 60)}:{String(recordingTime % 60).padStart(2, '0')}</span>}
                        </div>
                        
                        <div className="flex gap-4">
                            {!isRecording ? (
                                <button
                                    onClick={startRecording}
                                    className="flex-1 flex items-center justify-center gap-2 p-10 py-4 bg-blue-500/20 border border-blue-500/50 rounded-2xl hover:bg-blue-500/30 transition-colors group text-blue-500"
                                >
                                    <HiOutlineMicrophone size={20} className="text-blue-500 group-hover:scale-110 transition-transform" />
                                    <span className="font-bold">Record Update</span>
                                </button>
                            ) : (
                                <button
                                    onClick={stopRecording}
                                    className="flex-1 flex items-center justify-center gap-2 py-4 bg-red-600/20 border border-red-500/50 rounded-2xl text-red-400 animate-pulse"
                                >
                                    <HiOutlineStop size={20} />
                                    <span className="font-bold uppercase tracking-widest text-xs">Recording... Stop</span>
                                </button>
                            )}
                        </div>
                        {audioBlob && (
                            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-between">
                                <span className="text-xs text-emerald-400 font-bold italic flex items-center gap-2">
                                    <HiOutlinePaperAirplane className="rotate-90" /> Voice Captured
                                </span>
                                <button onClick={() => setAudioBlob(null)} className="text-xs text-slate-500 hover:text-white underline">Discard</button>
                            </div>
                        )}
                    </div>

                    <button
                        onClick={submitRequest}
                        disabled={isSending || !selectedService}
                        className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl font-black text-lg shadow-lg hover:shadow-blue-500/20 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                    >
                        {isSending ? 'SENDING...' : 'DISPATCH REQUEST'}
                    </button>
                </div>

                {/* Info Card */}
                <div className="space-y-6">
                    <div className="glass-card p-6 bg-blue-600/5">
                        <h4 className="text-lg font-bold mb-4 flex items-center gap-2">
                            <HiOutlineExclamationCircle className="text-blue-400" />
                            How it works
                        </h4>
                        <ul className="space-y-4 text-sm text-slate-400">
                            <li className="flex gap-3">
                                <span className="w-5 h-5 rounded bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-[10px] shrink-0">1</span>
                                <div><b className="text-slate-200">SOS Button:</b> Use only in extreme danger. Notifies all departments with highest priority.</div>
                            </li>
                            <li className="flex gap-3">
                                <span className="w-5 h-5 rounded bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-[10px] shrink-0">2</span>
                                <div><b className="text-slate-200">Standard Request:</b> Select a department and optionally record a voice message explaining the situation.</div>
                            </li>
                            <li className="flex gap-3">
                                <span className="w-5 h-5 rounded bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-[10px] shrink-0">3</span>
                                <div><b className="text-slate-200">Global Coverage:</b> Dispatch center will receive your location and user details automatically.</div>
                            </li>
                        </ul>
                    </div>

                    <div className="p-6 border border-white/5 rounded-3xl bg-white/2 text-center">
                        <p className="text-slate-500 text-xs italic italic">
                            "Immediate response is the key to minimizing risk. Please use these services responsibly."
                        </p>
                    </div>
                </div>
            </div>

            {/* My Alert History Section */}
            <div className="glass-card p-6 mt-8">
                <h3 className="text-xl font-bold border-b border-white/10 pb-4 mb-6 flex items-center gap-2">
                    <HiOutlineExclamationCircle className="text-blue-400" />
                    My Alert History
                </h3>
                
                <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                    {emergencies.length > 0 ? emergencies.map((alert) => (
                        <div key={alert._id} className={`p-4 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-between group hover:bg-white/10 transition-all ${alert.isSOS ? 'border-red-500/20 bg-red-500/5' : ''}`}>
                            <div className="flex items-center gap-4">
                                <div className={`p-3 rounded-xl ${alert.isSOS ? 'bg-red-500/20 text-red-400' : 'bg-blue-500/20 text-blue-400'}`}>
                                    {alert.type === 'Ambulance' ? <HiOutlineTruck size={20} /> :
                                     alert.type === 'Police' ? <HiOutlineShieldCheck size={20} /> :
                                     alert.type === 'Fire Service' ? <HiOutlineFire size={20} /> :
                                     <HiOutlineExclamationCircle size={20} />}
                                </div>
                                <div>
                                    <h4 className="font-bold flex items-center gap-2">
                                        {alert.type}
                                        {alert.isSOS && <span className="text-[8px] bg-red-600 px-1.5 py-0.5 rounded italic font-black text-white uppercase tracking-tighter shadow-sm">SOS</span>}
                                    </h4>
                                    <p className="text-[10px] text-slate-500">{new Date(alert.createdAt).toLocaleString()}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest border ${
                                    alert.status === 'Resolved' ? 'bg-green-500/20 text-green-400 border-green-500/20' :
                                    alert.status === 'Dispatched' ? 'bg-blue-500/20 text-blue-400 border-blue-500/20 animate-pulse' :
                                    'bg-red-500/20 text-red-500 border-red-500/20'
                                }`}>
                                    {alert.status}
                                </span>
                            </div>
                        </div>
                    )) : (
                        <div className="text-center py-12 text-slate-500 italic text-sm">
                            No emergency requests found in your history.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default EmergencyServices;
