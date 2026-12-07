/**
 * Typed PrepSage AI API client matching FastAPI contracts & CSRF double-submit cookie.
 */

export function getCookie(name) {
  const match = document.cookie.match(new RegExp('(?:^|; )' + name.replace(/([.$?*|{}()[\]\\/+^])/g, '\\$1') + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : '';
}

export class ApiError extends Error {
  constructor(message, status, fields = null, payload = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
    this.payload = payload;
  }
}

async function request(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers || {});
  const isFormData = options.body instanceof FormData;

  if (!isFormData && options.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = getCookie('prepsage_csrf');
    if (csrf) {
      headers.set('x-prepsage-csrf', csrf);
    }
  }

  const response = await fetch(path, {
    ...options,
    method,
    headers,
    credentials: 'same-origin',
    body: isFormData || options.body === undefined || typeof options.body === 'string'
      ? options.body
      : JSON.stringify(options.body),
  });

  const contentType = response.headers.get('content-type') || '';
  let data = null;
  if (contentType.includes('application/json')) {
    data = await response.json().catch(() => null);
  } else {
    data = await response.text().catch(() => null);
  }

  if (!response.ok) {
    let message = 'Something went wrong. Please try again.';
    let fields = null;
    if (data && typeof data === 'object') {
      if (typeof data.detail === 'string') {
        message = data.detail;
      } else if (data.detail && typeof data.detail === 'object') {
        message = data.detail.message || message;
        fields = data.detail.fields || null;
      } else if (Array.isArray(data.detail) && data.detail.length) {
        message = data.detail.map((item) => item.msg || item.message).filter(Boolean).join(' ');
      } else if (data.message) {
        message = data.message;
      }
    }
    throw new ApiError(message, response.status, fields, data);
  }

  return data;
}

export function newIdempotencyKey(prefix = 'ps') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const api = {
  // Health & Reference
  getHealth: () => request('/api/health'),
  getProvidersHealth: () => request('/api/health/providers'),
  getLanguages: () => request('/api/languages'),
  getDebateFormats: () => request('/api/debate/formats'),
  getDebateScale: () => request('/api/debate/scale'),

  // Auth & Account
  register: (payload) => request('/api/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: payload }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  verifyEmail: (token) => request(`/api/auth/verify-email?token=${encodeURIComponent(token)}`),
  getMe: () => request('/api/auth/me'),
  getProgress: () => request('/api/progress'),
  updateAccount: (payload) => request('/api/account', { method: 'PUT', body: payload }),
  changePassword: (payload) => request('/api/account/password', { method: 'POST', body: payload }),
  revokeOtherSessions: () => request('/api/account/sessions/revoke', { method: 'POST' }),
  setTourCompleted: (completed = true) =>
    request('/api/account/tour', { method: 'POST', body: { completed } }),
  bootstrapAdmin: (email, token) =>
    request('/api/auth/bootstrap-admin', {
      method: 'POST',
      headers: {
        'x-prepsage-bootstrap-token': token,
        'x-prepsage-admin-email': email,
      },
    }),

  // Home, Onboarding, Goals, Tasks, Documents
  getHome: () => request('/api/home'),
  saveOnboarding: (payload) => request('/api/onboarding', { method: 'POST', body: payload }),
  createGoal: (payload) => request('/api/goals', { method: 'POST', body: payload }),
  updateGoal: (goalId, payload) => request(`/api/goals/${goalId}`, { method: 'PUT', body: payload }),
  patchGoalStatus: (goalId, status) => request(`/api/goals/${goalId}`, { method: 'PATCH', body: { status } }),
  createTask: (payload) => request('/api/tasks', { method: 'POST', body: payload }),
  patchTaskStatus: (taskId, status) => request(`/api/tasks/${taskId}`, { method: 'PATCH', body: { status } }),
  getDocuments: (limit = 50, offset = 0) => request(`/api/documents?limit=${limit}&offset=${offset}`),
  uploadDocument: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return request('/api/documents', { method: 'POST', body: formData });
  },

  // Practice & Virtual Interview
  listPractice: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') query.set(k, String(v));
    });
    const qs = query.toString();
    return request(`/api/practice${qs ? `?${qs}` : ''}`);
  },
  startPractice: (payload, idempotencyKey) =>
    request('/api/practice', {
      method: 'POST',
      body: payload,
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {},
    }),
  getPractice: (publicId) => request(`/api/practice/${encodeURIComponent(publicId)}`),
  submitPracticeAnswer: (publicId, payload, idempotencyKey) =>
    request(`/api/practice/${encodeURIComponent(publicId)}/answer`, {
      method: 'POST',
      body: payload,
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {},
    }),
  submitInterviewTurn: (publicId, payload, idempotencyKey) =>
    request(`/api/interview/${encodeURIComponent(publicId)}/turn`, {
      method: 'POST',
      body: payload,
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {},
    }),
  patchPracticeStatus: (publicId, payload) =>
    request(`/api/practice/${encodeURIComponent(publicId)}`, {
      method: 'PATCH',
      body: payload,
    }),

  // Live Debate
  startLiveDebate: (payload, idempotencyKey) =>
    request('/api/live/debate/start', {
      method: 'POST',
      body: payload,
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {},
    }),
  sendDebateSpeech: (payload) =>
    request('/api/live/debate/speech', { method: 'POST', body: payload }),
  sendDebatePoi: (payload) =>
    request('/api/live/debate/poi', { method: 'POST', body: payload }),
  endLiveDebate: (publicId) =>
    request('/api/live/debate/end', { method: 'POST', body: { public_id: publicId } }),

  // Live Group Discussion
  startLiveGd: (payload, idempotencyKey) =>
    request('/api/live/gd/start', {
      method: 'POST',
      body: payload,
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {},
    }),
  sendGdMessage: (publicId, message) =>
    request('/api/live/gd/message', { method: 'POST', body: { public_id: publicId, message } }),
  endLiveGd: (publicId) =>
    request('/api/live/gd/end', { method: 'POST', body: { public_id: publicId } }),

  // Multiplayer Rooms
  listMultiplayerRooms: () => request('/api/multiplayer/rooms'),
  createMultiplayerRoom: (payload) =>
    request('/api/multiplayer/rooms', { method: 'POST', body: payload }),
  joinMultiplayerRoom: (payload) =>
    request('/api/multiplayer/rooms/join', { method: 'POST', body: payload }),
  getMultiplayerRoom: (publicId) =>
    request(`/api/multiplayer/rooms/${encodeURIComponent(publicId)}`),
  heartbeatMultiplayerRoom: (publicId) =>
    request(`/api/multiplayer/rooms/${encodeURIComponent(publicId)}/heartbeat`, { method: 'POST' }),
  sendMultiplayerTurn: (publicId, payload) =>
    request(`/api/multiplayer/rooms/${encodeURIComponent(publicId)}/turn`, { method: 'POST', body: payload }),
  leaveMultiplayerRoom: (publicId) =>
    request(`/api/multiplayer/rooms/${encodeURIComponent(publicId)}/leave`, { method: 'POST' }),
  finishMultiplayerRoom: (publicId) =>
    request(`/api/multiplayer/rooms/${encodeURIComponent(publicId)}/finish`, { method: 'POST' }),

  // Coach & Context Guidance
  sendCoachMessage: (payload) => request('/api/coach', { method: 'POST', body: payload }),
  getContextGuidance: (payload) => request('/api/context-guidance', { method: 'POST', body: payload }),

  // Speech STT & TTS
  transcribeAudio: (audioBlob, language = 'en') => {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'answer.webm');
    return request(`/api/speech/transcribe?language=${encodeURIComponent(language)}`, {
      method: 'POST',
      body: formData,
    });
  },
  synthesizeSpeech: (text, language = 'en', voice_profile = 'lisa') =>
    request('/api/speech/synthesize', {
      method: 'POST',
      body: { text, language, voice_profile },
    }),

  // Admin Operations Console
  getAdminOverview: () => request('/api/admin/overview'),
  getAdminProviderMetrics: () => request('/api/admin/provider-metrics'),
  getAdminLearners: (limit = 50, offset = 0) => request(`/api/admin/learners?limit=${limit}&offset=${offset}`),
  updateAdminLearner: (userId, payload) =>
    request(`/api/admin/learners/${userId}`, { method: 'PATCH', body: payload }),
  getAdminContent: (limit = 50, offset = 0) => request(`/api/admin/content?limit=${limit}&offset=${offset}`),
  createAdminContent: (payload) => request('/api/admin/content', { method: 'POST', body: payload }),
  updateAdminContent: (contentId, payload) =>
    request(`/api/admin/content/${contentId}`, { method: 'PUT', body: payload }),
  toggleAdminContent: (contentId, isActive) =>
    request(`/api/admin/content/${contentId}`, { method: 'PATCH', body: { is_active: isActive } }),
  getAdminSessions: (limit = 100, offset = 0) => request(`/api/admin/sessions?limit=${limit}&offset=${offset}`),
  getAdminAudit: (limit = 100, offset = 0) => request(`/api/admin/audit?limit=${limit}&offset=${offset}`),
  getAdminExportUrl: (kind) => `/api/admin/export/${encodeURIComponent(kind)}`,
};
