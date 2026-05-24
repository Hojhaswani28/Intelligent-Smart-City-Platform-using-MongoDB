import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import {
    HiOutlineDocumentText,
    HiOutlineUpload,
    HiOutlineCheckCircle,
    HiOutlineClock,
    HiOutlineXCircle,
    HiOutlineEye,
    HiOutlineDownload,
    HiOutlineIdentification,
    HiOutlineCurrencyRupee,
    HiOutlineUserCircle,
    HiOutlineLibrary
} from 'react-icons/hi';

const CertificateVault = ({ applications, loading, getStatusIcon, setSelectedCert }) => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {applications.map((app) => (
            <motion.div
                key={app._id}
                layoutId={app._id}
                className="glass-card group hover:scale-[1.02] transition-all duration-300"
            >
                <div className="flex justify-between items-start mb-4">
                    <div className={`p-3 rounded-xl bg-opacity-20 ${
                        app.serviceType === 'Birth Certificate' ? 'bg-blue-500 text-blue-400' :
                        app.serviceType === 'Income Certificate' ? 'bg-amber-500 text-amber-400' :
                        'bg-purple-500 text-purple-400'
                    }`}>
                        {app.serviceType === 'Birth Certificate' ? <HiOutlineUserCircle size={24} /> :
                         app.serviceType === 'Income Certificate' ? <HiOutlineCurrencyRupee size={24} /> :
                         <HiOutlineIdentification size={24} />}
                    </div>
                    <div className="flex items-center gap-2">
                        {getStatusIcon(app.status)}
                        <span className={`text-xs font-bold uppercase tracking-widest ${
                            app.status === 'Approved' ? 'text-emerald-400' :
                            app.status === 'Rejected' ? 'text-rose-400' :
                            'text-amber-400'
                        }`}>{app.status}</span>
                    </div>
                </div>

                <h3 className="text-lg font-bold text-white mb-2">{app.serviceType}</h3>
                <p className="text-slate-400 text-sm mb-4">ID: <span className="font-mono text-blue-400">{app.applicationId}</span></p>

                <div className="border-t border-white border-opacity-5 pt-4 flex items-center justify-between">
                    <span className="text-xs text-slate-500">Applied: {new Date(app.createdAt).toLocaleDateString()}</span>
                    {app.status === 'Approved' && (
                        <button
                            onClick={() => setSelectedCert(app)}
                            className="flex items-center gap-2 text-blue-400 hover:text-blue-300 font-bold text-sm transition-colors"
                        >
                            <HiOutlineEye size={18} /> View Cert
                        </button>
                    )}
                    {app.status === 'Rejected' && (
                        <div className="group/reason relative">
                            <span className="text-xs text-rose-500 underline decoration-dotted cursor-help">View Reason</span>
                            <div className="absolute bottom-full right-0 mb-2 w-48 p-2 bg-slate-800 border border-rose-500 border-opacity-30 rounded-lg text-[10px] text-slate-300 opacity-0 group-hover/reason:opacity-100 transition-opacity z-10 pointer-events-none shadow-2xl">
                                {app.adminReason || 'No reason provided.'}
                            </div>
                        </div>
                    )}
                </div>
            </motion.div>
        ))}

        {applications.length === 0 && !loading && (
            <div className="col-span-full py-20 text-center">
                <p className="text-slate-500 italic">No applications found in your vault.</p>
            </div>
        )}
    </div>
);

