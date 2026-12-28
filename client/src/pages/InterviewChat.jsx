import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../hooks/useSocket';
import { useDebounce } from '../hooks/useDebounce';
import messageService from '../services/messageService';
import applicationService from '../services/applicationService';
import openingService from '../services/openingService';
import { MatchTile } from '../components/common/MatchTile';
import { StatusBadge } from '../components/common/StatusBadge';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { Skeleton } from '../components/common/Skeleton';

const SearchIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="11" cy="11" r="7" />
    <path d="M21 21l-4.35-4.35" />
  </svg>
);

const PresenceBadge = ({ online }) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[40px] font-mono text-[11px] border ${
      online
        ? 'bg-[#0055ff]/10 text-[#0041c9] border-[#0055ff]/30'
        : 'bg-[#f3f3f3] text-[#595959] border-[#dcdcdc]'
    }`}
  >
    <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true" className="shrink-0">
      <circle
        cx="4"
        cy="4"
        r="3.2"
        fill={online ? '#0055FF' : 'none'}
        stroke={online ? '#0055FF' : '#595959'}
        strokeWidth="1.2"
      />
    </svg>
    <span>{online ? 'Online' : 'Offline'}</span>
  </span>
);

export function InterviewChat() {
  const { applicationId: routeAppId } = useParams();
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const { socket, isConnected } = useSocket();
  const currentUserId = user?._id || user?.id;

  const [inputMessage, setInputMessage] = useState('');
  const [selectedAppId, setSelectedAppId] = useState(null);
  const [searchFilter, setSearchFilter] = useState('');
  const debouncedSearchFilter = useDebounce(searchFilter, 300);
  const [isOtherUserTyping, setIsOtherUserTyping] = useState(false);
  const [otherUserTypingName, setOtherUserTypingName] = useState('');
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [incomingMessages, setIncomingMessages] = useState([]);
  const [sendError, setSendError] = useState(null);

  const mobileShowThread = Boolean(routeAppId);

  const messagesContainerRef = useRef(null);
  const lastTypingEmitRef = useRef(0);
  const idleStopTypingTimeoutRef = useRef(null);
  const isCurrentlyTypingRef = useRef(false);

  // 1. Fetch conversations list for sidebar
  const {
    data: myAppsData,
    isLoading: isMyAppsLoading,
    error: myAppsError,
    refetch: refetchMyApps,
  } = useQuery({
    queryKey: ['myApplications'],
    queryFn: () => applicationService.getMyApplications(),
    enabled: role === 'student',
  });

  const {
    data: myOpeningsData,
    isLoading: isOpeningsLoading,
    error: openingsError,
    refetch: refetchOpenings,
  } = useQuery({
    queryKey: ['myOpenings'],
    queryFn: () => openingService.getMyOpenings(),
    enabled: role === 'recruiter',
  });

  const recruiterOpenings = myOpeningsData?.openings || [];

  const {
    data: recruiterAppsData,
    isLoading: isRecruiterAppsLoading,
    error: recruiterAppsError,
    refetch: refetchRecruiterApps,
  } = useQuery({
    queryKey: ['allRecruiterApplications', recruiterOpenings.map((o) => o._id).join(',')],
    queryFn: async () => {
      const all = await Promise.all(
        recruiterOpenings.map(async (op) => {
          try {
            const res = await applicationService.getApplicationsByOpening(op._id);
            return res.applications || [];
          } catch {
            return [];
          }
        })
      );
      return all.flat();
    },
    enabled: role === 'recruiter' && recruiterOpenings.length > 0,
  });

  const isConvsLoading =
    (role === 'student' && isMyAppsLoading) ||
    (role === 'recruiter' && (isOpeningsLoading || isRecruiterAppsLoading));

  const convsError =
    role === 'student' ? myAppsError : openingsError || recruiterAppsError;

  const refetchConvs = () => {
    if (role === 'student') {
      refetchMyApps();
    } else if (role === 'recruiter') {
      refetchOpenings();
      if (recruiterOpenings.length > 0) refetchRecruiterApps();
    }
  };

  // 2. Derive active application ID
  const fallbackAppId = useMemo(() => {
    if (role === 'student') {
      const apps = (myAppsData?.applications || []).filter(
        (a) => a.status === 'shortlisted' || a.status === 'accepted'
      );
      return apps[0]?._id || null;
    }
    if (role === 'recruiter') {
      const apps = (recruiterAppsData || []).filter(
        (a) => a.status === 'shortlisted' || a.status === 'accepted'
      );
      return apps[0]?._id || null;
    }
    return null;
  }, [role, myAppsData, recruiterAppsData]);

  const activeAppId = routeAppId || selectedAppId || fallbackAppId;

  // 3. Fetch current application details if activeAppId exists
  const { data: currentAppData } = useQuery({
    queryKey: ['application', activeAppId],
    queryFn: () => applicationService.getApplicationById(activeAppId),
    enabled: !!activeAppId,
  });

  const currentApplication = currentAppData?.application;

  // Build active conversations list
  const conversationsList = useMemo(() => {
    let list = [];
    if (role === 'student') {
      const apps = myAppsData?.applications || [];
      list = apps.filter(
        (a) => a.status === 'shortlisted' || a.status === 'accepted'
      );
    } else if (role === 'recruiter') {
      const apps = recruiterAppsData || [];
      list = apps.filter(
        (a) => a.status === 'shortlisted' || a.status === 'accepted'
      );
    }

    if (
      currentApplication &&
      !list.some((a) => a._id === currentApplication._id)
    ) {
      list = [currentApplication, ...list];
    }

    return list;
  }, [role, myAppsData, recruiterAppsData, currentApplication]);

  // 4. Fetch message history for active application
  const {
    data: messagesData,
    isLoading: isMessagesLoading,
    error: messagesError,
    refetch: refetchMessages,
  } = useQuery({
    queryKey: ['messages', activeAppId],
    queryFn: () => messageService.getMessageHistory(activeAppId),
    enabled: !!activeAppId,
  });

  // Combine fetched messages with newly received socket messages
  const liveMessages = useMemo(() => {
    const history = messagesData?.messages || [];
    const map = new Map();
    history.forEach((m) => map.set(m._id, m));
    incomingMessages.forEach((m) => {
      if (m.applicationId === activeAppId) {
        map.set(m._id, m);
      }
    });
    return Array.from(map.values()).sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
  }, [messagesData, incomingMessages, activeAppId]);

  // 5. Socket.IO Room Management, Real-time Messages, Typing, & Presence Wiring
  useEffect(() => {
    setIsOtherUserTyping(false);
    setOtherUserTypingName('');
    setOnlineUsers(new Set());

    if (!socket || !isConnected || !activeAppId) return;

    socket.emit('join_room', { applicationId: activeAppId });

    const handleJoinedRoom = (data) => {
      if (
        data?.applicationId === activeAppId &&
        Array.isArray(data.onlineUserIds)
      ) {
        setOnlineUsers(new Set(data.onlineUserIds.map(String)));
      }
    };

    const handleUserOnline = (data) => {
      if (data?.applicationId === activeAppId && data?.userId) {
        setOnlineUsers((prev) => new Set([...prev, String(data.userId)]));
      }
    };

    const handleUserOffline = (data) => {
      if (data?.applicationId === activeAppId && data?.userId) {
        setOnlineUsers((prev) => {
          const next = new Set(prev);
          next.delete(String(data.userId));
          return next;
        });
      }
    };

    const handleReceiveMessage = (newMessage) => {
      if (newMessage && newMessage.applicationId === activeAppId) {
        setIncomingMessages((prev) => {
          if (prev.some((m) => m._id === newMessage._id)) return prev;
          return [...prev, newMessage];
        });
        setIsOtherUserTyping(false);
      }
    };

    const handleTyping = (data) => {
      if (
        data?.applicationId === activeAppId &&
        String(data?.userId) !== String(currentUserId)
      ) {
        setIsOtherUserTyping(true);
        setOtherUserTypingName(data?.name || '');
      }
    };

    const handleStopTyping = (data) => {
      if (
        data?.applicationId === activeAppId &&
        String(data?.userId) !== String(currentUserId)
      ) {
        setIsOtherUserTyping(false);
      }
    };

    socket.on('joined_room', handleJoinedRoom);
    socket.on('user_online', handleUserOnline);
    socket.on('user_offline', handleUserOffline);
    socket.on('receive_message', handleReceiveMessage);
    socket.on('typing', handleTyping);
    socket.on('stop_typing', handleStopTyping);

    const handleBeforeUnload = () => {
      socket.emit('leave_room', { applicationId: activeAppId });
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handleBeforeUnload);
      socket.emit('leave_room', { applicationId: activeAppId });
      socket.off('joined_room', handleJoinedRoom);
      socket.off('user_online', handleUserOnline);
      socket.off('user_offline', handleUserOffline);
      socket.off('receive_message', handleReceiveMessage);
      socket.off('typing', handleTyping);
      socket.off('stop_typing', handleStopTyping);
    };
  }, [socket, isConnected, activeAppId, currentUserId]);

  useEffect(() => {
    return () => {
      if (idleStopTypingTimeoutRef.current) {
        clearTimeout(idleStopTypingTimeoutRef.current);
      }
      if (isCurrentlyTypingRef.current && socket && isConnected && activeAppId) {
        socket.emit('stop_typing', { applicationId: activeAppId });
        isCurrentlyTypingRef.current = false;
        lastTypingEmitRef.current = 0;
      }
    };
  }, [activeAppId, socket, isConnected]);

  // Auto-scroll messages container ONLY (never scroll the outer window header away)
  useEffect(() => {
    const el = messagesContainerRef.current;
    if (!el) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (typeof el.scrollTo === 'function') {
      el.scrollTo({
        top: el.scrollHeight,
        behavior: prefersReduced ? 'auto' : 'smooth',
      });
    } else {
      el.scrollTop = el.scrollHeight;
    }
  }, [liveMessages, isOtherUserTyping]);

  const handleInputChange = (e) => {
    const val = e.target.value;
    setInputMessage(val);
    setSendError(null);

    if (!socket || !isConnected || !activeAppId) return;

    if (val.trim()) {
      const now = Date.now();
      if (now - lastTypingEmitRef.current >= 2000) {
        socket.emit('typing', { applicationId: activeAppId });
        lastTypingEmitRef.current = now;
        isCurrentlyTypingRef.current = true;
      }

      if (idleStopTypingTimeoutRef.current) {
        clearTimeout(idleStopTypingTimeoutRef.current);
      }
      idleStopTypingTimeoutRef.current = setTimeout(() => {
        if (isCurrentlyTypingRef.current) {
          socket.emit('stop_typing', { applicationId: activeAppId });
          isCurrentlyTypingRef.current = false;
          lastTypingEmitRef.current = 0;
        }
      }, 2500);
    } else {
      if (idleStopTypingTimeoutRef.current) {
        clearTimeout(idleStopTypingTimeoutRef.current);
      }
      if (isCurrentlyTypingRef.current) {
        socket.emit('stop_typing', { applicationId: activeAppId });
        isCurrentlyTypingRef.current = false;
        lastTypingEmitRef.current = 0;
      }
    }
  };

  const handleInputBlur = () => {
    if (idleStopTypingTimeoutRef.current) {
      clearTimeout(idleStopTypingTimeoutRef.current);
    }
    if (isCurrentlyTypingRef.current && socket && isConnected && activeAppId) {
      socket.emit('stop_typing', { applicationId: activeAppId });
      isCurrentlyTypingRef.current = false;
      lastTypingEmitRef.current = 0;
    }
  };

  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    const trimmed = inputMessage.trim();
    if (!trimmed || !activeAppId) return;

    setInputMessage('');
    setSendError(null);

    if (idleStopTypingTimeoutRef.current) {
      clearTimeout(idleStopTypingTimeoutRef.current);
    }
    if (isCurrentlyTypingRef.current && socket && isConnected && activeAppId) {
      socket.emit('stop_typing', { applicationId: activeAppId });
      isCurrentlyTypingRef.current = false;
      lastTypingEmitRef.current = 0;
    }

    if (socket && isConnected) {
      socket.emit(
        'send_message',
        { applicationId: activeAppId, text: trimmed },
        (response) => {
          if (response?.success && response?.message) {
            setIncomingMessages((prev) => {
              if (prev.some((m) => m._id === response.message._id)) return prev;
              return [...prev, response.message];
            });
          } else if (response?.error) {
            setSendError(response.error);
          }
        }
      );
    } else {
      try {
        const res = await messageService.sendMessage(activeAppId, trimmed);
        if (res.message) {
          setIncomingMessages((prev) => [...prev, res.message]);
        }
      } catch (err) {
        setSendError(
          err.response?.data?.message || 'Could not send message. Please retry.'
        );
        setInputMessage(trimmed);
      }
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleSelectConversation = (convId) => {
    setSelectedAppId(convId);
    navigate(`/chat/${convId}`);
  };

  const handleMobileBack = () => {
    setSelectedAppId(null);
    navigate('/chat');
  };

  const opening = currentApplication?.openingId || {};
  const studentUser = currentApplication?.studentId || {};

  const partnerUserId =
    role === 'student'
      ? (
          opening.recruiterId?._id ||
          opening.recruiterId?.id ||
          opening.recruiterId
        )?.toString()
      : (studentUser._id || studentUser.id || studentUser)?.toString();

  const isPartnerOnline = Boolean(
    partnerUserId && onlineUsers.has(String(partnerUserId))
  );

  const partnerName =
    role === 'student'
      ? opening.companyName || opening.recruiterId?.name || 'Hiring Team'
      : studentUser.name || 'Student Candidate';

  const partnerRoleTitle = opening.title || 'Engineering role';
  const matchScore =
    typeof currentApplication?.matchScore === 'number'
      ? currentApplication.matchScore
      : null;

  const filteredConversations = conversationsList.filter((conv) => {
    if (!debouncedSearchFilter.trim()) return true;
    const term = debouncedSearchFilter.toLowerCase();
    const candidateName = conv.studentId?.name || '';
    const jobTitle = conv.openingId?.title || '';
    const company =
      conv.openingId?.companyName || conv.openingId?.recruiterId?.name || '';
    return (
      candidateName.toLowerCase().includes(term) ||
      jobTitle.toLowerCase().includes(term) ||
      company.toLowerCase().includes(term)
    );
  });

  const formatMessageTime = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const emptyChatActionTo =
    role === 'student'
      ? '/student/applications'
      : role === 'recruiter'
      ? '/recruiter/dashboard'
      : '/admin/dashboard';
  const emptyChatActionLabel =
    role === 'student' ? 'View applications' : 'Go to dashboard';

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-6 w-full flex flex-col gap-4">
      <div className="flex flex-col md:flex-row items-stretch gap-4 min-h-[calc(100vh-180px)] md:h-[calc(100vh-150px)]">
        {/* Left Sidebar: Conversations List (shown on mobile when !mobileShowThread, always on md+) */}
        <Card
          as="aside"
          padding="md"
          aria-label="Conversations"
          className={`${
            mobileShowThread ? 'hidden md:flex' : 'flex'
          } w-full md:w-[310px] lg:w-[350px] shrink-0 flex-col gap-4 overflow-hidden`}
        >
          <div className="flex items-center justify-between gap-3">
            <h1 className="font-display text-[24px] font-extrabold tracking-[-0.03em] text-[#121212]">
              Messages
            </h1>
            <span className="font-mono text-xs text-[#595959]">
              ( {conversationsList.length} )
            </span>
          </div>

          <div className="relative flex items-center">
            <label htmlFor="chat-search" className="sr-only">
              Search conversations
            </label>
            <span className="absolute left-3.5 text-[#595959] pointer-events-none">
              <SearchIcon />
            </span>
            <input
              id="chat-search"
              type="search"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Search conversations"
              className="tm-input w-full pl-10"
            />
          </div>

          <div className="flex-1 overflow-y-auto flex flex-col gap-1.5 min-h-0 pr-0.5">
            {isConvsLoading ? (
              <Skeleton variant="line" count={4} className="pt-2" />
            ) : convsError ? (
              <div className="p-4 rounded-[18px] border-[1.5px] border-[#ba1a1a] text-[#ba1a1a] flex flex-col gap-3">
                <p className="text-[13px] font-medium">
                  Couldn’t load conversations.
                </p>
                <Button variant="outline" onClick={refetchConvs}>
                  Retry
                </Button>
              </div>
            ) : filteredConversations.length === 0 ? (
              <p className="p-3 font-body text-[14px] text-[#595959]">
                {conversationsList.length === 0
                  ? 'No conversations yet.'
                  : 'No conversations match your search.'}
              </p>
            ) : (
              filteredConversations.map((conv) => {
                const isSelected = conv._id === activeAppId;
                const cOpening = conv.openingId || {};
                const cStudent = conv.studentId || {};
                const cName =
                  role === 'student'
                    ? cOpening.companyName ||
                      cOpening.recruiterId?.name ||
                      'Hiring Team'
                    : cStudent.name || 'Candidate';
                const cRole = cOpening.title || 'Engineering role';

                return (
                  <button
                    key={conv._id}
                    type="button"
                    aria-current={isSelected ? 'true' : undefined}
                    onClick={() => handleSelectConversation(conv._id)}
                    className={`w-full text-left px-3.5 py-3 min-h-[44px] flex flex-col gap-1 transition-colors cursor-pointer rounded-[14px] ${
                      isSelected
                        ? 'bg-[#f3f3f3] border-l-[3px] border-l-[#121212] pl-3'
                        : 'hover:bg-[#f9f9f9] border-l-[3px] border-l-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <span className="font-display font-bold text-[15px] text-[#121212] truncate">
                        {cName}
                      </span>
                      <StatusBadge status={conv.status} className="text-[11px] px-2 py-0.5" />
                    </div>
                    <span className="font-body text-[13px] text-[#595959] truncate">
                      {cRole}
                    </span>
                    {typeof conv.matchScore === 'number' && (
                      <span className="font-mono text-[11px] text-[#595959]">
                        {conv.matchScore}% match
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </Card>

        {/* Right Main Thread Area (shown on mobile when mobileShowThread, always on md+) */}
        <section
          aria-label="Message thread"
          className={`${
            mobileShowThread ? 'flex' : 'hidden md:flex'
          } flex-1 min-w-0 flex-col gap-3 min-h-0`}
        >
          {activeAppId ? (
            <>
              {/* Header Card matching design-reference/Chat.html */}
              <Card
                padding="sm"
                className="flex items-center justify-between gap-3 flex-none"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {/* Mobile Back Button */}
                  <button
                    type="button"
                    onClick={handleMobileBack}
                    aria-label="Back to conversations"
                    className="md:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] -ml-2 rounded-full text-[#121212] hover:bg-[#f3f3f3] cursor-pointer shrink-0"
                  >
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12.5 15l-5-5 5-5" />
                    </svg>
                  </button>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display font-extrabold text-[18px] sm:text-[20px] tracking-[-0.02em] text-[#121212] truncate">
                        {partnerName}
                      </h2>
                      <PresenceBadge online={isPartnerOnline} />
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-[#595959]">
                      <span className="truncate">{partnerRoleTitle}</span>
                      {matchScore !== null && (
                        <span className="font-mono text-xs">
                          · {matchScore}% match
                        </span>
                      )}
                      {role === 'recruiter' && studentUser._id ? (
                        <Link
                          to={`/recruiter/candidates/${studentUser._id}?openingId=${opening._id}`}
                          className="inline-flex items-center min-h-[44px] px-1 font-mono text-xs text-[#0041c9] hover:text-[#121212] underline"
                        >
                          View candidate
                        </Link>
                      ) : opening._id ? (
                        <Link
                          to={`/student/openings/${opening._id}`}
                          className="inline-flex items-center min-h-[44px] px-1 font-mono text-xs text-[#0041c9] hover:text-[#121212] underline"
                        >
                          View opening
                        </Link>
                      ) : null}
                    </div>
                  </div>
                </div>

                {matchScore !== null && (
                  <div className="hidden sm:block shrink-0">
                    <MatchTile
                      score={matchScore}
                      breakdown={currentApplication?.matchBreakdown || null}
                      size={44}
                    />
                  </div>
                )}
              </Card>

              {/* Messages List */}
              <div
                ref={messagesContainerRef}
                className="flex-1 overflow-y-auto px-1 sm:px-2 py-2 flex flex-col gap-3 min-h-[260px]"
              >
                {isMessagesLoading ? (
                  <Card padding="lg">
                    <Skeleton variant="line" count={4} />
                  </Card>
                ) : messagesError ? (
                  <EmptyState
                    title="Couldn’t load messages"
                    description={
                      messagesError.response?.data?.message ||
                      'Check your connection and retry.'
                    }
                    actionLabel="Retry"
                    onAction={() => refetchMessages()}
                  />
                ) : liveMessages.length === 0 ? (
                  <EmptyState
                    title="No messages yet"
                    description="Send a message below to start the conversation."
                    showTile={false}
                  />
                ) : (
                  liveMessages.map((msg) => {
                    const isOwn =
                      msg.senderId?._id === currentUserId ||
                      msg.senderId?.id === currentUserId ||
                      msg.senderId === currentUserId;

                    return (
                      <div
                        key={msg._id || msg.timestamp}
                        className={`flex flex-col gap-1 max-w-[85%] sm:max-w-[70%] ${
                          isOwn ? 'self-end items-end' : 'self-start items-start'
                        }`}
                      >
                        <p
                          className={`px-4 py-3 rounded-[22px] font-body text-[15px] leading-snug break-words ${
                            isOwn
                              ? 'bg-[#121212] text-white'
                              : 'bg-white border border-[#e5e5e5] text-[#121212]'
                          }`}
                        >
                          {msg.text}
                        </p>
                        <span className="font-mono text-[11px] text-[#595959] px-1">
                          {isOwn ? 'You' : msg.senderId?.name || partnerName} ·{' '}
                          {formatMessageTime(msg.timestamp)}
                        </span>
                      </div>
                    );
                  })
                )}

              </div>

              {/* Typing Indicator */}
              {isOtherUserTyping && (
                <div
                  role="status"
                  aria-live="polite"
                  className="self-start inline-flex items-center gap-2 px-3.5 py-1.5 rounded-[40px] bg-white border border-[#dcdcdc] font-mono text-xs text-[#595959]"
                >
                  <span>{otherUserTypingName || partnerName} is typing</span>
                  <span className="inline-flex gap-1" aria-hidden="true">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#595959] animate-pulse" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#595959] animate-pulse" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#595959] animate-pulse" />
                  </span>
                </div>
              )}

              {/* Send Error */}
              {sendError && (
                <div
                  role="alert"
                  className="px-4 py-2.5 rounded-[14px] border-[1.5px] border-[#ba1a1a] text-[#ba1a1a] text-[13px]"
                >
                  {sendError}
                </div>
              )}

              {/* Composer */}
              <form
                onSubmit={handleSendMessage}
                className="flex items-center gap-2.5 flex-none pt-1"
              >
                <label htmlFor="chat-message-input" className="sr-only">
                  Message
                </label>
                <input
                  id="chat-message-input"
                  type="text"
                  value={inputMessage}
                  onChange={handleInputChange}
                  onBlur={handleInputBlur}
                  onKeyDown={handleKeyDown}
                  placeholder="Write a message"
                  className="tm-input flex-1 min-w-0"
                />
                <Button
                  type="submit"
                  disabled={!inputMessage.trim()}
                  className="shrink-0"
                >
                  Send
                </Button>
              </form>
            </>
          ) : isConvsLoading ? (
            <Card padding="lg" className="flex-1">
              <Skeleton variant="line" count={5} />
            </Card>
          ) : convsError ? (
            <EmptyState
              title="Couldn’t load messages"
              description={
                convsError.response?.data?.message ||
                'Check your connection and retry.'
              }
              actionLabel="Retry"
              onAction={refetchConvs}
            />
          ) : (
            <EmptyState
              title="No messages yet"
              description={
                role === 'student'
                  ? 'Chat opens when a recruiter shortlists you.'
                  : 'Shortlist a candidate to start a conversation.'
              }
              actionLabel={emptyChatActionLabel}
              actionTo={emptyChatActionTo}
              className="flex-1 justify-center"
            />
          )}
        </section>
      </div>
    </div>
  );
}

export default InterviewChat;
