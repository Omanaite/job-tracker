export type ApplicationStatus = 'applied' | 'interviewing' | 'offer' | 'rejected'

export type InterviewType = 'phone' | 'technical' | 'hr' | 'final'

export interface Application {
  id: string
  user_id: string
  company: string
  position: string
  status: ApplicationStatus
  url?: string
  salary?: number
  notes?: string
  created_at: string
}

export interface Interview {
  id: string
  application_id: string
  type: InterviewType
  scheduled_at: string
  notes?: string
  created_at: string
}

export interface Contact {
  id: string
  application_id: string
  name: string
  role?: string
  email?: string
  linkedin?: string
  created_at: string
}
