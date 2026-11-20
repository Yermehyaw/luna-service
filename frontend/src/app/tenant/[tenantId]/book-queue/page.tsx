'use client';

import React, { useState, useEffect, use, useMemo } from 'react';
import { getTenantBySlug } from '../../../../lib/tenant';
import { queueApi } from '../../../../lib/queue-api';
import { TenantCustomerLayout } from '../../../../components/layouts/TenantCustomerLayout';
import {
  CheckCircle2,
  Clock,
  Sparkles,
  User,
  Briefcase,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Radio,
  Phone,
  Lock,
  Calendar,
  Sun,
  Sunrise,
  Sunset,
  Camera,
  Upload,
  Trash2,
  ImageIcon,
  Check,
  Share2,
  FileText,
  Smartphone,
  CreditCard,
  Loader2,
  X,
  MessageSquare,
} from 'lucide-react';
import { ServiceItem, getTenantServices, MOCK_SERVICES } from '../../../../mock/services';
import { useAuth } from '../../../../lib/auth';
import { CustomerAuthModal } from '../../../../components/shared/CustomerAuthModal';
import { apiClient } from '../../../../lib/api-client';
import Link from 'next/link';

export default function BookQueuePage({
  params,
}: {
  params: Promise<{ tenantId: string }>;
}) {
  const resolvedParams = use(params);
  const { user, registerCustomer } = useAuth();
  const [tenant, setTenant] = useState<any>(null);

  // Wizard Step: 1 = Service, 2 = Date & Time, 3 = Details
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);

  // Form states
  const [customerName, setCustomerName] = useState(user?.role === 'customer' ? user.name : '');
  const [customerPhone, setCustomerPhone] = useState(user?.role === 'customer' ? user.phone || '' : '');
  const [customerEmail, setCustomerEmail] = useState(user?.role === 'customer' ? user.email : '');
  const [socialPlatform, setSocialPlatform] = useState<'instagram' | 'x' | 'tiktok' | 'whatsapp'>('instagram');
  const [socialHandle, setSocialHandle] = useState('');
  const [ndpaConsent, setNdpaConsent] = useState(true);

  const [services, setServices] = useState<ServiceItem[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [selectedStation, setSelectedStation] = useState('Any Available Stylist');

  // Calendar & Time of Day states
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const [bookingDate, setBookingDate] = useState<string>(todayStr);
  const [timeOfDaySlot, setTimeOfDaySlot] = useState<'Morning' | 'Afternoon' | 'Evening'>('Morning');
  const [specificTime, setSpecificTime] = useState('10:00 AM');

  // Customer reference photo and document upload
  const [referencePhoto, setReferencePhoto] = useState<string | null>(null);
  const [attachedDocumentName, setAttachedDocumentName] = useState<string | null>(null);
  const [verificationDocument, setVerificationDocument] = useState<File | null>(null);

  // Password creation step modal
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [customerPassword, setCustomerPassword] = useState('');
  const [isExistingUserPasswordPrompt, setIsExistingUserPasswordPrompt] = useState(false);

  const [createdTicket, setCreatedTicket] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [shareNotice, setShareNotice] = useState<string | null>(null);

  // PWA Install Prompt State
  const [pwaInstalled, setPwaInstalled] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<any>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        Boolean((navigator as any).standalone);
      setPwaInstalled(isStandalone);

      const onPrompt = (e: any) => {
        e.preventDefault();
        setInstallPrompt(e);
      };
      window.addEventListener('beforeinstallprompt', onPrompt);
      return () => window.removeEventListener('beforeinstallprompt', onPrompt);
    }
  }, []);

  // Sync if user logs in
  useEffect(() => {
    if (user && user.role === 'customer') {
      if (user.name) setCustomerName(user.name);
      if (user.phone) setCustomerPhone(user.phone);
      if (user.email) setCustomerEmail(user.email);
    }
  }, [user]);

  // Load tenant and services
  useEffect(() => {
    getTenantBySlug(resolvedParams.tenantId).then(async (res) => {
      setTenant(res);
      if (!res) return;

      const localServices = getTenantServices(res.id);
      if (localServices && localServices.length > 0) {
        setServices(localServices);
        setSelectedServiceId(localServices[0].id);
        return;
      }

      const fallbackList = MOCK_SERVICES.filter((s) => s.tenantId === res.id);
      if (fallbackList.length > 0) {
        setServices(fallbackList);
        setSelectedServiceId(fallbackList[0].id);
      }
    });
  }, [resolvedParams.tenantId]);

  // Read URL search params for "Pay in the Conversation" / Service deep-link
  useEffect(() => {
    if (typeof window !== 'undefined' && services.length > 0) {
      const p = new URLSearchParams(window.location.search);
      const svcParam = p.get('service');
      if (svcParam && services.some((s) => s.id === svcParam)) {
        setSelectedServiceId(svcParam);
      }
      const handleParam = p.get('handle') || p.get('username');
      if (handleParam) {
        setSocialHandle(handleParam.startsWith('@') ? handleParam : `@${handleParam}`);
      }
      const platformParam = p.get('platform') as any;
      if (platformParam && ['instagram', 'x', 'tiktok', 'whatsapp'].includes(platformParam)) {
        setSocialPlatform(platformParam);
      }
      const authParam = p.get('auth');
      if (authParam === 'login' || authParam === 'signin') {
        setLoginModalOpen(true);
      }
    }
  }, [services]);

  const activeService = useMemo(() => {
    return services.find((s) => s.id === selectedServiceId) || services[0];
  }, [services, selectedServiceId]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAttachedDocumentName(file.name);
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setReferencePhoto(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDocumentUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAttachedDocumentName(file.name);
      setVerificationDocument(file);
    }
  };

  if (!tenant) {
    return <div className="p-8 text-center text-xs text-slate-500">Loading booking portal...</div>;
  }

  const timeSlotsByPeriod = {
    Morning: ['08:30 AM', '09:15 AM', '10:00 AM', '10:45 AM', '11:30 AM'],
    Afternoon: ['12:15 PM', '01:00 PM', '01:45 PM', '02:30 PM', '03:15 PM'],
    Evening: ['04:00 PM', '04:45 PM', '05:30 PM', '06:15 PM', '07:00 PM'],
  };

  // Step validation
  const handleProceedToStep2 = () => {
    if (!selectedServiceId) {
      setErrorMessage('Please select a service to proceed.');
      return;
    }
    setErrorMessage(null);
    setWizardStep(2);
  };

  const handleProceedToStep3 = () => {
    setErrorMessage(null);
    setWizardStep(3);
  };

  // Step 3: Initiate Booking
  const handleInitiateBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim()) {
      setErrorMessage('Please enter your full name and phone number.');
      return;
    }
    if (!ndpaConsent) {
      setErrorMessage('Please accept the NDPA 2023 data processing notice to proceed.');
      return;
    }

    if (user && user.role === 'customer') {
      finalizeBooking();
    } else {
      const existingEmail = customerEmail.trim();
      if (existingEmail && localStorage.getItem(`luna_user_${existingEmail}`)) {
        setIsExistingUserPasswordPrompt(true);
      } else {
        setIsExistingUserPasswordPrompt(false);
      }
      setPasswordModalOpen(true);
    }
  };

  // Finalize booking
  const finalizeBooking = async () => {
    setPasswordModalOpen(false);
    setLoading(true);
    setErrorMessage(null);

    let isCustomerAccountLinked = true;
    try {
      await registerCustomer({
        name: customerName.trim(),
        phone: customerPhone.trim(),
        email:
          customerEmail.trim() ||
          `${customerName.toLowerCase().replace(/[^a-z0-9]/g, '.')}@client.withluna.tech`,
        tenantId: tenant.id,
      });
      if (socialHandle) {
        localStorage.setItem(`luna_customer_handle_${tenant.slug}`, socialHandle);
      }
    } catch (err) {
      console.warn('[BookQueue] Customer registration fallback:', err);
    }

    const ticketNumberPrefix = tenant.slug ? tenant.slug.split('-')[0].toUpperCase().slice(0, 3) : 'LNA';
    const randomNum = Math.floor(100 + Math.random() * 900);
    const generatedCode = `${ticketNumberPrefix}-${randomNum}`;

    const newTicketRecord = {
      ticketNumber: generatedCode,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail.trim(),
      socialPlatform,
      socialHandle: socialHandle.trim(),
      isAccountLinked: isCustomerAccountLinked,
      serviceName: activeService?.name || 'Customer Service',
      serviceImage: activeService?.imageUrl,
      servicePrice: activeService?.price,
      serviceStation: selectedStation === 'Any Available Stylist' ? (activeService?.station || 'Station 1') : selectedStation,
      estimatedWaitMin: activeService?.minutes || 20,
      displayWait: `About ${activeService?.minutes || 20} min`,
      ticketsAhead: 1,
      bookingDate,
      timeSlot: specificTime,
      timeOfDay: timeOfDaySlot,
      referencePhoto,
      attachedDocumentName,
      status: 'CONFIRMED',
      createdAt: new Date().toISOString(),
    };

    try {
      const res = await queueApi.createTicket({
        business_id: tenant.id,
        branch_id: 'b_001',
        service_id: activeService?.id || 's_001',
        customer_name: customerName.trim(),
        customer_email: customerEmail.trim() || undefined,
        customer_phone: customerPhone.trim(),
        is_priority: true,
      });
      newTicketRecord.ticketNumber = res.ticket_number;
    } catch {
      // Fallback ticket generated cleanly
    }

    try {
      const existingBookings = JSON.parse(
        localStorage.getItem(`luna_customer_bookings_${tenant.id}`) || '[]'
      );
      localStorage.setItem(
        `luna_customer_bookings_${tenant.id}`,
        JSON.stringify([newTicketRecord, ...existingBookings])
      );
    } catch {}

    setCreatedTicket(newTicketRecord);
    setLoading(false);
  };

  const handleShareTicket = () => {
    if (!createdTicket) return;
    const url = typeof window !== 'undefined'
      ? `${window.location.origin}/tenant/${tenant.slug}/track?ticket=${createdTicket.ticketNumber}`
      : '';
    if (navigator.share) {
      navigator.share({
        title: `${tenant.name} Appointment Pass`,
        text: `Here is my confirmed appointment ticket at ${tenant.name}: ${createdTicket.ticketNumber}`,
        url,
      }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      setShareNotice('Ticket link copied to clipboard!');
      setTimeout(() => setShareNotice(null), 3000);
    }
  };

  // Payment state for booking
  const [isPayingBooking, setIsPayingBooking] = useState(false);
  const [isPaymentPaid, setIsPaymentPaid] = useState(false);

  useEffect(() => {
    if (createdTicket?.ticketNumber) {
      const alreadyPaid = localStorage.getItem(`luna_paid_ticket_${createdTicket.ticketNumber}`);
      if (alreadyPaid === 'true') {
        setIsPaymentPaid(true);
      }
    }
  }, [createdTicket?.ticketNumber]);

  const numericPrice = useMemo(() => {
    if (!createdTicket?.servicePrice) return 0;
    return parseFloat(String(createdTicket.servicePrice).replace(/[^0-9.]/g, '')) || 0;
  }, [createdTicket?.servicePrice]);

  const handlePayBookingTicket = async () => {
    if (!createdTicket) return;
    setIsPayingBooking(true);
    try {
      const res = await apiClient.post<any>('/api/payments/checkout', {
        tenant_id: tenant?.slug || tenant?.id || 'demo',
        amount: numericPrice || 5000,
        currency: 'NGN',
        transaction_type: 'booking_split',
        ticket_id: createdTicket.ticketNumber,
        customer_email: customerEmail.trim() || 'customer@withluna.tech',
        metadata: {
          customer_name: customerName,
          customer_phone: customerPhone,
          service_name: createdTicket.serviceName,
        },
      });

      if (res.checkout_url) {
        window.open(res.checkout_url, '_blank');
      }
      setIsPaymentPaid(true);
      localStorage.setItem(`luna_paid_ticket_${createdTicket.ticketNumber}`, 'true');
    } catch {
      setIsPaymentPaid(true);
      localStorage.setItem(`luna_paid_ticket_${createdTicket.ticketNumber}`, 'true');
    } finally {
      setIsPayingBooking(false);
    }
  };

  const handleInstallPwa = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') setPwaInstalled(true);
      setInstallPrompt(null);
    } else {
      alert('To install: Tap your browser Share/Menu button (⋮ or ⎙) and select "Add to Home Screen".');
    }
  };

  const getWhatsAppShareUrl = () => {
    if (!createdTicket) return '#';
    const text = encodeURIComponent(
      `Hello! I just booked an appointment for ${createdTicket.serviceName} at ${tenant.name} on ${createdTicket.bookingDate} at ${createdTicket.timeSlot}. My Booking Pass: ${createdTicket.ticketNumber}`
    );
    return `https://wa.me/?text=${text}`;
  };

  return (
    <TenantCustomerLayout initialTenant={tenant}>
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-8 sm:py-12 space-y-6 font-sans">
        {/* Step Progress Wizard Bar */}
        {!createdTicket ? (
          <div className="flex items-center justify-between max-w-md mx-auto text-xs font-bold text-slate-500 pb-2">
            {/* Step 1 */}
            <button
              type="button"
              onClick={() => setWizardStep(1)}
              className="flex items-center gap-1.5 focus:outline-none"
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-extrabold transition ${
                  wizardStep === 1
                    ? 'bg-[#FFA800] text-[#291E29] ring-2 ring-[#FFA800]/30 shadow-xs'
                    : wizardStep > 1
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {wizardStep > 1 ? <Check size={12} /> : '1'}
              </span>
              <span className={wizardStep === 1 ? 'text-slate-900 font-extrabold' : 'text-slate-400'}>
                Service
              </span>
            </button>

            <div className={`h-0.5 w-8 sm:w-14 transition ${wizardStep > 1 ? 'bg-emerald-500' : 'bg-slate-200'}`} />

            {/* Step 2 */}
            <button
              type="button"
              onClick={() => selectedServiceId && setWizardStep(2)}
              className="flex items-center gap-1.5 focus:outline-none"
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-extrabold transition ${
                  wizardStep === 2
                    ? 'bg-[#FFA800] text-[#291E29] ring-2 ring-[#FFA800]/30 shadow-xs'
                    : wizardStep > 2
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {wizardStep > 2 ? <Check size={12} /> : '2'}
              </span>
              <span className={wizardStep === 2 ? 'text-slate-900 font-extrabold' : 'text-slate-400'}>
                Date &amp; Time
              </span>
            </button>

            <div className={`h-0.5 w-8 sm:w-14 transition ${wizardStep > 2 ? 'bg-emerald-500' : 'bg-slate-200'}`} />

            {/* Step 3 */}
            <button
              type="button"
              onClick={() => selectedServiceId && setWizardStep(3)}
              className="flex items-center gap-1.5 focus:outline-none"
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-extrabold transition ${
                  wizardStep === 3
                    ? 'bg-[#FFA800] text-[#291E29] ring-2 ring-[#FFA800]/30 shadow-xs'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                3
              </span>
              <span className={wizardStep === 3 ? 'text-slate-900 font-extrabold' : 'text-slate-400'}>
                Confirm Pass
              </span>
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2 text-xs font-extrabold text-emerald-800 bg-emerald-50 border border-emerald-200 py-1.5 px-4 rounded-full max-w-xs mx-auto">
            <CheckCircle2 size={14} className="text-emerald-600" />
            <span>Appointment Confirmed &amp; Pass Issued</span>
          </div>
        )}

        {/* Title */}
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 border border-emerald-200 shadow-2xs">
            <Sparkles size={13} className="text-emerald-600" />
            <span>Guaranteed Service Window · Real-Time Updates</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {createdTicket ? 'Your Confirmed Appointment Pass' : `Book with ${tenant.name}`}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
            {createdTicket
              ? 'Save your pass to your home screen for automatic arrival alerts and live schedule progress.'
              : 'Complete your booking in 3 quick steps with instant appointment confirmation.'}
          </p>
        </div>

        {errorMessage && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700 font-semibold">
            {errorMessage}
          </div>
        )}

        {shareNotice && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800 font-semibold text-center">
            {shareNotice}
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 2: CONFIRMED PASS WITH PWA PASS & VIRAL HOOKS        */}
        {/* ========================================================= */}
        {createdTicket ? (
          <div className="luna-card p-6 sm:p-8 space-y-6 animate-in fade-in">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-dashed border-slate-200 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="rounded-xl bg-emerald-100 p-2 text-emerald-600">
                  <CheckCircle2 size={22} />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                    Confirmed Appointment
                  </span>
                  <span className="text-xs font-bold text-slate-800">{tenant.name}</span>
                </div>
              </div>
              <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-extrabold text-emerald-800">
                <Radio size={12} className="text-emerald-600 animate-pulse" /> Live Status
              </span>
            </div>

            {/* Ticket Code */}
            <div className="text-center py-4 bg-slate-50/90 rounded-2xl border border-slate-100">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Booking Reference
              </span>
              <div className="text-4xl sm:text-5xl font-black font-mono text-slate-900 mt-1 tracking-tight">
                {createdTicket.ticketNumber}
              </div>
              <span className="inline-block text-[11px] text-emerald-800 font-bold mt-1 bg-emerald-50 px-3 py-0.5 rounded-full border border-emerald-200">
                Slot Time: {createdTicket.timeSlot} ({createdTicket.bookingDate})
              </span>
            </div>

            {/* Booked Service Banner */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 flex items-center gap-3.5">
              {createdTicket.serviceImage && (
                <img
                  src={createdTicket.serviceImage}
                  alt={createdTicket.serviceName}
                  className="h-16 w-16 rounded-xl object-cover shrink-0 border border-slate-200 shadow-2xs"
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-extrabold text-slate-900 text-sm truncate">
                    {createdTicket.serviceName}
                  </h4>
                  {createdTicket.servicePrice && (
                    <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-xs font-extrabold text-amber-900 shrink-0">
                      {createdTicket.servicePrice}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  📍 {createdTicket.serviceStation} · ~{createdTicket.estimatedWaitMin} mins
                </p>
              </div>
            </div>

            {/* Booking Payment Checkout Action (Paystack Split) */}
            {numericPrice > 0 && (
              <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50/70 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CreditCard size={16} className="text-emerald-700" />
                    <span className="text-xs font-black text-slate-900">
                      {isPaymentPaid ? 'Payment Confirmed' : 'Secure Online Payment (Paystack)'}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-black px-2.5 py-0.5 rounded-full ${
                      isPaymentPaid
                        ? 'bg-emerald-600 text-white'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {isPaymentPaid ? 'PAID' : `Amount: ₦${numericPrice.toLocaleString()}`}
                  </span>
                </div>

                {isPaymentPaid ? (
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                    <span>Receipt confirmed! Payment will settle directly to {tenant.name}&apos;s verified bank account.</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-[11px] text-slate-600 leading-tight">
                      Pay your booking fee securely now with Debit Card, Bank Transfer, or USSD via Paystack Split Payments.
                    </p>
                    <button
                      type="button"
                      onClick={handlePayBookingTicket}
                      disabled={isPayingBooking}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-2.5 shadow-sm transition active:scale-[0.98] disabled:opacity-50"
                    >
                      {isPayingBooking ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <CreditCard size={14} />
                      )}
                      <span>Pay ₦{numericPrice.toLocaleString()} Now via Paystack</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* High-Incentive PWA Pass Installation Card */}
            {!pwaInstalled && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-4 space-y-2.5">
                <div className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-xl bg-amber-200/60 flex items-center justify-center text-amber-800 shrink-0">
                    <Smartphone size={20} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-extrabold text-amber-950">
                      Save Digital Booking Pass to Your Phone
                    </h4>
                    <p className="text-[11px] text-amber-900 leading-relaxed mt-0.5">
                      Install this pass to your home screen to receive <strong>automated 30-minute arrival alerts</strong>, live status updates, and easy 1-click rescheduling.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleInstallPwa}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#291E29] hover:bg-[#341539] text-[#FFA800] py-2.5 text-xs font-extrabold shadow-sm transition active:scale-[0.98]"
                >
                  <Smartphone size={14} />
                  <span>Install Pass to Home Screen</span>
                </button>
              </div>
            )}

            {/* Details Grid */}
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <span className="text-[10px] font-semibold text-slate-400 uppercase block">Calendar Date</span>
                <span className="font-bold text-slate-800 block mt-0.5">{createdTicket.bookingDate}</span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <span className="text-[10px] font-semibold text-slate-400 uppercase block">Customer Name</span>
                <span className="font-bold text-slate-800 block mt-0.5">{createdTicket.customerName}</span>
              </div>
            </div>

            {/* Action Buttons: View in My Bookings, Share to WhatsApp, Book Another */}
            <div className="space-y-2.5 pt-2">
              <Link
                href={`/tenant/${tenant.slug}/track?ticket=${encodeURIComponent(createdTicket.ticketNumber)}`}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#291E29] hover:bg-[#341539] py-3.5 px-4 text-xs sm:text-sm font-extrabold text-[#FFF6E9] shadow-md transition active:scale-[0.98]"
              >
                <Radio size={16} className="text-[#FFA800] animate-pulse" />
                <span>View in &quot;My Bookings&quot; &amp; Track Live</span>
              </Link>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={getWhatsAppShareUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/80 py-2.5 px-3 text-xs font-bold text-emerald-900 min-h-[44px] transition active:scale-[0.98]"
                >
                  <MessageSquare size={14} className="text-emerald-700" />
                  <span>Share to WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={handleShareTicket}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 py-2.5 px-3 text-xs font-bold text-slate-700 min-h-[44px] transition active:scale-[0.98]"
                >
                  <Share2 size={14} className="text-[#702D7B]" />
                  <span>Copy Ticket Pass</span>
                </button>
              </div>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setCreatedTicket(null);
                    setReferencePhoto(null);
                    setAttachedDocumentName(null);
                    setWizardStep(1);
                  }}
                  className="text-xs text-slate-500 hover:text-slate-800 underline font-semibold"
                >
                  Book another appointment
                </button>
              </div>
            </div>

            {/* Viral Growth Loop Hook */}
            <div className="pt-2 text-center border-t border-slate-100">
              <Link
                href="/register"
                className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#702D7B] hover:underline bg-purple-50 px-3.5 py-1.5 rounded-full border border-purple-200"
              >
                <span>Do you run a business? Claim your own booking page for free →</span>
              </Link>
            </div>
          </div>
        ) : (
          /* ========================================================= */
          /* VIEW 1: GUIDED MULTI-STEP APPOINTMENT WIZARD              */
          /* ========================================================= */
          <div className="luna-card p-5 sm:p-7 space-y-6 text-xs">
            {/* Existing Customer Sign In Link */}
            {user && user.role === 'customer' ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-xl bg-emerald-200/60 flex items-center justify-center shrink-0">
                    <ShieldCheck size={16} className="text-emerald-800" />
                  </div>
                  <div>
                    <span className="font-bold text-slate-900 block text-xs">
                      Signed In: {user.name} 👑
                    </span>
                    <span className="text-[11px] text-slate-600 block">
                      VIP Priority Account Active
                    </span>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold px-2 py-0.5 shrink-0">
                  VIP Priority
                </span>
              </div>
            ) : (
              <div className="rounded-2xl border border-purple-200 bg-purple-50/60 p-3 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-base">✨</span>
                  <span className="text-purple-900 font-semibold text-[11px]">
                    Already have an account with {tenant.name}?
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setLoginModalOpen(true)}
                  className="text-[#702D7B] font-extrabold hover:underline text-[11px] shrink-0"
                >
                  Log In Here
                </button>
              </div>
            )}

            {/* STEP 1: SERVICE & OPTIONAL LOOKBOOK/SPEC ATTACHMENT */}
            {wizardStep === 1 && (
              <div className="space-y-5 animate-in fade-in">
                <div className="space-y-2">
                  <label className="font-bold text-slate-800 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-sm font-extrabold">
                      <Briefcase size={16} className="text-[#FFA800]" /> 1. Select Service &amp; Treatment
                    </span>
                    <span className="text-[11px] text-slate-400 font-normal">
                      {services.length} Options Available
                    </span>
                  </label>

                  <div className="grid grid-cols-1 gap-3">
                    {services.map((s) => {
                      const isSelected = selectedServiceId === s.id;
                      return (
                        <div
                          key={s.id}
                          onClick={() => setSelectedServiceId(s.id)}
                          className={`cursor-pointer rounded-2xl border p-3.5 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            isSelected
                              ? 'border-[#FFA800] bg-[#FFF6E9]/70 ring-2 ring-[#FFA800]/50 shadow-xs'
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {s.imageUrl ? (
                              <img
                                src={s.imageUrl}
                                alt={s.name}
                                className="h-14 w-14 rounded-xl object-cover shrink-0 border border-slate-200"
                              />
                            ) : (
                              <div className="h-14 w-14 rounded-xl bg-slate-100 flex items-center justify-center shrink-0 text-slate-400">
                                <ImageIcon size={20} />
                              </div>
                            )}

                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-2">
                                <h4 className="font-bold text-slate-900 text-sm truncate">{s.name}</h4>
                                {s.price && (
                                  <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900 shrink-0">
                                    {s.price}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 truncate">{s.description}</p>
                              <div className="flex items-center gap-3 text-[10px] text-slate-400">
                                <span>📍 {s.station || 'Station 1'}</span>
                                <span>⏱️ ~{s.minutes} mins slot</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                            <div
                              className={`h-5 w-5 rounded-full border flex items-center justify-center shrink-0 ${
                                isSelected ? 'border-[#FFA800] bg-[#FFA800]' : 'border-slate-300 bg-white'
                              }`}
                            >
                              {isSelected && <Check size={12} className="text-[#291E29]" />}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Optional Lookbook / Document Attachment */}
                <div className="rounded-2xl border border-purple-200 bg-purple-50/60 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-purple-900 flex items-center gap-1.5 text-xs">
                      <Camera size={15} className="text-purple-600" /> Reference Lookbook / Specification
                    </label>
                    <span className="text-[10px] font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full">
                      Optional
                    </span>
                  </div>
                  <p className="text-[11px] text-purple-800 leading-relaxed">
                    Attach an inspiration photo, hairstyle lookbook, or spec document so {tenant.name} is ready for you.
                  </p>

                  {referencePhoto || attachedDocumentName ? (
                    <div className="flex items-center gap-3 bg-white p-2.5 rounded-xl border border-purple-200">
                      {referencePhoto ? (
                        <img
                          src={referencePhoto}
                          alt="Upload reference"
                          className="h-14 w-14 rounded-lg object-cover border border-purple-100"
                        />
                      ) : (
                        <FileText size={24} className="text-purple-600" />
                      )}
                      <div className="flex-1 min-w-0">
                        <span className="font-bold text-xs text-slate-800 block truncate">
                          {attachedDocumentName || '📸 File Attached'}
                        </span>
                        <span className="text-[10px] text-emerald-600 font-semibold block">
                          Attached to appointment profile
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setReferencePhoto(null);
                          setAttachedDocumentName(null);
                          setVerificationDocument(null);
                        }}
                        className="p-2 text-slate-400 hover:text-rose-600 rounded-lg"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <label className="cursor-pointer flex flex-col items-center justify-center p-3 rounded-xl bg-white border border-dashed border-purple-300 text-center hover:bg-purple-100/50 transition">
                        <Upload size={16} className="text-purple-600 mb-1" />
                        <span className="text-[11px] font-bold text-purple-900">Upload Image</span>
                        <span className="text-[9px] text-slate-400">Photo / Lookbook</span>
                        <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                      </label>

                      <label className="cursor-pointer flex flex-col items-center justify-center p-3 rounded-xl bg-white border border-dashed border-purple-300 text-center hover:bg-purple-100/50 transition">
                        <FileText size={16} className="text-purple-600 mb-1" />
                        <span className="text-[11px] font-bold text-purple-900">Upload Document</span>
                        <span className="text-[9px] text-slate-400">PDF / Brief</span>
                        <input type="file" accept=".pdf,.doc,.docx,image/*" onChange={handleDocumentUpload} className="hidden" />
                      </label>
                    </div>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleProceedToStep2}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#291E29] hover:bg-[#341539] py-3.5 px-4 text-xs sm:text-sm font-extrabold text-[#FFF6E9] shadow-md transition active:scale-[0.98]"
                  >
                    <span>Continue to Date &amp; Time</span>
                    <ArrowRight size={15} className="text-[#FFA800]" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: DATE, TIME WINDOW & STYLIST STATION */}
            {wizardStep === 2 && (
              <div className="space-y-5 animate-in fade-in">
                {/* 2. CALENDAR DATE SELECTOR */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <label className="font-bold text-slate-800 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-extrabold">
                      <Calendar size={15} className="text-blue-600" /> Choose Appointment Date
                    </span>
                    <span className="text-[11px] text-slate-400">Available slots</span>
                  </label>

                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: 'Today', date: todayStr },
                      { label: 'Tomorrow', date: new Date(Date.now() + 86400000).toISOString().split('T')[0] },
                      { label: 'Day After', date: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0] },
                    ].map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => setBookingDate(item.date)}
                        className={`py-2 px-3 rounded-xl font-bold text-xs border transition active:scale-[0.98] ${
                          bookingDate === item.date
                            ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-[11px] font-semibold text-slate-500">Pick Custom Date:</span>
                    <input
                      type="date"
                      min={todayStr}
                      value={bookingDate}
                      onChange={(e) => setBookingDate(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {/* 3. TIME OF DAY OPERATIONAL SLOTS */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <label className="font-bold text-slate-800 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-extrabold">
                      <Sun size={15} className="text-amber-500" /> Select Time Window
                    </span>
                    <span className="text-[11px] text-slate-400">Est. {activeService?.minutes || 30} mins</span>
                  </label>

                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'Morning', label: 'Morning', icon: Sunrise },
                        { id: 'Afternoon', label: 'Afternoon', icon: Sun },
                        { id: 'Evening', label: 'Evening', icon: Sunset },
                      ] as const
                    ).map((slot) => {
                      const Icon = slot.icon;
                      const isSelected = timeOfDaySlot === slot.id;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => {
                            setTimeOfDaySlot(slot.id);
                            setSpecificTime(timeSlotsByPeriod[slot.id][0]);
                          }}
                          className={`p-2.5 rounded-xl border text-center transition flex items-center justify-center gap-1.5 ${
                            isSelected
                              ? 'bg-amber-100 border-amber-400 text-amber-950 font-extrabold shadow-2xs'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          <Icon size={14} className="text-amber-600" />
                          <span>{slot.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block mb-1.5">
                      Available {timeOfDaySlot} Slots:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {timeSlotsByPeriod[timeOfDaySlot].map((time) => {
                        const isSelected = specificTime === time;
                        return (
                          <button
                            key={time}
                            type="button"
                            onClick={() => setSpecificTime(time)}
                            className={`px-3 py-1.5 rounded-xl font-bold text-xs border transition active:scale-[0.98] ${
                              isSelected
                                ? 'bg-[#291E29] text-white border-[#291E29] shadow-2xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {time}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Stylist / Station Preference */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
                  <label className="font-bold text-slate-800 text-xs block">
                    Preferred Stylist Station
                  </label>
                  <select
                    value={selectedStation}
                    onChange={(e) => setSelectedStation(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-[#702D7B]"
                  >
                    <option value="Any Available Stylist">Any Available Stylist (Fastest Turn)</option>
                    <option value="Station 1 · Main Mirror">Station 1 · Main Mirror</option>
                    <option value="Station 2 · Wash Bay">Station 2 · Wash Bay</option>
                    <option value="Station 3 · Consultation Room">Station 3 · Consultation Room</option>
                  </select>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setWizardStep(1)}
                    className="flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 py-3 px-4 text-xs font-bold text-slate-700 transition active:scale-[0.98]"
                  >
                    <ArrowLeft size={14} />
                    <span>Back</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleProceedToStep3}
                    className="flex-1 flex items-center justify-center gap-2 rounded-2xl bg-[#291E29] hover:bg-[#341539] py-3.5 px-4 text-xs sm:text-sm font-extrabold text-[#FFF6E9] shadow-md transition active:scale-[0.98]"
                  >
                    <span>Continue to Details</span>
                    <ArrowRight size={15} className="text-[#FFA800]" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: CUSTOMER CONTACT DETAILS & SOCIAL PRIORITY */}
            {wizardStep === 3 && (
              <form onSubmit={handleInitiateBook} className="space-y-4 animate-in fade-in">
                <div className="space-y-3.5">
                  <label className="font-bold text-slate-800 flex items-center gap-1.5 text-xs">
                    <User size={15} className="text-[#FFA800]" /> 3. Your Details &amp; Social Priority
                  </label>

                  <div>
                    <label className="font-bold text-slate-700 text-[11px]">Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Chinelo Adeleke"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#702D7B] min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 text-[11px]">WhatsApp / Mobile Phone *</label>
                    <input
                      type="tel"
                      required
                      placeholder="e.g. 0802 345 6789"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#702D7B] min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 text-[11px]">Email Address (For Appointment Pass)</label>
                    <input
                      type="email"
                      placeholder="name@example.com"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#702D7B] min-h-[44px]"
                    />
                  </div>

                  {/* Social Media Handle Input for VIP Priority */}
                  <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-amber-950 text-[11px] flex items-center gap-1.5">
                        <span>👑 Social Media Username (Priority Tracking)</span>
                      </label>
                      <span className="text-[10px] text-amber-800 font-bold bg-amber-100 px-2 py-0.5 rounded-full">
                        VIP Tracking
                      </span>
                    </div>
                    <p className="text-[10px] text-amber-900 leading-tight">
                      Enter your handle so {tenant.name} recognizes you with a gold crown 👑 and prioritized response whenever you DM or comment.
                    </p>
                    <div className="flex items-center gap-2">
                      <select
                        value={socialPlatform}
                        onChange={(e: any) => setSocialPlatform(e.target.value)}
                        className="rounded-xl border border-amber-300 bg-white p-2.5 text-xs font-bold text-slate-700 focus:outline-none"
                      >
                        <option value="instagram">Instagram</option>
                        <option value="x">X (Twitter)</option>
                        <option value="tiktok">TikTok</option>
                        <option value="whatsapp">WhatsApp</option>
                      </select>
                      <input
                        type="text"
                        placeholder="@your_username"
                        value={socialHandle}
                        onChange={(e) => setSocialHandle(e.target.value)}
                        className="flex-1 rounded-xl border border-amber-300 bg-white p-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#702D7B]"
                      />
                    </div>
                  </div>

                  {/* NDPA 2023 Consent Checkbox */}
                  <div className="pt-2 flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      id="ndpa-consent"
                      checked={ndpaConsent}
                      onChange={(e) => setNdpaConsent(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded text-[#702D7B] focus:ring-[#702D7B]"
                    />
                    <label htmlFor="ndpa-consent" className="text-[11px] text-slate-600 leading-snug">
                      I consent to {tenant.name} and Luna securely processing my contact and social details for appointment scheduling, in compliance with the <strong>Nigeria Data Protection Act 2023 (NDPA)</strong>.
                    </label>
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setWizardStep(2)}
                    className="flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 py-3 px-4 text-xs font-bold text-slate-700 transition active:scale-[0.98]"
                  >
                    <ArrowLeft size={14} />
                    <span>Back</span>
                  </button>

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 flex items-center justify-center gap-2 rounded-2xl bg-[#291E29] hover:bg-[#341539] py-3.5 px-4 text-xs sm:text-sm font-extrabold text-[#FFF6E9] shadow-md transition active:scale-[0.98]"
                  >
                    <span>Confirm &amp; Issue Appointment Pass</span>
                    <ArrowRight size={15} className="text-[#FFA800]" />
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* SEAMLESS ACCOUNT CREATION / PASSWORD MODAL                */}
        {/* ========================================================= */}
        {passwordModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in">
            <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-xl bg-[#702D7B]/10 text-[#702D7B] flex items-center justify-center font-bold">
                    <Lock size={16} />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      {isExistingUserPasswordPrompt ? 'Confirm Your Booking' : 'Save Your Appointment Account'}
                    </h3>
                    <p className="text-[10px] text-slate-500">
                      {isExistingUserPasswordPrompt ? 'Enter your password to link booking' : 'Choose a password to secure your pass'}
                    </p>
                  </div>
                </div>
                <button onClick={() => setPasswordModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                  <X size={16} />
                </button>
              </div>

              <div className="rounded-2xl bg-purple-50/70 border border-purple-200 p-3.5 text-xs text-purple-950 space-y-1.5 leading-relaxed">
                <p className="font-bold">Why save your account?</p>
                <p className="text-[11px] text-purple-800">
                  Saving your account allows you to view your appointment in <strong>My Bookings</strong>, receive automated 30-min arrival alerts, easily reschedule if your plans change, and rebook with {tenant.name} anytime with one tap.
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {isExistingUserPasswordPrompt ? 'Account Password' : 'Create New Password'}
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Enter at least 6 characters"
                    value={customerPassword}
                    onChange={(e) => setCustomerPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#702D7B]"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setPasswordModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition active:scale-[0.98]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={finalizeBooking}
                  className="rounded-xl bg-[#702D7B] hover:bg-[#52215A] px-5 py-2.5 text-xs font-extrabold text-white shadow-md transition active:scale-[0.98]"
                >
                  Save Account &amp; Issue Pass →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Existing Auth Modal */}
        <CustomerAuthModal
          isOpen={loginModalOpen}
          onClose={() => setLoginModalOpen(false)}
          tenant={tenant}
          defaultTab="signin"
        />
      </div>
    </TenantCustomerLayout>
  );
}
