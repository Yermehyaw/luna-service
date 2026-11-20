'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { TenantStaffLayout } from '../../../../../components/layouts/TenantStaffLayout';
import { useTenant } from '../../../../../lib/tenant-context';
import { useAuth } from '../../../../../lib/auth';
import { generateAiContent } from '../../../../../lib/ai-service';
import { getTenantServices } from '../../../../../mock/services';
import { apiClient } from '../../../../../lib/api-client';
import {
  MessageSquare,
  Search,
  Filter,
  Sparkles,
  Send,
  Clock,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  UserCheck,
  ChevronDown,
  Calendar,
  Lightbulb,
  BarChart3,
  ExternalLink,
  Plus,
  RefreshCw,
  Share2,
  Ticket,
  Instagram,
  Twitter,
  Facebook,
  Linkedin,
  Radio,
  FileCheck2,
  Check,
  Bell,
  ArrowUpRight,
  TrendingUp,
  Smile,
  Meh,
  Frown,
  ArrowLeft,
  Copy,
  Lock,
  CreditCard,
  Loader2,
  Zap,
  Globe,
  ShieldAlert,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Edit3,
  Smartphone,
  Image as ImageIcon,
} from 'lucide-react';

export type ChannelPlatform =
  | 'instagram'
  | 'x'
  | 'facebook'
  | 'linkedin'
  | 'tiktok'
  | 'whatsapp';

