export type StudyMode = 'IN_PERSON' | 'REMOTE' | 'HYBRID';

export interface CreateStudyGroupDTO {
  courseCode: string;
  title: string;
  description: string;
  mode: StudyMode;
  maxMembers?: number;
  creatorId?: string;
  creatorEmail?: string;
  creatorName?: string;
}

export interface JoinStudyGroupDTO {
  groupId: string;
  userId?: string;
  userEmail?: string;
  userName?: string;
}