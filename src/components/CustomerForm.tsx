import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  MapPin, 
  Phone, 
  User, 
  Package, 
  Users,
  CheckCircle2,
  AlertCircle,
  ChevronLeft
} from 'lucide-react';
import { format, parseISO, isSameDay } from 'date-fns';
import { Booking, Team } from '../types';

export default function CustomerForm() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    customer_name: '',
    phone: '',
    location: '',
    event_date: format(new Date(), 'yyyy-MM-dd'),
    event_time: '10:00',
    event_type: 'Wedding',
    pax: 100,
    package_type: 'A',
    price: 400,
    pieces: null as number | null,
    notes: ''
  });
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [bookingsRes, teamsRes] = await Promise.all([
        fetch('/api/bookings'),
        fetch('/api/teams')
      ]);
      const [bookingsData, teamsData] = await Promise.all([
        bookingsRes.json(),
        teamsRes.json()
      ]);
      
      if (Array.isArray(bookingsData)) setBookings(bookingsData);
      if (Array.isArray(teamsData)) setTeams(teamsData);
    } catch (err) {
      console.error('Error fetching data:', err);
    }
  };

  const checkAvailability = (date: string) => {
    if (teams.length === 0) return true;
    const bookingsOnDate = bookings.filter(b => b.event_date === date);
    return bookingsOnDate.length < teams.length;
  };

  const handlePackageChange = (pkg: string) => {
    let price = 0;
    if (pkg === 'A') price = 400;
    else if (pkg === 'B') price = 600;
    else if (pkg === 'C') price = 800;
    else if (pkg === 'Premium') price = 1000; // Default premium price

    setFormData({ ...formData, package_type: pkg, price });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    // Find first available team
    const bookingsOnDate = bookings.filter(b => b.event_date === formData.event_date);
    const assignedTeamIds = bookingsOnDate.map(b => b.team_id);
    const availableTeam = teams.find(t => !assignedTeamIds.includes(t.id));

    if (!availableTeam) {
      setError('Sorry, we are fully booked on this date. Please choose another date.');
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          team_id: availableTeam.id,
          status: 'Pending'
        })
      });

      if (response.ok) {
        setIsSuccess(true);
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to submit booking. Please try again.');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full text-center space-y-6"
        >
          <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Booking Received!</h2>
          <p className="text-slate-600">
            Thank you, {formData.customer_name}! Your booking request for {format(parseISO(formData.event_date), 'dd/MM/yyyy')} has been sent. We will contact you shortly to confirm.
          </p>
          <button 
            onClick={() => window.location.href = '/'}
            className="w-full bg-emerald-500 text-white py-3 rounded-xl font-bold hover:bg-emerald-600 transition-colors"
          >
            Back to Home
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">APAM BALIK ORANG MUDA</h1>
          <p className="text-slate-500">Book our catering service for your special event</p>
        </div>

        <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100">
          <div className="bg-emerald-500 p-6 text-white flex justify-between items-center">
            <div className="flex items-center gap-4">
              {step === 2 && (
                <button 
                  onClick={() => setStep(1)}
                  className="p-2 hover:bg-white/20 rounded-full transition-colors"
                  title="Back to Step 1"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              )}
              <div>
                <h2 className="text-xl font-bold">Booking Form</h2>
                <p className="text-emerald-100 text-sm">Step {step} of 2</p>
              </div>
            </div>
            <Package className="w-8 h-8 opacity-50" />
          </div>

          <form onSubmit={handleSubmit} className="p-8 space-y-6">
            <AnimatePresence mode="wait">
              {step === 1 ? (
                <motion.div 
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                        <CalendarIcon className="w-4 h-4 text-emerald-500" /> Event Date
                      </label>
                      <input 
                        required
                        type="date" 
                        name="event_date"
                        min={format(new Date(), 'yyyy-MM-dd')}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none"
                        value={formData.event_date}
                        onChange={(e) => setFormData({ ...formData, event_date: e.target.value })}
                      />
                      {!checkAvailability(formData.event_date) && (
                        <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                          <AlertCircle className="w-3 h-3" /> Fully booked on this date
                        </p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-emerald-500" /> Event Time
                      </label>
                      <input 
                        required
                        type="time" 
                        name="event_time"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none"
                        value={formData.event_time}
                        onChange={(e) => setFormData({ ...formData, event_time: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                      <Package className="w-4 h-4 text-emerald-500" /> Select Package
                    </label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {['A', 'B', 'C', 'Premium'].map((pkg) => (
                        <button
                          key={pkg}
                          type="button"
                          onClick={() => handlePackageChange(pkg)}
                          className={`py-3 rounded-xl border-2 font-bold transition-all ${
                            formData.package_type === pkg 
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-600' 
                              : 'border-slate-100 hover:border-slate-200 text-slate-500'
                          }`}
                        >
                          Package {pkg}
                        </button>
                      ))}
                    </div>
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 mt-2">
                      <p className="text-sm text-slate-600">
                        {formData.package_type === 'A' && "RM400 - Standard service for small events."}
                        {formData.package_type === 'B' && "RM600 - Enhanced service for medium events."}
                        {formData.package_type === 'C' && "RM800 - Full service for large events."}
                        {formData.package_type === 'Premium' && "Customizable - We will contact you for details."}
                      </p>
                      <p className="text-lg font-bold text-emerald-600 mt-2">Estimated: RM {formData.price}</p>
                    </div>
                  </div>

                  <button 
                    type="button"
                    disabled={!checkAvailability(formData.event_date)}
                    onClick={() => setStep(2)}
                    className="w-full bg-emerald-500 text-white py-4 rounded-2xl font-bold text-lg shadow-lg shadow-emerald-500/20 hover:bg-emerald-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next Step
                  </button>
                </motion.div>
              ) : (
                <motion.div 
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <button 
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-slate-500 flex items-center gap-1 text-sm font-bold hover:text-slate-700 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" /> Back to details
                  </button>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                        <User className="w-4 h-4 text-emerald-500" /> Full Name
                      </label>
                      <input 
                        required
                        type="text" 
                        placeholder="Your Name"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none"
                        value={formData.customer_name}
                        onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                        <Phone className="w-4 h-4 text-emerald-500" /> Phone Number
                      </label>
                      <input 
                        required
                        type="tel" 
                        placeholder="e.g. 0123456789"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-emerald-500" /> Event Location
                      </label>
                      <textarea 
                        required
                        placeholder="Full Address"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none min-h-[100px]"
                        value={formData.location}
                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-700">Event Type</label>
                        <select 
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none"
                          value={formData.event_type}
                          onChange={(e) => setFormData({ ...formData, event_type: e.target.value })}
                        >
                          <option>Wedding</option>
                          <option>Rumah Terbuka</option>
                          <option>Birthday</option>
                          <option>Corporate</option>
                          <option>Other</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                          <Users className="w-4 h-4 text-emerald-500" /> Pax
                        </label>
                        <input 
                          required
                          type="number" 
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none"
                          value={formData.pax}
                          onChange={(e) => setFormData({ ...formData, pax: parseInt(e.target.value) })}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-700">Notes / Remarks (Optional)</label>
                      <textarea 
                        placeholder="Any special requests or additional information..."
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none min-h-[80px]"
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      />
                    </div>
                  </div>

                  {error && (
                    <div className="p-4 bg-red-50 text-red-600 rounded-xl text-sm flex items-center gap-2">
                      <AlertCircle className="w-4 h-4" /> {error}
                    </div>
                  )}

                  <button 
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-emerald-500 text-white py-4 rounded-2xl font-bold text-lg shadow-lg shadow-emerald-500/20 hover:bg-emerald-600 transition-all disabled:opacity-50"
                  >
                    {isSubmitting ? 'Submitting...' : 'Confirm Booking Request'}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </div>
      </div>
    </div>
  );
}