const AVAILABLE_PLATFORMS: {
  id: ChannelPlatform;
  name: string;
  icon: string;
  bg: string;
  text: string;
  border: string;
}[] = [
  { id: 'instagram', name: 'Instagram', icon: '📸', bg: 'bg-pink-50', text: 'text-pink-700', border: 'border-pink-300' },
  { id: 'x', name: 'X / Twitter', icon: '𝕏', bg: 'bg-slate-100', text: 'text-slate-900', border: 'border-slate-300' },
  { id: 'tiktok', name: 'TikTok', icon: '🎵', bg: 'bg-cyan-50', text: 'text-cyan-800', border: 'border-cyan-300' },
  { id: 'whatsapp', name: 'WhatsApp', icon: '💬', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-300' },
  { id: 'facebook', name: 'Facebook', icon: '👥', bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-300' },
  { id: 'linkedin', name: 'LinkedIn', icon: '💼', bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-300' },
];

export type SentimentType = 'negative' | 'neutral' | 'positive';
export type ConversationStatus = 'open' | 'urgent' | 'resolved';
export type ConversationKind = 'all' | 'dm' | 'comment' | 'mention';

export interface SocialMessage {
  id: string;
  sender: 'customer' | 'staff' | 'ai';
  authorName: string;
  text: string;
  timestamp: string;
}

export interface SocialConversation {
  id: string;
  platform: ChannelPlatform;
  kind: 'dm' | 'comment' | 'mention';
  canReply?: boolean;
  replyRestrictionReason?: string;
  isLoyalty?: boolean;
  authorName: string;
  authorHandle: string;
  avatarColor: string;
  initialTime: string;
  date: string;
  preview: string;
  sentiment: SentimentType;
  category: string;
  urgent: boolean;
  status: ConversationStatus;
  assignee: string;
  messages: SocialMessage[];
}

type ScheduledSocialPost = {
  id: string;
  text: string;
  mediaName: string;
  mediaUrl: string;
  handles: string[];
  scheduledAt: string;
  status: 'scheduled' | 'posted';
};

export default function SocialStudioPage() {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const tenantServices = getTenantServices(tenant.id);

  // Navigation tab inside Social Studio
  const [activeTab, setActiveTab] = useState<'inbox' | 'calendar' | 'ideas' | 'analytics'>('inbox');
  const [mobileView, setMobileView] = useState<'list' | 'detail'>('list');

  // Inbox filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'urgent' | 'resolved'>('all');
  const [channelFilter, setChannelFilter] = useState<'all' | ChannelPlatform>('all');
  const [kindFilter, setKindFilter] = useState<ConversationKind>('all');

  // Gating & Trial & Social Credits
  const [trialStarted, setTrialStarted] = useState(false);
  const [credits, setCredits] = useState(50);
  const isFreePlan = !tenant.plan || tenant.plan === 'free' || tenant.plan === 'free_subdomain';

  // State: Bio link nudge & refresh
  const [bioCopied, setBioCopied] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // State: "Pay in the Conversation" / Send Booking Ticket & Payment Link Modal
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [selectedTicketServiceId, setSelectedTicketServiceId] = useState('');
  const [payInConvMode, setPayInConvMode] = useState<'direct_payment' | 'pass'>('direct_payment');
  const [paymentRequestAmount, setPaymentRequestAmount] = useState('15000');
  const [paymentRequestService, setPaymentRequestService] = useState('VIP Bridal Package Deposit');
  const [isGeneratingPaymentLink, setIsGeneratingPaymentLink] = useState(false);

  // State: Connected Platform Accounts
  const [connectAccountModalOpen, setConnectAccountModalOpen] = useState(false);
  const [connectedPlatforms, setConnectedPlatforms] = useState<Record<string, string>>({
    instagram: '@folashair_studio',
    whatsapp: '+234 809 445 5667',
  });
  const [newPlatformToConnect, setNewPlatformToConnect] = useState<ChannelPlatform>('x');
  const [newPlatformUsername, setNewPlatformUsername] = useState('');

  // State: PAYG top-up modal
  const [paygModalOpen, setPaygModalOpen] = useState(false);
  const [cardModalOpen, setCardModalOpen] = useState(false);

  // Scheduled Posts
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledSocialPost[]>([]);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [postEditorOpen, setPostEditorOpen] = useState(false);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [postText, setPostText] = useState('');
  const [postHandles, setPostHandles] = useState<string[]>([]);
  const [postDate, setPostDate] = useState('');
  const [postTime, setPostTime] = useState('09:00');
  const [postMediaName, setPostMediaName] = useState('');
  const [postMediaUrl, setPostMediaUrl] = useState('');
  const [postSaving, setPostSaving] = useState(false);
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [dayModalOpen, setDayModalOpen] = useState(false);

  const handleOpenDateModal = (dateStr: string) => {
    setSelectedCalendarDate(dateStr);
    setPostDate(dateStr);
    setEditingPostId(null);
    setPostText('');
    setPostHandles(['instagram', 'whatsapp']);
    setPostTime('10:00');
    setPostMediaUrl('');
    setPostMediaName('');
    setDayModalOpen(true);
  };

  const handleEditScheduledPost = (post: ScheduledSocialPost) => {
    setEditingPostId(post.id);
    setPostText(post.text);
    setPostHandles(post.handles.length > 0 ? post.handles : ['instagram']);
    setPostDate(post.scheduledAt.split('T')[0] || selectedCalendarDate);
    setPostTime(post.scheduledAt.split('T')[1] || '10:00');
    setPostMediaUrl(post.mediaUrl || '');
    setPostMediaName(post.mediaName || '');
  };

  const handleSaveScheduledPost = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!postText.trim()) {
      alert('Please enter a caption or message for the post.');
      return;
    }
    if (postHandles.length === 0) {
      alert('Please choose at least one social media platform.');
      return;
    }

    const targetDate = postDate || selectedCalendarDate || new Date().toISOString().slice(0, 10);
    const targetScheduledAt = `${targetDate}T${postTime || '10:00'}`;

    let updated: ScheduledSocialPost[];
    if (editingPostId) {
      updated = scheduledPosts.map((p) =>
        p.id === editingPostId
          ? {
              ...p,
              text: postText.trim(),
              handles: postHandles,
              scheduledAt: targetScheduledAt,
              mediaUrl: postMediaUrl,
              mediaName: postMediaName,
            }
          : p
      );
      setActionNotice('Scheduled post updated successfully.');
    } else {
      const newPost: ScheduledSocialPost = {
        id: `post_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        text: postText.trim(),
        handles: postHandles,
        scheduledAt: targetScheduledAt,
        mediaUrl: postMediaUrl,
        mediaName: postMediaName,
        status: 'scheduled',
      };
      updated = [...scheduledPosts, newPost];
      setActionNotice(`Reminder scheduled for ${targetDate} at ${postTime}!`);
    }

    setScheduledPosts(updated);
    try {
      localStorage.setItem(`luna_scheduled_posts_${tenant.slug}`, JSON.stringify(updated));
    } catch {}

    setEditingPostId(null);
    setPostText('');
    setPostMediaUrl('');
    setPostMediaName('');
    setTimeout(() => setActionNotice(null), 3000);
  };

  const handleDeleteScheduledPost = (postId: string) => {
    if (!confirm('Are you sure you want to delete this scheduled post?')) return;
    const updated = scheduledPosts.filter((p) => p.id !== postId);
    setScheduledPosts(updated);
    try {
      localStorage.setItem(`luna_scheduled_posts_${tenant.slug}`, JSON.stringify(updated));
    } catch {}
    if (editingPostId === postId) {
      setEditingPostId(null);
      setPostText('');
      setPostMediaUrl('');
      setPostMediaName('');
    }
    setActionNotice('Post removed from calendar.');
    setTimeout(() => setActionNotice(null), 2500);
  };

  const handleMediaUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPostMediaName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setPostMediaUrl(String(reader.result));
    };
    reader.readAsDataURL(file);
  };

  const togglePlatformHandle = (platId: string) => {
    setPostHandles((prev) =>
      prev.includes(platId) ? prev.filter((p) => p !== platId) : [...prev, platId]
    );
  };

  // Conversation Threads with Loyalty VIPs and Mentions Policy Restrictions
  const [conversations, setConversations] = useState<SocialConversation[]>([
    {
      id: 'conv-01',
      platform: 'instagram',
      kind: 'dm',
      canReply: true,
      isLoyalty: true,
      authorName: 'Amara Kalu',
      authorHandle: '@amara_kalu',
      avatarColor: '#E1306C',
      initialTime: '15m ago',
      date: 'Today, 10:45',
      preview: 'Hi! Can I add a hydration treatment to my silk press booking for today?',
      sentiment: 'positive',
      category: 'Booking · add-on service',
      urgent: false,
      status: 'open',
      assignee: 'Business Owner',
      messages: [
        {
          id: 'm-1',
          sender: 'customer',
          authorName: 'Amara Kalu',
          text: 'Hi! Can I add a hydration treatment to my silk press booking for today?',
          timestamp: '15m ago',
        },
      ],
    },
    {
      id: 'conv-02',
      platform: 'instagram',
      kind: 'mention',
      canReply: false,
      replyRestrictionReason: 'Mentions cannot be replied to due to strict social media API usage policies.',
      isLoyalty: false,
      authorName: 'chioma.styles',
      authorHandle: '@chioma.styles',
      avatarColor: '#E1306C',
      initialTime: '45m ago',
      date: 'Today, 10:15',
      preview: 'Obsessed with my new knotless braids from @folashair_studio! Best salon in Lagos 🔥✨',
      sentiment: 'positive',
      category: 'Mention · shoutout',
      urgent: false,
      status: 'open',
      assignee: 'Unassigned',
      messages: [
        {
          id: 'm-2',
          sender: 'customer',
          authorName: 'chioma.styles',
          text: 'Obsessed with my new knotless braids from @folashair_studio! Best salon in Lagos 🔥✨ Check them out girls!',
          timestamp: '45m ago',
        },
      ],
    },
    {
      id: 'conv-03',
      platform: 'x',
      kind: 'mention',
      canReply: false,
      replyRestrictionReason: 'Mentions cannot be replied to due to strict social media API usage policies.',
      isLoyalty: false,
      authorName: 'Daniel O.',
      authorHandle: '@daniel_o',
      avatarColor: '#1DA1F2',
      initialTime: '2h ago',
      date: 'Today, 08:30',
      preview: 'Does anyone know if @folashair_studio has open appointments this afternoon??',
      sentiment: 'neutral',
      category: 'Mention · inquiry',
      urgent: false,
      status: 'open',
      assignee: 'Unassigned',
      messages: [
        {
          id: 'm-3',
          sender: 'customer',
          authorName: 'Daniel O.',
          text: 'Does anyone know if @folashair_studio has open appointments this afternoon?? Need a wash and re-twist urgently.',
          timestamp: '2h ago',
        },
      ],
    },
    {
      id: 'conv-04',
      platform: 'whatsapp',
      kind: 'dm',
      canReply: true,
      isLoyalty: true,
      authorName: 'Funke Adeleke',
      authorHandle: '+234 802 998 7711',
      avatarColor: '#25D366',
      initialTime: '1h ago',
      date: 'Today, 09:30',
      preview: 'Good morning! Just confirming my 11:30 appointment. Can I send a reference picture?',
      sentiment: 'positive',
      category: 'Booking · lookbook upload',
      urgent: false,
      status: 'open',
      assignee: 'Blessing (Lead)',
      messages: [
        {
          id: 'm-4',
          sender: 'customer',
          authorName: 'Funke Adeleke',
          text: 'Good morning! Just confirming my 11:30 appointment. Can I send a reference picture?',
          timestamp: '1h ago',
        },
      ],
    },
    {
      id: 'conv-05',
      platform: 'facebook',
      kind: 'comment',
      canReply: true,
      isLoyalty: false,
      authorName: 'Musa Ibrahim',
      authorHandle: 'Musa Ibrahim',
      avatarColor: '#1877F2',
      initialTime: '4h ago',
      date: 'Today, 06:20',
      preview: 'How much is the VIP bridal package and do you take card payment at the studio?',
      sentiment: 'neutral',
      category: 'Comment · pricing',
      urgent: false,
      status: 'open',
      assignee: 'Unassigned',
      messages: [
        {
          id: 'm-5',
          sender: 'customer',
          authorName: 'Musa Ibrahim',
          text: 'How much is the VIP bridal package and do you take card payment at the studio?',
          timestamp: '4h ago',
        },
      ],
    },
    {
      id: 'conv-06',
      platform: 'tiktok',
      kind: 'comment',
      canReply: true,
      isLoyalty: true,
      authorName: 'Dele B.',
      authorHandle: '@dele_b',
      avatarColor: '#000000',
      initialTime: '1d ago',
      date: 'Yesterday, 14:05',
      preview: 'Walked in with zero waiting! Smooth booking link in bio 🔥',
      sentiment: 'positive',
      category: 'Comment · review',
      urgent: false,
      status: 'resolved',
      assignee: 'Business Owner',
      messages: [
        {
          id: 'm-6',
          sender: 'customer',
          authorName: 'Dele B.',
          text: 'Walked in with zero waiting! Smooth booking link in bio 🔥',
          timestamp: '1d ago',
        },
      ],
    },
  ]);

  // Selected conversation
  const [selectedId, setSelectedId] = useState<string>('conv-01');
  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === selectedId) || conversations[0],
    [conversations, selectedId]
  );

  // Reply state
  const [replyText, setReplyText] = useState('');
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  useEffect(() => {
    try {
      const trial = localStorage.getItem(`luna_inbox_trial_${tenant.slug}`);
      setTrialStarted(Boolean(trial && Date.now() - Number(trial) < 7 * 86400000));
      const month = new Date().toISOString().slice(0, 7);
      setCredits(Number(localStorage.getItem(`luna_credits_${tenant.slug}_${month}`) ?? 50));
      const existing = JSON.parse(localStorage.getItem(`luna_scheduled_posts_${tenant.slug}`) || '[]');
      if (existing.length === 0) {
        const today = new Date();
        const y = today.getFullYear();
        const m = String(today.getMonth() + 1).padStart(2, '0');
        const seedPosts: ScheduledSocialPost[] = [
          {
            id: 'seed-01',
            text: `✨ Weekend styling chairs are filling fast! Skip the line and reserve your exact slot from our bio link: withluna.tech/@${tenant.slug}`,
            mediaName: 'weekend-special.jpg',
            mediaUrl: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=500&auto=format&fit=crop&q=60',
            handles: ['instagram', 'whatsapp'],
            scheduledAt: `${y}-${m}-15T11:00`,
            status: 'scheduled',
          },
          {
            id: 'seed-02',
            text: `Did you know our PWA alerts you 30 mins before your appointment? Zero waiting room delays. 👑`,
            mediaName: '',
            mediaUrl: '',
            handles: ['instagram', 'tiktok', 'x'],
            scheduledAt: `${y}-${m}-18T15:30`,
            status: 'scheduled',
          },
          {
            id: 'seed-03',
            text: `Drop your Instagram or TikTok handle when booking to get gold crown VIP priority across all appointments! 🌟`,
            mediaName: '',
            mediaUrl: '',
            handles: ['instagram', 'whatsapp', 'facebook'],
            scheduledAt: `${y}-${m}-22T10:00`,
            status: 'scheduled',
          },
        ];
        setScheduledPosts(seedPosts);
        localStorage.setItem(`luna_scheduled_posts_${tenant.slug}`, JSON.stringify(seedPosts));
      } else {
        setScheduledPosts(existing);
      }
    } catch {}
  }, [tenant.slug]);

  const useCredit = () => {
    if (credits < 1) {
      setActionNotice('No social credits remain this month. Top up 100 credits for ₦1,000!');
      setPaygModalOpen(true);
      return false;
    }
    const next = credits - 1;
    setCredits(next);
    try {
      localStorage.setItem(`luna_credits_${tenant.slug}_${new Date().toISOString().slice(0, 7)}`, String(next));
    } catch {}
    return true;
  };

  // Filtered conversation list
  const filteredConversations = useMemo(() => {
    return conversations.filter((c) => {
      // Kind filter (All, DMs, Comments, Mentions)
      if (kindFilter !== 'all' && c.kind !== kindFilter) return false;

      // Status filter
      if (statusFilter === 'open' && c.status !== 'open') return false;
      if (statusFilter === 'urgent' && !c.urgent) return false;
      if (statusFilter === 'resolved' && c.status !== 'resolved') return false;

      // Channel filter
      if (channelFilter !== 'all' && c.platform !== channelFilter) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = c.authorName.toLowerCase().includes(q);
        const matchesHandle = c.authorHandle.toLowerCase().includes(q);
        const matchesPreview = c.preview.toLowerCase().includes(q);
        if (!matchesName && !matchesHandle && !matchesPreview) return false;
      }

      return true;
    });
  }, [conversations, kindFilter, statusFilter, channelFilter, searchQuery]);

  // Copy Bio Link
  const handleCopyBioLink = () => {
    const bioUrl = `https://${tenant.slug}.withluna.tech`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(bioUrl);
      setBioCopied(true);
      setTimeout(() => setBioCopied(false), 2500);
    }
  };

  // Manual DM Refresh
  const handleManualRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      setActionNotice('Unified Inbox refreshed! All DMs, comments, and mentions are up to date.');
      setTimeout(() => setActionNotice(null), 3000);
    }, 700);
  };

  // AI draft generator
  const handleDraftWithAi = async (customInstruction?: string) => {
    if (!activeConversation) return;
    if (!useCredit()) return;
    setIsGeneratingAi(true);
    try {
      const prompt = `You are the lead customer support specialist at ${tenant.name} (${tenant.industry}).
Draft an empathetic, prompt, brand-aligned response to this customer:
Customer handle: ${activeConversation.authorHandle}
Message: "${activeConversation.preview}"
${customInstruction ? `Special Instruction: ${customInstruction}` : 'Keep the reply under 3 sentences. Provide a clear solution or immediate booking link.'}`;

      const aiReply = await generateAiContent({
        prompt,
        context: `Tenant: ${tenant.name}, Category: ${tenant.industry}`,
      });

      if (aiReply && aiReply.trim()) {
        setReplyText(aiReply.trim());
      } else {
        setReplyText(
          `Hi ${activeConversation.authorHandle}! Thank you for reaching out to ${tenant.name}. We have prioritized your request and would love to accommodate you right away! ✨`
        );
      }
    } catch {
      setReplyText(
        `Hi ${activeConversation.authorHandle}! Thank you for messaging ${tenant.name}. Our team has marked your inquiry for priority attention and will assist you immediately!`
      );
    } finally {
      setIsGeneratingAi(false);
    }
  };

  // "Pay in the Conversation" / Generate Secure Split Payment Link
  const handleSendPaymentRequestInConversation = async () => {
    if (!activeConversation) return;
    setIsGeneratingPaymentLink(true);
    const amountNum = parseFloat(paymentRequestAmount.replace(/[^0-9.]/g, '')) || 5000;
    const targetSlug = tenant?.slug || tenant?.id || 'demo';
    const cleanHandle = activeConversation.authorHandle.replace(/^@/, '');

    try {
      const res = await apiClient.post<any>('/api/payments/checkout', {
        tenant_id: targetSlug,
        amount: amountNum,
        currency: 'NGN',
        transaction_type: 'booking_split',
        customer_email: `${cleanHandle}@customer.withluna.tech`,
        metadata: {
          in_conversation: true,
          conversation_id: activeConversation.id,
          author_handle: activeConversation.authorHandle,
          service_description: paymentRequestService.trim() || 'Custom Order Deposit',
        },
      });

      const checkoutUrl = res.checkout_url || `https://${targetSlug}.withluna.tech/book-queue`;
      const paymentMsg = `💳 Payment Request from ${tenant.name}\n\nService: ${paymentRequestService.trim() || 'Custom Order'}\nAmount: ₦${amountNum.toLocaleString()}\n\n👉 Tap here to complete secure checkout via Paystack / Card: ${checkoutUrl}`;
      setReplyText(paymentMsg);
      setTicketModalOpen(false);
    } catch {
      const fallbackUrl = `https://${targetSlug}.withluna.tech/book-queue`;
      const paymentMsg = `💳 Payment Request from ${tenant.name}\n\nService: ${paymentRequestService.trim() || 'Custom Order'}\nAmount: ₦${amountNum.toLocaleString()}\n\n👉 Tap here to complete secure checkout via Paystack / Card: ${fallbackUrl}`;
      setReplyText(paymentMsg);
      setTicketModalOpen(false);
    } finally {
      setIsGeneratingPaymentLink(false);
    }
  };

  // "Pay in the Conversation" / Send Booking Ticket
  const handleSendBookingTicketInConversation = () => {
    if (!activeConversation) return;
    const selectedSvc = tenantServices.find((s) => s.id === selectedTicketServiceId) || tenantServices[0];
    const bookingUrl = `https://${tenant.slug}.withluna.tech/book-queue?service=${selectedSvc?.id || 'all'}&handle=${encodeURIComponent(
      activeConversation.authorHandle
    )}&platform=${activeConversation.platform}`;

    const ticketMsg = `🎟️ Here is your priority appointment pass for ${selectedSvc?.name || 'our services'}! Tap here to select your time slot and finalize your booking: ${bookingUrl}`;
    setReplyText(ticketMsg);
    setTicketModalOpen(false);
  };

  // Send reply
  const handleSendMessage = () => {
    if (!replyText.trim() || !activeConversation) return;
    if (!useCredit()) return;

    const newMsg: SocialMessage = {
      id: `m-${Date.now()}`,
      sender: 'staff',
      authorName: user?.name || 'Business Staff',
      text: replyText.trim(),
      timestamp: 'Just now',
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              status: 'resolved',
              messages: [...c.messages, newMsg],
            }
          : c
      )
    );

    setReplyText('');
    setActionNotice('Message dispatched to customer!');
    setTimeout(() => setActionNotice(null), 3000);
  };

  // Connect new account per platform
  const handleConnectAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlatformUsername.trim()) return;
    setConnectedPlatforms((prev) => ({
      ...prev,
      [newPlatformToConnect]: newPlatformUsername.trim().startsWith('@')
        ? newPlatformUsername.trim()
        : `@${newPlatformUsername.trim()}`,
    }));
    setConnectAccountModalOpen(false);
    setNewPlatformUsername('');
    setActionNotice(`Connected 1 account for ${newPlatformToConnect.toUpperCase()}!`);
    setTimeout(() => setActionNotice(null), 3500);
  };

  const getPlatformIcon = (platform: ChannelPlatform) => {
    switch (platform) {
      case 'instagram':
        return <Instagram className="h-4 w-4 text-pink-600" />;
      case 'x':
        return <Twitter className="h-4 w-4 text-sky-500" />;
      case 'facebook':
        return <Facebook className="h-4 w-4 text-blue-600" />;
      case 'linkedin':
        return <Linkedin className="h-4 w-4 text-blue-700" />;
      case 'tiktok':
        return <span className="text-[10px] font-black text-slate-900 leading-none">TT</span>;
      case 'whatsapp':
        return <span className="text-[10px] font-black text-emerald-600 leading-none">WA</span>;
    }
  };

  // Calendar grid calculations
  const calYear = calendarMonth.getFullYear();
  const calMonth = calendarMonth.getMonth();
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const firstDayIndex = (new Date(calYear, calMonth, 1).getDay() + 6) % 7;
  const daysInCurrentMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(calYear, calMonth, 0).getDate();

  const prevMonthCells = Array.from({ length: firstDayIndex }, (_, i) => {
    const day = daysInPrevMonth - firstDayIndex + 1 + i;
    const prevMonthIdx = calMonth === 0 ? 12 : calMonth;
    const prevYear = calMonth === 0 ? calYear - 1 : calYear;
    return {
      day,
      isCurrentMonth: false,
      dateStr: `${prevYear}-${String(prevMonthIdx).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    };
  });

  const currentMonthCells = Array.from({ length: daysInCurrentMonth }, (_, i) => {
    const day = i + 1;
    const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return {
      day,
      isCurrentMonth: true,
      dateStr,
    };
  });

  const totalCellsSoFar = prevMonthCells.length + currentMonthCells.length;
  const nextMonthCount = totalCellsSoFar % 7 === 0 ? 0 : 7 - (totalCellsSoFar % 7);
  const nextMonthCells = Array.from({ length: nextMonthCount }, (_, i) => {
    const day = i + 1;
    const nextMonthIdx = calMonth + 2 > 12 ? 1 : calMonth + 2;
    const nextYear = calMonth + 2 > 12 ? calYear + 1 : calYear;
    return {
      day,
      isCurrentMonth: false,
      dateStr: `${nextYear}-${String(nextMonthIdx).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    };
  });

  const allCalendarCells = [...prevMonthCells, ...currentMonthCells, ...nextMonthCells];
  const postsOnSelectedDate = scheduledPosts.filter((p) => p.scheduledAt.startsWith(selectedCalendarDate));

  return (
    <TenantStaffLayout>
      <div className="space-y-6 font-sans">
        {/* NUDGE BANNER: ADD LUNA AS 'BOOK FROM MY BIO' */}
        <div className="rounded-3xl bg-gradient-to-r from-purple-900 via-indigo-950 to-purple-900 p-4 sm:p-5 text-white shadow-md border border-purple-400/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#FFA800] text-[#291E29] font-black text-base shrink-0 shadow-sm">
              ✨
            </span>
            <div>
              <h3 className="text-xs sm:text-sm font-extrabold text-white flex items-center gap-2">
                <span>Turn Social Followers into Booked Appointments</span>
                <span className="text-[10px] bg-amber-400/20 text-[#FFA800] px-2 py-0.2 rounded-full font-bold border border-amber-400/30">
                  Viral Bio Link
                </span>
              </h3>
              <p className="text-[11px] sm:text-xs text-purple-200 mt-0.5">
                Add Luna to your Instagram &amp; TikTok bios as <strong className="text-[#FFA800]">&quot;Book from my bio: {tenant.slug}.withluna.tech&quot;</strong>. Each visitor sees your menu and locks in a slot!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopyBioLink}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-[#FFA800] hover:bg-amber-400 text-[#291E29] px-4 py-2 text-xs font-extrabold shadow-sm transition active:scale-95 shrink-0"
          >
            {bioCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{bioCopied ? 'Bio Link Copied!' : 'Copy Bio Link'}</span>
          </button>
        </div>

        {/* Global Toast / Action Notice */}
        {actionNotice && (
          <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs font-bold text-emerald-900 shadow-sm flex items-center justify-between animate-in fade-in">
            <span>{actionNotice}</span>
            <button onClick={() => setActionNotice(null)} className="text-emerald-700 underline text-xs">Dismiss</button>
          </div>
        )}

        {/* Navigation Tabs Bar + Top Right Controls */}
        <div className="rounded-3xl bg-[#291E29] text-[#FFF6E9] p-5 shadow-lg space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-[#FFA800] mb-1">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Omnichannel Social Inbox &amp; Calendar</span>
              </div>
              <h1 className="text-2xl font-black text-white">{tenant.name} Social Studio</h1>
            </div>

            {/* Top Right Action Strip: Social Credits + Connect Account + Refresh */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Credits Pill with Top-up Trigger */}
              <div className="flex items-center gap-2 rounded-2xl bg-white/10 px-3.5 py-1.5 border border-white/10 text-xs">
                <Zap className="h-3.5 w-3.5 text-[#FFA800]" />
                <span className="font-bold">{credits} SC</span>
                <button
                  type="button"
                  onClick={() => setPaygModalOpen(true)}
                  className="text-[10px] text-[#FFA800] hover:underline font-extrabold ml-1"
                >
                  + Top Up
                </button>
              </div>

              {/* Connect Accounts Button */}
              <button
                type="button"
                onClick={() => setConnectAccountModalOpen(true)}
                className="flex items-center gap-1.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white px-3.5 py-1.5 text-xs font-bold transition border border-white/10"
              >
                <Globe className="h-3.5 w-3.5 text-sky-400" />
                <span>Connected Accounts</span>
              </button>

              {/* Refresh Icon (Desktop & Mobile) */}
              <button
                type="button"
                onClick={handleManualRefresh}
                className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#FFA800] hover:bg-amber-400 text-[#291E29] transition active:scale-95 shadow-sm"
                title="Refresh DMs &amp; Inquiries"
              >
                <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Module Tabs Switcher */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
            {[
              { id: 'inbox', label: 'Unified Inbox', icon: MessageSquare },
              { id: 'calendar', label: 'Reminder Calendar', icon: Calendar },
              { id: 'ideas', label: 'AI Content Generator', icon: Lightbulb },
              { id: 'analytics', label: 'Social Analytics', icon: BarChart3 },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id as any);
                    setMobileView('list');
                  }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-[#FFA800] text-[#291E29] shadow-md'
                      : 'text-white/80 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ========================================================= */}
        {/* VIEW 1: UNIFIED INBOX (DROPDOWN SELECTOR & MENTIONS CHECK)*/}
        {/* ========================================================= */}
        {activeTab === 'inbox' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: CONVERSATION LIST */}
            <div
              className={`${
                mobileView === 'detail' ? 'hidden lg:block' : 'block'
              } lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm space-y-4`}
            >
              {/* Search Bar */}
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search messages, handles..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#702D7B]"
                />
              </div>

              {/* DROPDOWN SELECTOR: Conversation Type (All, DMs, Comments, Mentions) */}
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-purple-50/80 border border-purple-200">
                <span className="text-[11px] font-extrabold text-[#702D7B]">Conversation Feed:</span>
                <select
                  value={kindFilter}
                  onChange={(e) => setKindFilter(e.target.value as any)}
                  className="rounded-xl border border-purple-300 bg-white px-3 py-1 text-xs font-extrabold text-[#291E29] focus:outline-none focus:ring-2 focus:ring-[#702D7B]"
                >
                  <option value="all">📥 All Conversations</option>
                  <option value="dm">💬 Direct Messages (DMs)</option>
                  <option value="comment">💭 Comments</option>
                  <option value="mention">📣 Mentions (@tags)</option>
                </select>
              </div>

              {/* Status Filter Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'open', 'urgent', 'resolved'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-xl px-3 py-1 text-[11px] font-bold capitalize transition-all ${
                      statusFilter === st
                        ? 'bg-[#291E29] text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {/* Platform Selector Pills */}
              <div className="flex items-center gap-1 pb-1 overflow-x-auto no-scrollbar">
                {(['all', 'instagram', 'x', 'facebook', 'tiktok', 'whatsapp'] as const).map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setChannelFilter(ch)}
                    className={`rounded-lg px-2.5 py-1 text-[10px] font-bold capitalize shrink-0 transition ${
                      channelFilter === ch
                        ? 'bg-[#702D7B] text-white'
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    {ch}
                  </button>
                ))}
              </div>

              {/* Conversations Feed */}
              <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto pr-1">
                {filteredConversations.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400">
                    No conversations match this view.
                  </div>
                ) : (
                  filteredConversations.map((c) => {
                    const isSelected = activeConversation?.id === c.id;
                    return (
                      <div
                        key={c.id}
                        onClick={() => {
                          setSelectedId(c.id);
                          setMobileView('detail');
                        }}
                        className={`p-3 rounded-2xl cursor-pointer transition-all space-y-1.5 my-1 ${
                          isSelected
                            ? 'bg-[#FFF6E9] border-2 border-[#FFA800] shadow-sm'
                            : 'hover:bg-slate-50 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {getPlatformIcon(c.platform)}
                            <h4 className="font-extrabold text-xs text-slate-900 truncate flex items-center gap-1">
                              <span>{c.authorName}</span>
                              {c.isLoyalty && (
                                <span title="Loyalty Repeat Customer" className="text-amber-500 text-xs">
                                  👑
                                </span>
                              )}
                            </h4>
                          </div>
                          <span className="text-[10px] text-slate-400 shrink-0">{c.initialTime}</span>
                        </div>

                        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                          {c.preview}
                        </p>

                        <div className="flex items-center gap-2 pt-0.5">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-purple-700 bg-purple-50 px-2 py-0.2 rounded-md border border-purple-200">
                            {c.kind}
                          </span>
                          {c.isLoyalty && (
                            <span className="text-[9px] font-extrabold text-amber-900 bg-amber-100 px-2 py-0.2 rounded-md border border-amber-200">
                              VIP Loyalty 👑
                            </span>
                          )}
                          <span className="text-[9px] text-slate-400 truncate">{c.authorHandle}</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: CHAT WINDOW & REPLY COMPOSER */}
            <div
              className={`${
                mobileView === 'list' ? 'hidden lg:block' : 'block'
              } lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4`}
            >
              {activeConversation ? (
                <>
                  {/* Mobile Back Button */}
                  <div className="lg:hidden pb-2 border-b border-slate-100">
                    <button
                      type="button"
                      onClick={() => setMobileView('list')}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#702D7B]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Back to Messages</span>
                    </button>
                  </div>

                  {/* Conversation Header */}
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-2xl bg-purple-50 border border-purple-200 flex items-center justify-center shrink-0">
                        {getPlatformIcon(activeConversation.platform)}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-extrabold text-sm text-slate-900">{activeConversation.authorName}</h3>
                          {activeConversation.isLoyalty && (
                            <span title="Loyalty VIP Customer" className="text-amber-500">
                              👑
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {activeConversation.authorHandle} &middot; {activeConversation.platform.toUpperCase()} ({activeConversation.kind})
                        </p>
                      </div>
                    </div>

                    {/* Fast Action: Send Booking Ticket */}
                    <button
                      type="button"
                      onClick={() => setTicketModalOpen(true)}
                      className="flex items-center gap-1.5 rounded-xl bg-[#291E29] hover:bg-[#341539] text-[#FFA800] px-3 py-1.5 text-xs font-extrabold shadow-sm transition active:scale-95 shrink-0"
                    >
                      <Ticket className="h-3.5 w-3.5" />
                      <span>Pay in Conversation</span>
                    </button>
                  </div>

                  {/* Messages Feed */}
                  <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1 py-1">
                    {activeConversation.messages.map((msg) => {
                      const isCustomer = msg.sender === 'customer';
                      return (
                        <div key={msg.id} className={`flex flex-col ${isCustomer ? 'items-start' : 'items-end'}`}>
                          <div className="flex items-center gap-1 text-[10px] text-slate-400 mb-0.5">
                            <span className="font-bold text-slate-700">{msg.authorName}</span>
                            <span>&middot;</span>
                            <span>{msg.timestamp}</span>
                          </div>
                          <div
                            className={`rounded-2xl p-3.5 text-xs max-w-[85%] leading-relaxed ${
                              isCustomer
                                ? 'bg-slate-50 border border-slate-200 text-slate-900 rounded-tl-xs'
                                : 'bg-[#702D7B] text-white rounded-tr-xs'
                            }`}
                          >
                            {msg.text}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* MENTIONS RESTRICTION BANNER OR COMPOSER */}
                  {activeConversation.canReply === false || activeConversation.kind === 'mention' ? (
                    <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-4 space-y-3 text-xs">
                      <div className="flex items-center gap-2 text-amber-950 font-extrabold">
                        <ShieldAlert size={16} className="text-amber-600 shrink-0" />
                        <span>Mentions cannot be replied to due to strict usage policies</span>
                      </div>
                      <p className="text-[11px] text-amber-900 leading-relaxed">
                        Public social media mentions cannot be directly replied to via third-party APIs. To convert this customer, invite them via your bio link or prompt them to send a direct message (DM).
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={handleCopyBioLink}
                          className="rounded-xl bg-[#291E29] hover:bg-[#341539] text-[#FFA800] px-3.5 py-1.5 text-[11px] font-extrabold transition active:scale-[0.98] flex items-center gap-1.5 shadow-xs"
                        >
                          <Copy size={12} />
                          <span>{bioCopied ? 'Bio Link Copied!' : 'Copy Bio Link'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const dmInvite = `Hey ${activeConversation.authorHandle}! Thanks for the shoutout. Drop us a DM or book directly via our bio link (https://${tenant.slug}.withluna.tech) to claim your priority appointment window! ✨`;
                            if (navigator.clipboard) {
                              navigator.clipboard.writeText(dmInvite);
                              setActionNotice('DM invite template copied to clipboard! Paste into the native platform.');
                              setTimeout(() => setActionNotice(null), 3000);
                            }
                          }}
                          className="rounded-xl border border-amber-300 bg-white hover:bg-amber-100/60 text-amber-950 px-3.5 py-1.5 text-[11px] font-bold transition active:scale-[0.98] flex items-center gap-1.5 shadow-2xs"
                        >
                          <MessageSquare size={12} className="text-amber-700" />
                          <span>Copy DM Invite Template</span>
                        </button>

                        <a
                          href={
                            activeConversation.platform === 'instagram'
                              ? `https://instagram.com/${activeConversation.authorHandle.replace(/^@/, '')}`
                              : activeConversation.platform === 'x'
                              ? `https://x.com/${activeConversation.authorHandle.replace(/^@/, '')}`
                              : activeConversation.platform === 'tiktok'
                              ? `https://tiktok.com/@${activeConversation.authorHandle.replace(/^@/, '')}`
                              : '#'
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3 py-1.5 text-[11px] font-bold transition active:scale-[0.98] flex items-center gap-1.5 ml-auto"
                        >
                          <span>Open in App</span>
                          <ExternalLink size={12} />
                        </a>
                      </div>
                    </div>
                  ) : (
                    /* Active Composer for DMs & Comments */
                    <div className="space-y-3 pt-2 border-t border-slate-100">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleDraftWithAi()}
                          disabled={isGeneratingAi}
                          className="flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white px-3 py-1.5 text-xs font-bold transition shadow-xs disabled:opacity-50 active:scale-[0.98]"
                        >
                          <Sparkles size={13} className={isGeneratingAi ? 'animate-spin' : ''} />
                          <span>{isGeneratingAi ? 'Drafting with AI...' : 'Draft with AI (1 SC)'}</span>
                        </button>
                        <span className="text-[10px] text-slate-400">1 SC consumed on outbound reply</span>
                      </div>

                      {/* Quick AI suggestion chips */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold text-slate-400 mr-1">Quick Prompts:</span>
                        {[
                          { label: '✨ Catchy Hook', prompt: 'Write an engaging, friendly reply with an enthusiastic opening hook' },
                          { label: '🎟️ Booking Link', prompt: 'Invite them warmly to book their appointment pass via our bio link' },
                          { label: '⚡ Short & Punchy', prompt: 'Make the reply warm, direct, and under 120 characters' },
                          { label: '💬 WhatsApp CTA', prompt: 'Suggest continuing on WhatsApp for instant confirmation' },
                        ].map((chip) => (
                          <button
                            key={chip.label}
                            type="button"
                            onClick={() => handleDraftWithAi(chip.prompt)}
                            className="rounded-full bg-purple-50 hover:bg-purple-100 text-[#702D7B] border border-purple-200/60 px-2.5 py-0.5 text-[10px] font-semibold transition active:scale-[0.98]"
                          >
                            {chip.label}
                          </button>
                        ))}
                      </div>

                      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#702D7B]">
                        <textarea
                          rows={3}
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder={`Write your reply to ${activeConversation.authorHandle}...`}
                          className="w-full bg-transparent p-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none resize-none"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setTicketModalOpen(true)}
                          className="flex items-center gap-1 text-xs font-bold text-[#702D7B] hover:underline"
                        >
                          <Ticket size={14} className="text-[#FFA800]" />
                          <span>Attach Booking Pass Link</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleSendMessage}
                          disabled={!replyText.trim()}
                          className="flex items-center gap-1.5 rounded-xl bg-[#291E29] hover:bg-[#341539] text-[#FFF6E9] px-4 py-2 text-xs font-extrabold shadow-sm transition active:scale-[0.98] disabled:opacity-40"
                        >
                          <Send size={14} className="text-[#FFA800]" />
                          <span>Send Reply</span>
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="p-12 text-center text-xs text-slate-400">
                  Select a message to view the conversation.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 2: REMINDER MODE FULL INTERACTIVE CALENDAR          */}
        {/* ========================================================= */}
        {activeTab === 'calendar' && (
          <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
            {/* Calendar Controls & Month Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="font-black text-slate-900 text-lg">
                    {monthNames[calMonth]} {calYear}
                  </h2>
                  <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-purple-100 text-[#702D7B]">
                    {scheduledPosts.filter((p) => p.scheduledAt.startsWith(`${calYear}-${String(calMonth + 1).padStart(2, '0')}`)).length} reminders
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Click any date to schedule, edit, or delete posts across multiple platforms. PWA will alert your phone when it’s time to post.
                </p>
              </div>

              <div className="flex items-center gap-2">
                {/* Month Prev/Next and Today buttons */}
                <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
                  <button
                    type="button"
                    onClick={() => setCalendarMonth(new Date(calYear, calMonth - 1, 1))}
                    className="p-1.5 rounded-lg hover:bg-white text-slate-700 transition"
                    title="Previous Month"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalendarMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}
                    className="px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-white rounded-lg transition"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalendarMonth(new Date(calYear, calMonth + 1, 1))}
                    className="p-1.5 rounded-lg hover:bg-white text-slate-700 transition"
                    title="Next Month"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenDateModal(new Date().toISOString().slice(0, 10))}
                  className="flex items-center gap-1.5 rounded-xl bg-[#291E29] hover:bg-[#341539] text-[#FFA800] px-3.5 py-2 text-xs font-extrabold shadow-sm transition active:scale-95"
                >
                  <Plus className="h-4 w-4" />
                  <span>New Scheduled Post</span>
                </button>
              </div>
            </div>

            {/* Platform Legend Bar */}
            <div className="flex flex-wrap items-center gap-2 text-xs pb-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">Platforms:</span>
              {AVAILABLE_PLATFORMS.map((plat) => (
                <span
                  key={plat.id}
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border text-[11px] font-semibold ${plat.bg} ${plat.text} ${plat.border}`}
                >
                  <span>{plat.icon}</span>
                  <span>{plat.name}</span>
                </span>
              ))}
            </div>

            {/* 7-Day Weekday Headers */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-xs font-black text-slate-400 uppercase tracking-wider py-1">
              {daysOfWeek.map((day) => (
                <div key={day} className="py-1">
                  {day}
                </div>
              ))}
            </div>

            {/* Monthly Day Grid */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {allCalendarCells.map((cell, idx) => {
                const dayPosts = scheduledPosts.filter((p) => p.scheduledAt.startsWith(cell.dateStr));
                const todayStr = new Date().toISOString().slice(0, 10);
                const isToday = cell.dateStr === todayStr;

                return (
                  <div
                    key={`${cell.dateStr}-${idx}`}
                    onClick={() => handleOpenDateModal(cell.dateStr)}
                    className={`min-h-[90px] sm:min-h-[115px] p-1.5 sm:p-2 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between group ${
                      !cell.isCurrentMonth
                        ? 'bg-slate-50/50 border-slate-100 text-slate-300'
                        : isToday
                        ? 'bg-purple-50/50 border-purple-300 ring-2 ring-purple-400/30'
                        : 'bg-white border-slate-200 hover:border-purple-300 hover:shadow-md'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-black rounded-lg px-1.5 py-0.5 ${
                          isToday
                            ? 'bg-[#702D7B] text-white shadow-xs'
                            : cell.isCurrentMonth
                            ? 'text-slate-800'
                            : 'text-slate-400'
                        }`}
                      >
                        {cell.day}
                      </span>

                      {/* Quick Plus Icon on Hover */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenDateModal(cell.dateStr);
                        }}
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-md bg-purple-100 text-purple-800 hover:bg-purple-200"
                        title={`Add post for ${cell.dateStr}`}
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    {/* Scheduled Post Pills in Cell */}
                    <div className="flex-1 space-y-1 my-1 overflow-hidden">
                      {dayPosts.slice(0, 2).map((post) => (
                        <div
                          key={post.id}
                          className="text-[10px] p-1 rounded-lg bg-slate-900 text-white font-medium truncate flex items-center gap-1 shadow-xs"
                          title={post.text}
                        >
                          <span className="text-[9px] text-amber-300 shrink-0 font-bold">
                            {post.scheduledAt.split('T')[1] || '10:00'}
                          </span>
                          <span className="truncate flex-1">{post.text}</span>
                          {post.mediaUrl && <ImageIcon className="h-2.5 w-2.5 text-cyan-300 shrink-0" />}
                        </div>
                      ))}
                      {dayPosts.length > 2 && (
                        <div className="text-[9px] font-bold text-purple-700 bg-purple-100 px-1.5 py-0.2 rounded text-center">
                          +{dayPosts.length - 2} more
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[9px] text-slate-400">
                      <span>{dayPosts.length > 0 ? `${dayPosts.length} reminder${dayPosts.length > 1 ? 's' : ''}` : ''}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* DATE & POST MANAGER MODAL WITH LIVE PHONE PREVIEW */}
        {dayModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in">
            <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white p-6 sm:p-7 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150">
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-2xl bg-purple-100 text-[#702D7B] flex items-center justify-center font-bold">
                    <Calendar size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">
                      Scheduled Posts for {selectedCalendarDate}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Create, edit, or delete reminders across one or many platforms with real-time phone preview
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setDayModalOpen(false)}
                  className="rounded-xl p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
                >
                  ✕
                </button>
              </div>

              {/* SECTION A: Existing Posts for this date */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
                    Existing Reminders ({postsOnSelectedDate.length})
                  </h4>
                  {editingPostId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPostId(null);
                        setPostText('');
                        setPostMediaUrl('');
                        setPostMediaName('');
                      }}
                      className="text-xs font-bold text-purple-600 hover:underline"
                    >
                      + Switch to New Post
                    </button>
                  )}
                </div>

                {postsOnSelectedDate.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 p-4 text-center text-xs text-slate-500">
                    No posts scheduled for this date yet. Create one below!
                  </div>
                ) : (
                  <div className="space-y-2">
                    {postsOnSelectedDate.map((post) => (
                      <div
                        key={post.id}
                        className={`rounded-2xl border p-3.5 transition-all flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                          editingPostId === post.id
                            ? 'bg-purple-50/60 border-purple-300 ring-2 ring-purple-400/20'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="space-y-1.5 flex-1 min-w-0">
                          {/* Platforms & Time */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 rounded-md bg-[#291E29] text-[#FFA800] px-2 py-0.5 text-[10px] font-black">
                              <Clock size={11} />
                              <span>{post.scheduledAt.split('T')[1] || '10:00'}</span>
                            </span>

                            {post.handles.map((h) => {
                              const plat = AVAILABLE_PLATFORMS.find((p) => p.id === h);
                              return (
                                <span
                                  key={h}
                                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                                    plat?.bg || 'bg-slate-100'
                                  } ${plat?.text || 'text-slate-800'} ${plat?.border || 'border-slate-200'}`}
                                >
                                  <span>{plat?.icon || '📱'}</span>
                                  <span>{plat?.name || h}</span>
                                </span>
                              );
                            })}
                          </div>

                          {/* Post Text */}
                          <p className="text-xs text-slate-800 font-medium leading-relaxed whitespace-pre-wrap">
                            {post.text}
                          </p>

                          {/* Media preview (if attached) */}
                          {post.mediaUrl && (
                            <div className="mt-2 flex items-center gap-2">
                              <div className="relative h-12 w-12 rounded-xl overflow-hidden border border-slate-200 shrink-0 bg-slate-100">
                                <img
                                  src={post.mediaUrl}
                                  alt={post.mediaName || 'Attached Media'}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                              <span className="text-[11px] text-slate-500 truncate max-w-[200px]">
                                {post.mediaName || 'Attached Media Asset'}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Actions: Edit & Delete */}
                        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-start">
                          <button
                            type="button"
                            onClick={() => handleEditScheduledPost(post)}
                            className="flex items-center gap-1 rounded-xl bg-purple-50 hover:bg-purple-100 text-[#702D7B] px-2.5 py-1.5 text-xs font-bold transition active:scale-[0.98]"
                            title="Edit this post"
                          >
                            <Edit3 size={12} />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteScheduledPost(post.id)}
                            className="flex items-center gap-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 px-2.5 py-1.5 text-xs font-bold transition active:scale-[0.98]"
                            title="Delete this post"
                          >
                            <Trash2 size={12} />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* SECTION B: Post Composer / Editor Form WITH LIVE PHONE PREVIEW */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-1">
                {/* Form Column */}
                <form onSubmit={handleSaveScheduledPost} className="md:col-span-7 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                    <h4 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                      <span>{editingPostId ? '✏️ Edit Scheduled Post' : '➕ Schedule New Post'}</span>
                    </h4>
                    {editingPostId && (
                      <span className="text-[10px] font-bold text-amber-600 bg-amber-100 px-2 py-0.5 rounded-full">
                        Editing Mode
                      </span>
                    )}
                  </div>

                  {/* Target Social Platforms Selector */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-700 block">
                      Choose Social Platforms * (Select one or many)
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {AVAILABLE_PLATFORMS.map((plat) => {
                        const isSelected = postHandles.includes(plat.id);
                        return (
                          <button
                            key={plat.id}
                            type="button"
                            onClick={() => togglePlatformHandle(plat.id)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all active:scale-[0.98] ${
                              isSelected
                                ? 'bg-[#291E29] text-white border-[#291E29] shadow-xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <span>{plat.icon}</span>
                            <span>{plat.name}</span>
                            {isSelected && <Check size={12} className="text-amber-400" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Post Caption / Textarea */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700 block">
                      Post Caption / Copy *
                    </label>
                    <textarea
                      rows={3}
                      value={postText}
                      onChange={(e) => setPostText(e.target.value)}
                      placeholder="Write your post caption, promotional details, or announcement..."
                      className="w-full rounded-2xl border border-slate-200 bg-white p-3 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>{postText.length} characters</span>
                      <span>Updates live preview</span>
                    </div>
                  </div>

                  {/* Date & Time Picker */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-700 block mb-1">
                        Scheduled Date
                      </label>
                      <input
                        type="date"
                        value={postDate}
                        onChange={(e) => setPostDate(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-700 block mb-1">
                        Reminder Time
                      </label>
                      <input
                        type="time"
                        value={postTime}
                        onChange={(e) => setPostTime(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                  </div>

                  {/* Attach Media Asset */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-bold text-slate-700 block">
                      Attach Media (Photo or Video Lookbook Asset - Optional)
                    </label>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <label className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0">
                        <ImageIcon size={14} className="text-purple-600" />
                        <span>{postMediaName ? 'Change File' : 'Upload Image / Video'}</span>
                        <input
                          type="file"
                          accept="image/*,video/*"
                          onChange={handleMediaUpload}
                          className="hidden"
                        />
                      </label>

                      <input
                        type="url"
                        value={postMediaUrl}
                        onChange={(e) => {
                          setPostMediaUrl(e.target.value);
                          setPostMediaName(e.target.value ? 'web-image.jpg' : '');
                        }}
                        placeholder="Or paste media URL (https://...)"
                        className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>

                    {postMediaUrl && (
                      <div className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-slate-200">
                        <div className="h-10 w-10 rounded-lg overflow-hidden border border-slate-100 shrink-0">
                          <img src={postMediaUrl} alt="Preview" className="h-full w-full object-cover" />
                        </div>
                        <span className="text-xs text-slate-700 truncate flex-1 font-medium">
                          {postMediaName || 'Media attached'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setPostMediaUrl('');
                            setPostMediaName('');
                          }}
                          className="text-xs font-bold text-rose-500 hover:text-rose-700 px-2 py-1"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Submit & Cancel Buttons */}
                  <div className="pt-2 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPostId(null);
                        setPostText('');
                        setPostMediaUrl('');
                        setPostMediaName('');
                        setDayModalOpen(false);
                      }}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition active:scale-[0.98]"
                    >
                      Close
                    </button>

                    <button
                      type="submit"
                      className="rounded-xl bg-[#291E29] hover:bg-[#341539] text-[#FFA800] px-5 py-2 text-xs font-black shadow-md flex items-center gap-1.5 active:scale-[0.98] transition"
                    >
                      <Check size={14} />
                      <span>{editingPostId ? 'Update Post' : 'Schedule Reminder'}</span>
                    </button>
                  </div>
                </form>

                {/* Right Column: Live Phone Mockup Preview */}
                <div className="md:col-span-5 hidden md:flex flex-col space-y-2">
                  <div className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Smartphone size={13} className="text-[#702D7B]" />
                    <span>Live Post Preview</span>
                  </div>

                  <div className="rounded-[30px] border-4 border-slate-800 bg-slate-900 p-2 shadow-xl flex-1 flex flex-col">
                    <div className="rounded-[22px] bg-white overflow-hidden text-slate-900 flex-1 flex flex-col justify-between">
                      {/* Top Phone Status Bar */}
                      <div>
                        <div className="bg-slate-50 px-3.5 py-1.5 border-b border-slate-100 flex items-center justify-between text-[10px] font-bold text-slate-500">
                          <span>9:41</span>
                          <div className="flex items-center gap-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            <span className="text-[9px]">5G</span>
                          </div>
                        </div>

                        {/* Platform Header */}
                        <div className="p-2.5 border-b border-slate-100 flex items-center justify-between">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="h-6 w-6 rounded-full bg-[#291E29] text-[#FFA800] flex items-center justify-center font-bold text-[10px] shrink-0">
                              {tenant.name.slice(0, 1)}
                            </div>
                            <div className="min-w-0">
                              <span className="font-extrabold text-[11px] text-slate-900 block truncate leading-tight">
                                {tenant.name}
                              </span>
                              <span className="text-[9px] text-slate-400 block truncate leading-tight">
                                @{tenant.slug} · Sponsored
                              </span>
                            </div>
                          </div>
                          <span className="text-xs text-slate-400">•••</span>
                        </div>

                        {/* Media or Visual Mock */}
                        {postMediaUrl ? (
                          <div className="h-40 w-full bg-slate-100 overflow-hidden">
                            <img src={postMediaUrl} alt="Post asset" className="h-full w-full object-cover" />
                          </div>
                        ) : (
                          <div className="h-32 w-full bg-gradient-to-br from-purple-100 via-pink-50 to-amber-50 flex flex-col items-center justify-center p-3 text-center">
                            <Sparkles size={18} className="text-[#702D7B] mb-1" />
                            <span className="text-[10px] font-bold text-[#702D7B]">Media Preview</span>
                            <span className="text-[9px] text-slate-400 mt-0.5">Attach a photo or graphic</span>
                          </div>
                        )}
                      </div>

                      {/* Engagement Actions & Caption */}
                      <div className="p-2.5 space-y-2">
                        <div className="flex items-center justify-between text-slate-600 text-xs">
                          <div className="flex items-center gap-2.5">
                            <span>❤️</span>
                            <span>💬</span>
                            <span>↗️</span>
                          </div>
                          <span>🔖</span>
                        </div>

                        <p className="text-[11px] text-slate-800 line-clamp-3 leading-relaxed font-normal">
                          <strong className="font-bold text-slate-900 mr-1">@{tenant.slug}</strong>
                          {postText || 'Your post caption and promotional details will preview here live...'}
                        </p>

                        <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between text-[9px] text-slate-500">
                          <span className="truncate max-w-[140px]">bio: {tenant.slug}.withluna.tech</span>
                          <span className="font-extrabold text-[#702D7B]">Book Now</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 3: INDUSTRY-TUNED AI CONTENT GENERATOR               */}
        {/* ========================================================= */}
        {activeTab === 'ideas' && (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="font-extrabold text-slate-900 text-base">
                  AI Content Ideas for {tenant.name}
                </h2>
                <p className="text-xs text-slate-500">
                  Custom-tailored promotional ideas generated for your {tenant.industry.replace('_', ' ')} business.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActionNotice('Generated 3 tailored concepts based on your business offerings!');
                  setTimeout(() => setActionNotice(null), 3000);
                }}
                className="flex items-center gap-1.5 rounded-xl bg-purple-600 text-white px-4 py-2 text-xs font-bold hover:bg-purple-700"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#FFA800]" />
                <span>Generate Fresh Concepts</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 space-y-2.5">
                <span className="text-[10px] font-extrabold text-amber-900 uppercase tracking-wider bg-amber-200 px-2 py-0.5 rounded-md">
                  Spotlight Post
                </span>
                <h3 className="font-extrabold text-slate-900 text-sm">
                  &quot;Skip the Waiting Room: Book from Bio&quot;
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Educate your followers that they can select their treatment, choose an exact time window, and pre-clear lookbook photos online with zero lobby waiting.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('inbox');
                    setReplyText(`Did you know you can book your slot in 30 seconds? Tap the link in our bio: https://${tenant.slug}.withluna.tech!`);
                  }}
                  className="text-xs font-bold text-amber-900 hover:underline flex items-center gap-1"
                >
                  Use as Template &rarr;
                </button>
              </div>

              <div className="rounded-2xl border border-purple-200 bg-purple-50/70 p-5 space-y-2.5">
                <span className="text-[10px] font-extrabold text-purple-900 uppercase tracking-wider bg-purple-200 px-2 py-0.5 rounded-md">
                  Loyalty &amp; VIP
                </span>
                <h3 className="font-extrabold text-slate-900 text-sm">
                  &quot;Tag Your Look &amp; Get VIP Crown Status&quot;
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Invite clients to drop their Instagram/TikTok handle when booking to unlock gold crown 👑 priority across all inquiries.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('inbox');
                    setReplyText(`Drop your social handle on our booking portal to get verified VIP crown priority on all visits!`);
                  }}
                  className="text-xs font-bold text-purple-900 hover:underline flex items-center gap-1"
                >
                  Use as Template &rarr;
                </button>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 space-y-2.5">
                <span className="text-[10px] font-extrabold text-emerald-900 uppercase tracking-wider bg-emerald-200 px-2 py-0.5 rounded-md">
                  On-Time Guarantee
                </span>
                <h3 className="font-extrabold text-slate-900 text-sm">
                  &quot;Automated 30-Minute Arrival Alerts&quot;
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Highlight {tenant.name}&apos;s new PWA alert system that pings clients 30 minutes before their appointment so their station is waiting for them.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('inbox');
                    setReplyText(`Our PWA alerts you 30 mins before your appointment so you walk straight into your chair!`);
                  }}
                  className="text-xs font-bold text-emerald-900 hover:underline flex items-center gap-1"
                >
                  Use as Template &rarr;
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 4: SOCIAL ANALYTICS                                  */}
        {/* ========================================================= */}
        {activeTab === 'analytics' && (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="font-extrabold text-slate-900 text-base">Inbound Messages &amp; Audience Analytics</h2>
              <p className="text-xs text-slate-500">Live inquiry sentiment and channel performance across all connected profiles</p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-2xl bg-slate-50 p-4 border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Response Time</span>
                <div className="text-xl font-black text-slate-900 mt-1">~4.2 mins</div>
                <span className="text-[10px] text-emerald-600 font-bold">▲ 18% faster than SLA</span>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4 border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Resolution Rate</span>
                <div className="text-xl font-black text-slate-900 mt-1">94.8%</div>
                <span className="text-[10px] text-slate-500 font-medium">82 inquiries resolved</span>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4 border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Inbound Inquiries</span>
                <div className="text-xl font-black text-slate-900 mt-1">214</div>
                <span className="text-[10px] text-purple-700 font-bold">Free inbound ingestion</span>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4 border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Customer CSAT</span>
                <div className="text-xl font-black text-emerald-600 mt-1">4.9 / 5.0</div>
                <span className="text-[10px] text-emerald-600 font-bold">★ 140 ratings</span>
              </div>
            </div>
          </div>
        )}

        {/* "PAY IN THE CONVERSATION" / SEND PAYMENT LINK & BOOKING TICKET MODAL */}
        {ticketModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in">
            <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-xl bg-purple-100 text-[#702D7B] flex items-center justify-center font-bold">
                    💳
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">Pay in the Conversation</h3>
                    <p className="text-[10px] text-slate-500">Send an instant payment request or booking pass to {activeConversation?.authorHandle}</p>
                  </div>
                </div>
                <button onClick={() => setTicketModalOpen(false)} className="text-slate-400 hover:text-slate-600">✕</button>
              </div>

              {/* Mode Switcher */}
              <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1 text-xs font-extrabold">
                <button
                  type="button"
                  onClick={() => setPayInConvMode('direct_payment')}
                  className={`rounded-xl py-2 transition ${
                    payInConvMode === 'direct_payment'
                      ? 'bg-white text-[#702D7B] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Direct Payment Link
                </button>
                <button
                  type="button"
                  onClick={() => setPayInConvMode('pass')}
                  className={`rounded-xl py-2 transition ${
                    payInConvMode === 'pass'
                      ? 'bg-white text-[#702D7B] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Booking Pass Link
                </button>
              </div>

              {payInConvMode === 'direct_payment' ? (
                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Service / Custom Order Description</label>
                    <input
                      type="text"
                      value={paymentRequestService}
                      onChange={(e) => setPaymentRequestService(e.target.value)}
                      placeholder="e.g. VIP Bridal Package Deposit"
                      className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-[#702D7B]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Amount to Request (₦ NGN)</label>
                    <input
                      type="number"
                      value={paymentRequestAmount}
                      onChange={(e) => setPaymentRequestAmount(e.target.value)}
                      placeholder="15000"
                      className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#702D7B]"
                    />
                  </div>

                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-[11px] text-emerald-950 leading-relaxed">
                    💰 <strong>Paystack Split Settlement:</strong> When {activeConversation?.authorHandle} pays, <strong>95%</strong> settles directly into your bank account, and 5% covers platform processing.
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setTicketModalOpen(false)}
                      disabled={isGeneratingPaymentLink}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSendPaymentRequestInConversation}
                      disabled={isGeneratingPaymentLink}
                      className="flex items-center gap-2 rounded-xl bg-[#291E29] hover:bg-[#341539] text-[#FFA800] px-5 py-2 text-xs font-extrabold shadow-md transition active:scale-95 disabled:opacity-50"
                    >
                      {isGeneratingPaymentLink ? <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FFA800]" /> : <CreditCard className="h-3.5 w-3.5" />}
                      <span>Generate &amp; Insert Payment Link</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Select Service to Dispatch</label>
                    <select
                      value={selectedTicketServiceId}
                      onChange={(e) => setSelectedTicketServiceId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 font-bold focus:outline-none"
                    >
                      <option value="">All Services Menu (Client Chooses)</option>
                      {tenantServices.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.price || 'Standard'} · {s.minutes} mins)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-[11px] text-amber-900 leading-relaxed">
                    💡 <strong>How it works:</strong> The customer receives an interactive link. When they click, they land on {tenant.name}&apos;s customer booking page with this service selected and their handle (<strong className="text-slate-900">{activeConversation?.authorHandle}</strong>) pre-populated!
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setTicketModalOpen(false)}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSendBookingTicketInConversation}
                      className="rounded-xl bg-[#291E29] hover:bg-[#341539] text-[#FFA800] px-5 py-2 text-xs font-extrabold shadow-md"
                    >
                      Insert Pass Link into Reply
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* CONNECT SOCIAL ACCOUNTS MODAL */}
        {connectAccountModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in">
            <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-xl bg-[#291E29] text-[#FFA800] flex items-center justify-center font-bold">
                    <Globe className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">Connected Social Profiles</h3>
                    <p className="text-[10px] text-slate-500">1 account per platform on Free / Growth plan</p>
                  </div>
                </div>
                <button onClick={() => setConnectAccountModalOpen(false)} className="text-slate-400 hover:text-slate-600">✕</button>
              </div>

              {/* Currently Connected Accounts List */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Active Connections:</span>
                {Object.entries(connectedPlatforms).map(([plat, handle]) => (
                  <div key={plat} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                    <div className="flex items-center gap-2">
                      {getPlatformIcon(plat as ChannelPlatform)}
                      <span className="font-extrabold capitalize">{plat}</span>
                      <span className="text-slate-500 font-mono text-[11px]">{handle}</span>
                    </div>
                    <span className="text-[10px] text-emerald-700 bg-emerald-100 px-2 py-0.2 rounded-md font-bold">
                      Connected
                    </span>
                  </div>
                ))}
              </div>

              {/* Connect New Platform Form */}
              <form onSubmit={handleConnectAccount} className="space-y-3 text-xs pt-2 border-t border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Connect Additional Channel:</span>
                <div className="flex gap-2">
                  <select
                    value={newPlatformToConnect}
                    onChange={(e: any) => setNewPlatformToConnect(e.target.value)}
                    className="rounded-xl border border-slate-200 p-2 text-xs font-bold text-slate-700"
                  >
                    <option value="x">X (Twitter)</option>
                    <option value="facebook">Facebook</option>
                    <option value="tiktok">TikTok</option>
                    <option value="linkedin">LinkedIn</option>
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="@account_handle"
                    value={newPlatformUsername}
                    onChange={(e) => setNewPlatformUsername(e.target.value)}
                    className="flex-1 rounded-xl border border-slate-200 p-2 text-xs text-slate-800 focus:outline-none"
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="rounded-xl bg-[#291E29] hover:bg-[#341539] text-[#FFA800] px-4 py-2 text-xs font-extrabold"
                  >
                    Connect Platform Account
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* PAYG Social Credit Top-Up Modal */}
        {paygModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in">
            <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-xl bg-amber-100 text-[#FFA800] flex items-center justify-center font-bold">
                    ⚡
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">Buy 100 Social Credits</h3>
                    <p className="text-[10px] text-slate-500">₦1,000 (~$0.75 USD) One-Time Top-Up</p>
                  </div>
                </div>
                <button onClick={() => setPaygModalOpen(false)} className="text-slate-400 hover:text-slate-600">✕</button>
              </div>

              <p className="text-xs text-slate-600">
                Purchase 100 Social Credits to reply to customer DMs, answer inquiries, and generate content. No monthly subscription required!
              </p>

              <div className="pt-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setPaygModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const month = new Date().toISOString().slice(0, 7);
                    const updated = credits + 100;
                    setCredits(updated);
                    localStorage.setItem(`luna_credits_${tenant.slug}_${month}`, String(updated));
                    setPaygModalOpen(false);
                    setActionNotice('Successfully purchased 100 Social Credits for ₦1,000!');
                    setTimeout(() => setActionNotice(null), 3000);
                  }}
                  className="rounded-xl bg-[#291E29] hover:bg-[#341539] text-[#FFA800] px-5 py-2 text-xs font-extrabold shadow-md"
                >
                  Pay ₦1,000 &amp; Add Credits
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </TenantStaffLayout>
  );
}