const ApplicationForm = ({ handleSubmit, serviceType, setServiceType, formData, handleInputChange, handleFileChange, document, submitting, setFormData }) => (
    <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-4xl mx-auto glass-card"
    >
        <form onSubmit={handleSubmit} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-400 uppercase tracking-widest">Select Certificate Type</label>
                    <select
                        value={serviceType}
                        onChange={(e) => {
                            setServiceType(e.target.value);
                            setFormData({});
                        }}
                        className="w-full bg-slate-800 bg-opacity-50 border border-white border-opacity-10 rounded-xl p-4 text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer"
                    >
                        <option value="Birth Certificate">Birth Certificate</option>
                        <option value="Income Certificate">Income Certificate</option>
                        <option value="ID Proof">ID Proof / Address Proof</option>
                    </select>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-400 uppercase tracking-widest">Full Name (As per records)</label>
                    <input
                        required
                        name="fullName"
                        value={formData.fullName || ''}
                        onChange={handleInputChange}
                        placeholder="John Doe"
                        className="w-full bg-slate-800 bg-opacity-50 border border-white border-opacity-10 rounded-xl p-4 text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    />
                </div>

                {serviceType === 'Birth Certificate' && (
                    <>
                        <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-400 uppercase tracking-widest">Date of Birth</label>
                            <input required type="date" name="dob" value={formData.dob || ''} onChange={handleInputChange} className="w-full bg-slate-800 bg-opacity-50 border border-white border-opacity-10 rounded-xl p-4 text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-400 uppercase tracking-widest">Place of Birth</label>
                            <input required name="pob" value={formData.pob || ''} onChange={handleInputChange} placeholder="City General Hospital" className="w-full bg-slate-800 bg-opacity-50 border border-white border-opacity-10 rounded-xl p-4 text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-400 uppercase tracking-widest">Father's Name</label>
                            <input required name="fatherName" value={formData.fatherName || ''} onChange={handleInputChange} className="w-full bg-slate-800 bg-opacity-50 border border-white border-opacity-10 rounded-xl p-4 text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-400 uppercase tracking-widest">Mother's Name</label>
                            <input required name="motherName" value={formData.motherName || ''} onChange={handleInputChange} className="w-full bg-slate-800 bg-opacity-50 border border-white border-opacity-10 rounded-xl p-4 text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all" />
                        </div>
                    </>
                )}

                {serviceType === 'Income Certificate' && (
                    <>
                        <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-400 uppercase tracking-widest">Annual Income (INR)</label>
                            <input required type="number" name="annualIncome" value={formData.annualIncome || ''} onChange={handleInputChange} className="w-full bg-slate-800 bg-opacity-50 border border-white border-opacity-10 rounded-xl p-4 text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-400 uppercase tracking-widest">Source of Income</label>
                            <input required name="incomeSource" value={formData.incomeSource || ''} onChange={handleInputChange} placeholder="Salary, Business, etc." className="w-full bg-slate-800 bg-opacity-50 border border-white border-opacity-10 rounded-xl p-4 text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-400 uppercase tracking-widest">Pan Card Number</label>
                            <input required name="panNumber" value={formData.panNumber || ''} onChange={handleInputChange} className="w-full bg-slate-800 bg-opacity-50 border border-white border-opacity-10 rounded-xl p-4 text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all" />
                        </div>
                    </>
                )}

                {serviceType === 'ID Proof' && (
                    <>
                        <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-400 uppercase tracking-widest">Aadhar Number (Last 4 digits)</label>
                            <input required maxLength="4" name="aadharDigit" value={formData.aadharDigit || ''} onChange={handleInputChange} className="w-full bg-slate-800 bg-opacity-50 border border-white border-opacity-10 rounded-xl p-4 text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-400 uppercase tracking-widest">Permanent Address</label>
                            <textarea required name="address" value={formData.address || ''} onChange={handleInputChange} className="w-full bg-slate-800 bg-opacity-50 border border-white border-opacity-10 rounded-xl p-4 text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all h-32" />
                        </div>
                    </>
                )}
            </div>

            <div className="space-y-4">
                <label className="text-sm font-bold text-slate-400 uppercase tracking-widest">Supporting Document (Scanned Copy)</label>
                <div className="relative group p-8 border-2 border-dashed border-white border-opacity-10 rounded-2xl hover:border-blue-500 hover:bg-blue-500 hover:bg-opacity-5 transition-all text-center">
                    <input
                        type="file"
                        onChange={handleFileChange}
                        required
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="flex flex-col items-center gap-2">
                        <HiOutlineUpload className="text-slate-500 group-hover:text-blue-400 transition-colors" size={48} />
                        <p className="text-slate-400 group-hover:text-slate-200 transition-colors">
                            {document ? 'Document Loaded ✓' : 'Click or drop scan of proof here'}
                        </p>
                        <p className="text-[10px] text-slate-600 uppercase tracking-widest">PNG, JPG or PDF up to 10MB</p>
                    </div>
                </div>
            </div>

            <div className="pt-8">
                <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black py-5 rounded-2xl shadow-xl shadow-blue-500/20 transform hover:-translate-y-1 active:scale-95 transition-all flex items-center justify-center gap-3 uppercase tracking-widest text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {submitting ? 'Processing Submission...' : 'Transmit Application'}
                    <HiOutlineDocumentText size={24} />
                </button>
                <p className="text-center text-slate-500 mt-4 text-xs font-medium italic">
                    By submitting, you declare all provided information matches government records.
                </p>
            </div>
        </form>
    </motion.div>
);

