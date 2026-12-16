import { AnswerMode, AssignmentAnswerResult, AssignmentPayload, AssignmentRangeFilter, GameMode } from '../types';
import { childSafetyService } from './childSafetyService';
import { assignmentNotificationService, enableRemoteAssignmentNotifications } from './assignmentNotificationService';

export type ManagementProfile = {
  learnerId: string;
  token: string;
  linkedAt: string;
  displayName?: string;
};

export type ManagedAssignment = {
  id: string;
  sourceGroupId?: string | null;
  sourceGroupName?: string | null;
  version: number;
  title: string;
  description?: string | null;
  subject: string;
  unitId: string;
  unitLabel: string;
  targetCorrect: number;
  answerMode: string;
  gameMode: string;
  requirementType?: 'optional' | 'required' | string;
  enforcementLevel?: 'optional' | 'required' | 'launch_lock' | string;
  playMode?: 'free' | 'problem_only' | string;
  dueAt?: string | null;
  rewardEnabled: boolean;
  status: 'unopened' | 'in_progress' | 'completed' | string;
  correctCount: number;
  answeredCount: number;
  retryCorrectCount: number;
  units?: ManagedAssignmentUnit[];
};

type ManagedAssignmentUnit = {
  unitId: string;
  unitLabel: string;
  targetCorrect: number;
  answerMode?: string | null;
  filterSchemaVersion?: number | null;
  filters?: AssignmentRangeFilter | null;
  filterLabel?: string | null;
};

type ManagedAssignmentDetail = ManagedAssignment & {
  customProblems?: Array<{
    id: string;
    question: string;
    answer: string;
    options: string[];
    timeLimitSeconds?: number | null;
  }>;
};

export type ManagementRelationship = {
  groupId: string;
  groupName: string;
  groupType: string;
  organizationName: string;
  organizationType: string;
};

export type LearnerGroupInvitation = {
  organizationName: string;
  groupName: string;
  organizationType: 'family' | 'school';
  /** 招待受付が終了していても、タイトル画面へ戻るために表示できる。 */
  unavailableReason?: string;
  /** 現在の端末プロフィールが対象グループに所属済みか。 */
  alreadyJoined?: boolean;
};

type ProgressEvent = {
  eventId: string;
  assignmentId: string;
  assignmentVersion: number;
  problemKey: string;
  unitId: string;
  correct: boolean;
  isRetry: boolean;
  elapsedMs: number;
  occurredAt: string;
  platform: 'web' | 'steam' | 'ios' | 'android';
  schemaVersion: 1;
};

type LearningActivityEvent = {
  eventId: string;
  assignmentId?: string;
  source: 'assignment' | 'self_study';
  unitId: string;
  correct: boolean;
  isRetry: boolean;
  elapsedMs: number;
  occurredAt: string;
  platform: 'web' | 'steam' | 'ios' | 'android';
  schemaVersion: 1;
};

const PROFILE_KEY = 'learning_rogue_management_profile_v1';
const ASSIGNMENTS_KEY = 'learning_rogue_management_assignments_v1';
const PROGRESS_QUEUE_KEY = 'learning_rogue_management_progress_queue_v1';
const ACTIVITY_QUEUE_KEY = 'learning_rogue_management_activity_queue_v1';
const COMPLETION_QUEUE_KEY = 'learning_rogue_management_completion_queue_v1';
const CODE_LAB_RECEIPTS_KEY = 'learning_rogue_management_code_lab_receipts_v1';
const API_OVERRIDE_KEY = 'learning_rogue_management_api_v1';
const DEFAULT_API_URL = 'https://learning-rogue-management.yishigeict.chatgpt.site';

class ManagementRequestError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

const readJson = <T>(key: string, fallback: T): T => {
  if (typeof window === 'undefined') return fallback;
  try { return JSON.parse(window.localStorage.getItem(key) || '') as T; } catch { return fallback; }
};

const writeJson = (key: string, value: unknown) => {
  if (typeof window === 'undefined') return;
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { /* local persistence must not block play */ }
};

