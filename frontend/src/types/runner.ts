export type AssertionType = 'status' | 'jsonPath' | 'responseTime'

export type AssertionOperator =
  | 'eq'
  | 'neq'
  | 'lt'
  | 'gt'
  | 'contains'
  | 'exists'

export interface RequestAssertion {
  type: AssertionType
  path?: string
  operator: AssertionOperator
  expected?: string | number | boolean
}

export interface RequestExtractor {
  name: string
  path: string
}

export interface AssertionResult {
  type: string
  path?: string
  operator: string
  expected?: unknown
  actual?: unknown
  passed: boolean
  message: string
}

export interface RunResultPayload {
  requestId?: number | null
  requestName: string
  method: string
  url: string
  statusCode?: number | null
  durationMs: number
  passed: boolean
  error?: string | null
  assertionResults?: AssertionResult[]
  extracted?: Record<string, string>
}

export interface CollectionRun {
  id: number
  collectionId: number
  total: number
  passed: number
  failed: number
  durationMs: number
  createdAt: string
  results: RunResultPayload[]
}