const CertificateViewer = ({ cert, onClose }) => (
    <AnimatePresence>
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900 bg-opacity-90 backdrop-blur-xl"
        >
            <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className="relative w-full max-w-2xl overflow-hidden rounded-[2rem] shadow-2xl border border-white border-opacity-10 bg-white"
            >
                <div className="p-12 text-slate-900 font-serif relative">
                    <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none rotate-45 select-none">
                        <span className="text-9xl font-black">AUTHENTIC</span>
                    </div>

                    <div className="text-center space-y-4 mb-12 border-b-4 border-double border-slate-900 pb-8">
                        <div className="flex justify-center mb-2">
                            <div className="p-3 rounded-full bg-blue-600 text-white">
                                <HiOutlineLibrary size={48} />
                            </div>
                        </div>
                        <h1 className="text-3xl font-black uppercase tracking-tighter">Smart City Governance Authority</h1>
                        <h2 className="text-xl font-bold italic text-blue-800">Department of Civil Services</h2>
                    </div>

                    <div className="space-y-8 relative z-10">
                        <div className="flex justify-between items-center bg-slate-100 p-4 rounded-lg">
                            <div>
                                <p className="text-[10px] uppercase font-bold text-slate-500">Certificate Type</p>
                                <p className="text-lg font-black uppercase tracking-widest">{cert.serviceType}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-[10px] uppercase font-bold text-slate-500">Certificate ID</p>
                                <p className="font-mono text-sm font-bold">{cert.applicationId}</p>
                            </div>
                        </div>

                        <div className="space-y-4 text-lg leading-relaxed text-center">
                            <p>This is to certify that the digital records of the Smart City database hereby verify the identity and status of:</p>
                            <p className="text-3xl font-black text-slate-900 underline decoration-blue-500 decoration-4 underline-offset-8">
                                {cert.formData?.fullName || 'RECORD NAME MISSING'}
                            </p>
                        </div>

                        <div className="grid grid-cols-2 gap-8 text-sm pt-8">
                            {Object.entries(cert.formData || {}).map(([key, value]) => (
                                key !== 'fullName' && (
                                    <div key={key}>
                                        <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">{key.replace(/([A-Z])/g, ' $1')}</p>
                                        <p className="font-bold border-b border-slate-200 pb-1">{value}</p>
                                    </div>
                                )
                            ))}
                        </div>

                        <div className="flex justify-between items-end pt-12 border-t border-slate-200 mt-12">
                            <div className="space-y-1">
                                <img src="https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=verified-smart-city-cert" alt="V" className="w-20 h-20 opacity-80" />
                                <p className="text-[8px] font-bold text-slate-400">DIGITAL VERIFICATION CODE</p>
                            </div>
                            <div className="text-right space-y-2">
                                <p className="font-serif italic text-blue-900 text-lg">System Generated Signature</p>
                                <div className="w-48 h-0.5 bg-slate-900 ml-auto" />
                                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Authorized Governance Signature</p>
                                <p className="text-[8px] text-slate-400">Issued On: {new Date(cert.actionTime).toLocaleDateString()}</p>
                            </div>
                        </div>
                    </div>

                    <div className="absolute top-0 right-0 w-32 h-32 overflow-hidden">
                        <div className="bg-amber-400 text-amber-900 text-[10px] font-black py-1 px-10 transform rotate-45 translate-x-10 translate-y-6 shadow-xl border-t border-b border-amber-500 uppercase">
                            Verified
                        </div>
                    </div>
                </div>

                <div className="flex gap-4 p-8 bg-slate-50 border-t border-slate-200 relative z-50">
                    <button
                        onClick={() => window.print()}
                        className="flex-1 bg-slate-900 text-white py-4 rounded-xl font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-slate-800 transition-all active:scale-95"
                    >
                        <HiOutlineDownload size={20} /> Download PDF
                    </button>
                    <button
                        onClick={onClose}
                        className="flex-1 bg-white text-slate-900 border-2 border-slate-900 py-4 rounded-xl font-black uppercase tracking-widest hover:bg-slate-100 transition-all active:scale-95"
                    >
                        Close Viewer
                    </button>
                </div>
            </motion.div>
        </motion.div>
    </AnimatePresence>
);