const getPlatform = (): ProgressEvent['platform'] => {
  const configured = String(import.meta.env.VITE_APP_PLATFORM || '').trim().toLowerCase();
  if (['web', 'steam', 'ios', 'android'].includes(configured)) return configured as ProgressEvent['platform'];
  const capacitor = (window as typeof window & { Capacitor?: { getPlatform?: () => string } }).Capacitor?.getPlatform?.();
  if (capacitor === 'ios' || capacitor === 'android') return capacitor;
  if (/steam/i.test(navigator.userAgent)) return 'steam';
  return 'web';
};

const getApiBase = () => {
  const override = typeof window === 'undefined' ? '' : window.localStorage.getItem(API_OVERRIDE_KEY)?.trim();
  const configured = String(import.meta.env.VITE_MANAGEMENT_API_URL || '').trim();
  return (override || configured || DEFAULT_API_URL).replace(/\/$/, '');
};

export const getManagementPortalUrl = () => getApiBase();

const request = async <T>(path: string, init: RequestInit = {}, token?: string): Promise<T> => {
  const response = await fetch(`${getApiBase()}${path}`, {
    ...init,
    headers: {
      'content-type': 'application/json',
      'x-learning-rogue-assignment-schema': '3',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(init.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({})) as T & { error?: string };
  if (!response.ok) throw new ManagementRequestError(data.error || '管理ポータルと通信できませんでした。', response.status);
  return data;
};

const fallbackModeForSubject = (subject: string): GameMode => {
  if (subject.includes('国語')) return GameMode.KOKUGO_G1_1;
  if (subject.includes('英語')) return GameMode.ENGLISH_G3_1;
  if (subject.includes('理科')) return GameMode.SCIENCE_3_1;
  if (subject.includes('社会')) return GameMode.SOCIAL_3_1;
  if (subject.includes('生活')) return GameMode.LIFE_1_1;
  return GameMode.MATH_G1_1;
};

const isManagedCurriculumMode = (unitId: string) =>
  /^(?:MATH_G|KOKUGO_G)[1-9]_U\d{2}$/.test(unitId) ||
  /^ENGLISH_G[3-9]_(?:U\d{2}|WORDS)$/.test(unitId) ||
  /^(?:LIFE_[12]|SCIENCE_[3-9]|SOCIAL_[3-9])_U\d{2}$/.test(unitId);

const resolveMode = (unitId: string, subject: string): GameMode => {
  const modes = new Set<string>(Object.values(GameMode));
  return modes.has(unitId) || isManagedCurriculumMode(unitId)
    ? unitId as GameMode
    : fallbackModeForSubject(subject);
};

export const isManagedAssignmentComplete = (assignment: ManagedAssignment) =>
  assignment.status === 'completed'
  || assignment.status === 'submitted'
  || Number(assignment.correctCount || 0) >= Math.max(1, Number(assignment.targetCorrect || 10));

export const isManagedAssignmentActive = (assignment: ManagedAssignment) => {
  if (!assignment.dueAt) return true;
  const dueTime = Date.parse(assignment.dueAt);
  return !Number.isFinite(dueTime) || dueTime >= Date.now();
};

const isCodeLabUnit = (id: string) => /^code-lab:lab-\d{3}$/.test(id);
const assignmentUnitIds = (assignment: ManagedAssignment) => assignment.units?.length
  ? assignment.units.map(unit => unit.unitId) : [assignment.unitId];
export const managedCodeLabUnits = (assignment: ManagedAssignment) => assignmentUnitIds(assignment).filter(isCodeLabUnit);
export const isManagedCodeLabAssignment = (assignment: ManagedAssignment) => assignmentUnitIds(assignment).every(isCodeLabUnit);

export const sortManagedAssignments = (items: ManagedAssignment[]) => [...items].sort((a, b) => {
  const priority = (assignment: ManagedAssignment) =>
    !isManagedAssignmentComplete(assignment) && isManagedAssignmentActive(assignment)
      ? assignment.enforcementLevel === 'launch_lock' ? 0 : assignment.enforcementLevel === 'required' || assignment.requirementType === 'required' ? 1 : 2
      : 3;
  const priorityDifference = priority(a) - priority(b);
  if (priorityDifference !== 0) return priorityDifference;
  const aCompleted = isManagedAssignmentComplete(a);
  const bCompleted = isManagedAssignmentComplete(b);
  if (aCompleted !== bCompleted) return aCompleted ? 1 : -1;
  return Date.parse(a.dueAt || '2999-12-31') - Date.parse(b.dueAt || '2999-12-31');
});

export const getNextRequiredManagedAssignment = (items: ManagedAssignment[]) =>
  sortManagedAssignments(items).find((assignment) =>
    assignment.enforcementLevel !== 'launch_lock'
    && !isManagedCodeLabAssignment(assignment)
    && (assignment.enforcementLevel === 'required' || assignment.requirementType === 'required')
    && isManagedAssignmentActive(assignment)
    && !isManagedAssignmentComplete(assignment),
  ) || null;

export const getNextLaunchLockedManagedAssignment = (items: ManagedAssignment[]) =>
  sortManagedAssignments(items).find((assignment) =>
    assignment.enforcementLevel === 'launch_lock'
    && !isManagedCodeLabAssignment(assignment)
    && isManagedAssignmentActive(assignment)
    && !isManagedAssignmentComplete(assignment),
  ) || null;

export const toAssignmentPayload = (assignment: ManagedAssignment): AssignmentPayload => {
  const managedUnits = assignment.units?.length ? assignment.units : [{
    unitId: assignment.unitId,
    unitLabel: assignment.unitLabel,
    targetCorrect: assignment.targetCorrect,
  }];
  if (managedUnits.some((unit) => Number(unit.filterSchemaVersion || 0) > 1)) {
    throw new Error('この課題の出題範囲を利用するには、学習ローグを最新版に更新してください。');
  }
  return {
    id: assignment.id,
    title: assignment.title,
    units: managedUnits.map((unit) => ({
      id: unit.unitId || `managed:${assignment.id}`,
      name: `${unit.unitLabel || assignment.subject}${unit.filterLabel ? `｜${unit.filterLabel}` : ''}`,
      modes: [resolveMode(unit.unitId, assignment.subject)],
      targetCorrect: Math.max(1, Number(unit.targetCorrect || 10)),
      answerMode: (['CHOICE', 'INPUT', 'WRITING'].includes(String(unit.answerMode || '').toUpperCase())
        ? String(unit.answerMode).toUpperCase()
        : ['INPUT', 'WRITING'].includes(String(assignment.answerMode || '').toUpperCase())
          ? String(assignment.answerMode).toUpperCase()
          : 'CHOICE') as AnswerMode,
      filterSchemaVersion: unit.filterSchemaVersion ? Number(unit.filterSchemaVersion) : undefined,
      filters: unit.filters && typeof unit.filters.kind === 'string' && Array.isArray(unit.filters.values)
        ? { kind: unit.filters.kind, values: unit.filters.values.map(String) }
        : null,
      filterLabel: unit.filterLabel || undefined,
    })),
    customProblems: [],
    dueAt: assignment.dueAt || '',
    requirementType: assignment.requirementType === 'required' ? 'required' : 'optional',
    enforcementLevel: assignment.enforcementLevel === 'launch_lock' ? 'launch_lock' : assignment.enforcementLevel === 'required' ? 'required' : 'optional',
    gameMode: assignment.enforcementLevel === 'launch_lock' || assignment.playMode === 'problem_only' ? 'CHALLENGE_ONLY' : 'FREE',
    answerMode: (['INPUT', 'WRITING'].includes(String(assignment.answerMode).toUpperCase())
      ? String(assignment.answerMode).toUpperCase()
      : 'CHOICE') as AnswerMode,
    createdAt: new Date().toISOString(),
    managementPortal: {
      version: Number(assignment.version || 1),
      unitId: managedUnits[0]?.unitId || assignment.unitId,
      subject: assignment.subject,
      description: assignment.description || undefined,
      rewardEnabled: assignment.rewardEnabled,
      requirementType: assignment.requirementType === 'required' ? 'required' : 'optional',
      enforcementLevel: assignment.enforcementLevel === 'launch_lock' ? 'launch_lock' : assignment.enforcementLevel === 'required' ? 'required' : 'optional',
      sourceGroupId: assignment.sourceGroupId || undefined,
      sourceGroupName: assignment.sourceGroupName || undefined,
    },
  };
};

const toDetailedAssignmentPayload = (assignment: ManagedAssignmentDetail): AssignmentPayload => ({
  ...toAssignmentPayload(assignment),
  units: assignment.customProblems?.length ? [] : toAssignmentPayload(assignment).units,
  customProblems: (assignment.customProblems || []).map(({ id, question, answer, options, timeLimitSeconds }) => ({
    id,
    question,
    answer,
    options,
    timeLimitSeconds,
  })),
  customTargetCorrect: assignment.customProblems?.length ? Math.max(1, Number(assignment.targetCorrect || assignment.customProblems.length)) : undefined,
  gameMode: toAssignmentPayload(assignment).gameMode,
});

const makeEventId = () => typeof crypto !== 'undefined' && 'randomUUID' in crypto
  ? crypto.randomUUID()
  : `progress-${Date.now()}-${Math.random().toString(36).slice(2)}`;

const getQueue = () => readJson<ProgressEvent[]>(PROGRESS_QUEUE_KEY, []).filter(Boolean).slice(-300);
const saveQueue = (queue: ProgressEvent[]) => writeJson(PROGRESS_QUEUE_KEY, queue.slice(-300));
const getActivityQueue = () => readJson<LearningActivityEvent[]>(ACTIVITY_QUEUE_KEY, []).filter(Boolean).slice(-500);
const saveActivityQueue = (queue: LearningActivityEvent[]) => writeJson(ACTIVITY_QUEUE_KEY, queue.slice(-500));
const getCompletionQueue = () => Array.from(new Set(readJson<string[]>(COMPLETION_QUEUE_KEY, []).filter((id) => typeof id === 'string' && id)));
const saveCompletionQueue = (queue: string[]) => writeJson(COMPLETION_QUEUE_KEY, Array.from(new Set(queue)).slice(-100));

const clearLocalLink = () => {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(PROFILE_KEY);
  window.localStorage.removeItem(ASSIGNMENTS_KEY);
  window.localStorage.removeItem(PROGRESS_QUEUE_KEY);
  window.localStorage.removeItem(ACTIVITY_QUEUE_KEY);
  window.localStorage.removeItem(COMPLETION_QUEUE_KEY);
  window.localStorage.removeItem(CODE_LAB_RECEIPTS_KEY);
};

export const managementPortalService = {
  getProfile: () => readJson<ManagementProfile | null>(PROFILE_KEY, null),
  getCachedAssignments: () => readJson<ManagedAssignment[]>(ASSIGNMENTS_KEY, []),
  getLearnerInvitationToken: () => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('learnerInvite')?.trim() || '';
  },
  clearLearnerInvitationToken: () => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.delete('learnerInvite');
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  },

  async fetchLearnerInvitation(token: string) {
    const result = await request<{ invitation: LearnerGroupInvitation; unavailableReason?: string; alreadyJoined?: boolean }>(
      `/api/group-invitations/${encodeURIComponent(token)}/learner`,
      {},
      this.getProfile()?.token,
    );
    result.invitation.unavailableReason = result.unavailableReason;
    result.invitation.alreadyJoined = Boolean(result.alreadyJoined);
    return result.invitation;
  },

  async joinLearnerInvitation(token: string, input: { displayName: string; attendanceNumber: string }) {
    const currentProfile = this.getProfile();
    const result = await request<{
      displayName: string;
      code?: string;
      alreadyLinked?: boolean;
      organizationType: 'family' | 'school';
    }>(`/api/group-invitations/${encodeURIComponent(token)}/learner`, {
      method: 'POST',
      // 氏名・出席番号は年齢に関係なく任意入力として送信する。
      // 年齢区分は学習集計の許可判定にだけ使い、名簿情報を匿名化する理由にはしない。
      body: JSON.stringify({
        displayName: input.displayName || '',
        attendanceNumber: input.attendanceNumber || '',
      }),
    }, currentProfile?.token);
    if (result.alreadyLinked && currentProfile) {
      const profile = { ...currentProfile, displayName: result.displayName || currentProfile.displayName };
      writeJson(PROFILE_KEY, profile);
      if (childSafetyService.isChild()) {
        childSafetyService.authorizeLearningAggregation(result.organizationType === 'family' ? 'guardian' : 'school');
      }
      return profile;
    }
    if (!result.code) throw new Error('端末連携を完了できませんでした。');
    const profile = await this.linkDevice(result.code);
    if (childSafetyService.isChild()) {
      childSafetyService.authorizeLearningAggregation(result.organizationType === 'family' ? 'guardian' : 'school');
    }
    return profile;
  },

  async linkDevice(code: string) {
    const result = await request<{ learnerToken: string; learnerId: string; linkedAt: string }>('/api/v1/learner-devices/link', {
      method: 'POST',
      body: JSON.stringify({ code: code.replace(/\s/g, '').toUpperCase(), platform: getPlatform() }),
    });
    const profile: ManagementProfile = { learnerId: result.learnerId, token: result.learnerToken, linkedAt: result.linkedAt };
    writeJson(PROFILE_KEY, profile);
    try {
      const relationships = await this.fetchRelationships();
      profile.displayName = relationships.learner.displayName;
      writeJson(PROFILE_KEY, profile);
      if (childSafetyService.isChild()) {
        childSafetyService.authorizeLearningAggregation(
          relationships.relationships.some((item) => item.organizationType === 'family') ? 'guardian' : 'school',
        );
      }
    } catch { /* the token is still valid even if the label lookup is offline */ }
    return profile;
  },

  async unlinkDevice() {
    const profile = this.getProfile();
    if (!profile) { clearLocalLink(); return; }
    await request('/api/v1/learner-devices/revoke-current', { method: 'POST', body: '{}' }, profile.token);
    clearLocalLink();
    childSafetyService.revokeLearningAggregation();
  },

  async enableAssignmentPushNotifications() {
    const profile = this.getProfile();
    if (!profile) return false;
    return enableRemoteAssignmentNotifications(({ provider, token }) => request('/api/v1/learner/notification-token', {
      method: 'POST',
      body: JSON.stringify({ provider, token }),
    }, profile.token));
  },

  async revokeLearningConsent() {
    const profile = this.getProfile();
    if (!profile) {
      childSafetyService.revokeLearningAggregation();
      return;
    }
    await request('/api/v1/learner/consent/revoke', { method: 'POST', body: '{}' }, profile.token);
    childSafetyService.revokeLearningAggregation();
  },

  async fetchAssignments() {
    const profile = this.getProfile();
    if (!profile) throw new Error('管理ポータルとの端末連携が必要です。');
    const result = await request<{ assignments: ManagedAssignment[] }>('/api/v1/learner/assignments', {}, profile.token);
    writeJson(ASSIGNMENTS_KEY, result.assignments);
    await assignmentNotificationService.observeAssignments(profile.learnerId, result.assignments);
    return result.assignments;
  },

  async fetchAssignmentPayload(assignmentId: string) {
    const profile = this.getProfile();
    if (!profile) throw new Error('管理ポータルとの端末連携が必要です。');
    const result = await request<{ assignment: ManagedAssignmentDetail }>(`/api/v1/learner/assignments/${encodeURIComponent(assignmentId)}`, {}, profile.token);
    // Problem illustrations are intentionally not loaded here. The learner UI
    // renders only the dynamic `visual` field for problem visuals.
    return toDetailedAssignmentPayload(result.assignment);
  },

  async fetchRelationships() {
    const profile = this.getProfile();
    if (!profile) throw new Error('管理ポータルとの端末連携が必要です。');
    return request<{ learner: { id: string; displayName: string }; relationships: ManagementRelationship[] }>('/api/v1/learner/relationships', {}, profile.token);
  },

  queueAnswer(assignment: AssignmentPayload, result: AssignmentAnswerResult) {
    if (!assignment.managementPortal || !this.getProfile() || !childSafetyService.canUseLearningAggregation()) return;
    const event: ProgressEvent = {
      eventId: makeEventId(),
      assignmentId: assignment.id,
      assignmentVersion: assignment.managementPortal.version,
      problemKey: String(result.problemKey || result.problemId || `${result.mode}:${Date.now()}`).slice(0, 160),
      unitId: assignment.units.find((unit) => unit.modes.includes(result.mode))?.id || assignment.managementPortal.unitId || assignment.units[0]?.id || result.mode,
      correct: result.correct,
      isRetry: Boolean(result.isRetry),
      elapsedMs: Math.max(0, Math.round(result.elapsedMs || 0)),
      occurredAt: new Date().toISOString(),
      platform: getPlatform(),
      schemaVersion: 1,
    };
    saveQueue([...getQueue(), event]);
    void this.flushProgress();
  },

  queueCodeLabCompletion(assignmentId:string,unitId:string,elapsedMs:number) {
    const profile=this.getProfile();
    if(!isCodeLabUnit(unitId)||!profile||!childSafetyService.canUseLearningAggregation())return false;
    const assignment=this.getCachedAssignments().find(row=>row.id===assignmentId&&managedCodeLabUnits(row).includes(unitId));
    if(!assignment||!isManagedAssignmentActive(assignment))return false;
    if(assignment.status==='completed'||assignment.status==='submitted')return true;
    const eventId=`code-lab:${profile.learnerId}:${assignment.id}:${assignment.version}:${unitId}`;
    const queue=getQueue();
    if(!queue.some(row=>row.eventId===eventId))saveQueue([...queue,{
      eventId,assignmentId,assignmentVersion:assignment.version,problemKey:unitId,unitId,correct:true,isRetry:false,
      elapsedMs:Number.isFinite(elapsedMs)?Math.max(0,Math.round(elapsedMs)):0,occurredAt:new Date().toISOString(),platform:getPlatform(),schemaVersion:1,
    }]);
    const receipt=(unit:string)=>JSON.stringify([profile.learnerId,assignment.id,assignment.version,unit]);
    const saved=readJson<unknown>(CODE_LAB_RECEIPTS_KEY,[]);
    const units=new Set<string>(Array.isArray(saved)?saved.filter((key):key is string=>typeof key==='string'):[]);
    units.add(receipt(unitId));
    writeJson(CODE_LAB_RECEIPTS_KEY,[...units].slice(-3000));
    const onePassPerUnit=assignment.units?.length?assignment.units.every(unit=>Number(unit.targetCorrect)===1):Number(assignment.targetCorrect)===1;
    if(onePassPerUnit&&isManagedCodeLabAssignment(assignment)&&assignmentUnitIds(assignment).every(unit=>units.has(receipt(unit)))){
      void this.completeAssignment(assignment.id).catch(()=>{});
    }else void this.flushProgress();
    return true;
  },

  queueLearningActivity(result: AssignmentAnswerResult, assignment?: AssignmentPayload | null) {
    if (!this.getProfile() || !childSafetyService.canUseLearningAggregation()) return;
    const managedUnitId = assignment?.units.find((unit) => unit.modes.includes(result.mode))?.id
      || assignment?.managementPortal?.unitId
      || result.mode;
    const event: LearningActivityEvent = {
      eventId: makeEventId(),
      assignmentId: assignment?.managementPortal ? assignment.id : undefined,
      source: assignment?.managementPortal ? 'assignment' : 'self_study',
      unitId: managedUnitId,
      correct: result.correct,
      isRetry: Boolean(result.isRetry),
      elapsedMs: Math.max(0, Math.round(result.elapsedMs || 0)),
      occurredAt: new Date().toISOString(),
      platform: getPlatform(),
      schemaVersion: 1,
    };
    saveActivityQueue([...getActivityQueue(), event]);
    void this.flushLearningActivity();
  },

  async flushProgress() {
    const profile = this.getProfile();
    const events = getQueue();
    if (!profile || !childSafetyService.canUseLearningAggregation() || events.length === 0 || (typeof navigator !== 'undefined' && !navigator.onLine)) return { accepted: 0, remaining: events.length };
    const batch = events.slice(0, 50);
    try {
      const result = await request<{ accepted: number; duplicates: number }>('/api/v1/learner/progress/batch', {
        method: 'POST',
        body: JSON.stringify({ events: batch }),
      }, profile.token);
      const completeBatch=result.accepted+result.duplicates===batch.length;
      const acknowledged=new Set(batch.filter(event=>completeBatch||!event.eventId.startsWith('code-lab:')).map(event=>event.eventId));
      const remaining=getQueue().filter(event=>!acknowledged.has(event.eventId));
      saveQueue(remaining);
      return { accepted: result.accepted + result.duplicates, remaining: remaining.length };
    } catch {
      return { accepted: 0, remaining: events.length };
    }
  },

  async flushLearningActivity() {
    const profile = this.getProfile();
    const events = getActivityQueue();
    if (!profile || !childSafetyService.canUseLearningAggregation() || events.length === 0 || (typeof navigator !== 'undefined' && !navigator.onLine)) return { accepted: 0, remaining: events.length };
    const batch = events.slice(0, 50);
    try {
      const result = await request<{ accepted: number; duplicates: number }>('/api/v1/learner/activity/batch', {
        method: 'POST',
        body: JSON.stringify({ events: batch }),
      }, profile.token);
      const remaining = events.slice(batch.length);
      saveActivityQueue(remaining);
      return { accepted: result.accepted + result.duplicates, remaining: remaining.length };
    } catch {
      return { accepted: 0, remaining: events.length };
    }
  },

  async flushCompletions() {
    const profile = this.getProfile();
    const assignmentIds = getCompletionQueue();
    if (!profile || assignmentIds.length === 0 || (typeof navigator !== 'undefined' && !navigator.onLine)) return { completed: 0, remaining: assignmentIds.length };
    const remaining: string[] = [];
    let completed = 0;
    for (const assignmentId of assignmentIds.slice(0, 20)) {
      if(getQueue().some(event=>event.assignmentId===assignmentId&&event.eventId.startsWith('code-lab:'))){
        remaining.push(assignmentId);
        continue;
      }
      try {
        await request(`/api/v1/learner/assignments/${encodeURIComponent(assignmentId)}/complete`, { method: 'POST', body: '{}' }, profile.token);
        await this.claimPendingRewards(assignmentId);
        completed += 1;
      } catch (reason) {
        if (reason instanceof ManagementRequestError && reason.status === 404) continue;
        remaining.push(assignmentId);
      }
    }
    remaining.push(...assignmentIds.slice(20));
    saveCompletionQueue(remaining);
    return { completed, remaining: remaining.length };
  },

  async flushPending() {
    const [progress, activity] = await Promise.all([this.flushProgress(), this.flushLearningActivity()]);
    const completions = await this.flushCompletions();
    return { progress, activity, completions };
  },

  async completeAssignment(assignmentId: string) {
    if (!this.getProfile()) return;
    const nextAssignments = this.getCachedAssignments().map((assignment) =>
      assignment.id === assignmentId ? { ...assignment, status: 'completed' } : assignment,
    );
    writeJson(ASSIGNMENTS_KEY, nextAssignments);
    await assignmentNotificationService.markAssignmentComplete(assignmentId, nextAssignments);
    saveCompletionQueue([...getCompletionQueue(), assignmentId]);
    await this.flushPending();
  },

  async claimPendingRewards(assignmentId?: string) {
    const profile = this.getProfile();
    if (!profile) return 0;
    const result = await request<{ rewards: Array<{ grantId: string; assignmentId: string }> }>('/api/v1/learner/rewards/pending', {}, profile.token);
    const rewards = assignmentId ? result.rewards.filter((item) => item.assignmentId === assignmentId) : result.rewards;
    for (const reward of rewards) {
      await request(`/api/v1/learner/rewards/${encodeURIComponent(reward.grantId)}/claim`, { method: 'POST', body: '{}' }, profile.token);
    }
    return rewards.length;
  },
  async getRankingConsentProof() {
    const profile = this.getProfile();
    if (!profile) throw new Error('保護者が管理する家庭グループとの端末連携が必要です。');
    const result = await request<{ proof: string; expiresAt: string }>('/api/v1/learner/ranking-consent-proof', {
      method: 'POST',
      body: JSON.stringify({ ageBand: '9_12' }),
    }, profile.token);
    return result;
  },
  async requestDataDeletion() {
    const profile = this.getProfile();
    if (!profile) throw new Error('削除対象の学習者との端末連携が必要です。');
    const result = await request<{ requested: boolean; executeAfter: string }>('/api/v1/learner/data-deletion', {
      method: 'POST',
      body: '{}',
    }, profile.token);
    clearLocalLink();
    childSafetyService.revokeLearningAggregation();
    return result;
  },
};