const GovServices = () => {
    const { user } = useAuth();
    const [applications, setApplications] = useState([]);
    const [activeTab, setActiveTab] = useState('my-apps');
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [selectedCert, setSelectedCert] = useState(null);

    const [serviceType, setServiceType] = useState('Birth Certificate');
    const [formData, setFormData] = useState({});
    const [document, setDocument] = useState('');

    const fetchApplications = async () => {
        setLoading(true);
        try {
            const config = { headers: { Authorization: `Bearer ${user.token}` } };
            const { data } = await axios.get('http://localhost:5000/api/gov-services/my', config);
            setApplications(data);
        } catch (error) {
            toast.error('Failed to fetch applications');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchApplications();
    }, []);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onloadend = () => setDocument(reader.result);
        }
    };

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const config = { headers: { Authorization: `Bearer ${user.token}` } };
            await axios.post('http://localhost:5000/api/gov-services', {
                serviceType,
                formData,
                document
            }, config);
            toast.success('Application submitted successfully!');
            setActiveTab('my-apps');
            fetchApplications();
            setFormData({});
            setDocument('');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Submission failed');
        } finally {
            setSubmitting(false);
        }
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'Approved': return <HiOutlineCheckCircle className="text-emerald-400" size={24} />;
            case 'Rejected': return <HiOutlineXCircle className="text-rose-400" size={24} />;
            default: return <HiOutlineClock className="text-amber-400 animate-pulse" size={24} />;
        }
    };

    return (
        <div className="p-8 pb-32 space-y-12 animate-fade-in">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                    <h1 className="text-4xl lg:text-5xl font-black text-white tracking-tighter mb-2">Government Services</h1>
                    <p className="text-slate-400 font-medium">Digital Certificate Distribution Center & Vault</p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => setActiveTab('my-apps')}
                        className={`px-8 py-3 rounded-2xl font-black uppercase tracking-widest text-sm transition-all shadow-xl ${
                            activeTab === 'my-apps' 
                            ? 'bg-blue-600 text-white shadow-blue-500/20' 
                            : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        My Certs
                    </button>
                    <button
                        onClick={() => setActiveTab('apply')}
                        className={`px-8 py-3 rounded-2xl font-black uppercase tracking-widest text-sm transition-all shadow-xl ${
                            activeTab === 'apply' 
                            ? 'bg-blue-600 text-white shadow-blue-500/20' 
                            : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        New Application
                    </button>
                </div>
            </div>

            <AnimatePresence mode="wait">
                {activeTab === 'my-apps' ? (
                    <motion.div
                        key="vault"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                    >
                        <CertificateVault 
                            applications={applications} 
                            loading={loading} 
                            getStatusIcon={getStatusIcon} 
                            setSelectedCert={setSelectedCert} 
                        />
                    </motion.div>
                ) : (
                    <motion.div
                        key="form"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                    >
                        <ApplicationForm 
                            handleSubmit={handleSubmit}
                            serviceType={serviceType}
                            setServiceType={setServiceType}
                            formData={formData}
                            handleInputChange={handleInputChange}
                            handleFileChange={handleFileChange}
                            document={document}
                            submitting={submitting}
                            setFormData={setFormData}
                        />
                    </motion.div>
                )}
            </AnimatePresence>

            {selectedCert && (
                <CertificateViewer
                    cert={selectedCert}
                    onClose={() => setSelectedCert(null)}
                />
            )}
        </div>
    );
};

export default GovServices;
