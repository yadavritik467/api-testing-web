import axios from 'axios'
import { apiBaseUrl } from '../environments/environments'
import type { Collection, RequestMethod } from '../layouts/Sidebar'
import type { RequestAssertion, RequestExtractor } from '../types/runner'

interface RequestItemPayload {
  key: string
  value: string
  enabled: boolean
  type?: 'text' | 'file'
}

interface UpdateRequestPayload {
  name?: string
  method?: RequestMethod
  url?: string
  body?: string
  bodyMode?: 'raw' | 'formData'
  headers?: RequestItemPayload[]
  params?: RequestItemPayload[]
  formData?: RequestItemPayload[]
  assertions?: RequestAssertion[]
  extractors?: RequestExtractor[]
}

type Method = 'get' | 'post' | 'patch' | 'delete'

interface CreatedCollection {
  id: number
  collectionName: string
  organizationId?: string | null
  folderId?: number
  reqId?: number
}

interface CreatedFolder {
  folderId: number
  folderName: string
  isFolderOpen: boolean
  reqId?: number
}

interface RequestResult {
  reqId: number
  reqName: string
  method: RequestMethod
  url: string
}

const request = async <T,>(
  token: string,
  method: Method,
  path: string,
  body?: unknown
): Promise<T> => {
  try {
    const { data } = await axios.request<T>({
      method,
      url: `${apiBaseUrl}${path}`,
      data: body,
      headers: { Authorization: `Bearer ${token}` },
    })
    return data
  } catch (error) {
    throw new Error(
      axios.isAxiosError(error)
        ? (error.response?.data as { message?: string } | undefined)
            ?.message ?? error.message
        : 'Request failed'
    )
  }
}

export const listCollections = async (
  token: string,
  organizationId?: string
) => {
  const query = organizationId
    ? `?organizationId=${encodeURIComponent(organizationId)}`
    : ''
  const data = await request<{ collections: Collection[] }>(
    token,
    'get',
    `/api/v1/collections${query}`
  )
  return data.collections
}

export const createCollection = (token: string, organizationId?: string) =>
  request<{ collection: CreatedCollection }>(
    token,
    'post',
    '/api/v1/collections',
    { organizationId }
  )

export const renameCollection = (
  token: string,
  collectionId: number,
  name: string
) =>
  request<{ collection: { id: number; collectionName: string } }>(
    token,
    'patch',
    `/api/v1/collections/${collectionId}`,
    { name }
  )

export const deleteCollection = (token: string, collectionId: number) =>
  request<never>(token, 'delete', `/api/v1/collections/${collectionId}`)

export const createFolder = (token: string, collectionId: number) =>
  request<{ folder: CreatedFolder }>(token, 'post', '/api/v1/folders', {
    collectionId,
  })

export const renameFolder = (
  token: string,
  folderId: number,
  name: string
) =>
  request<{ folder: { folderId: number; folderName: string } }>(
    token,
    'patch',
    `/api/v1/folders/${folderId}`,
    { name }
  )

export const deleteFolder = (token: string, folderId: number) =>
  request<never>(token, 'delete', `/api/v1/folders/${folderId}`)

export const createRequest = (token: string, folderId: number) =>
  request<{ request: RequestResult }>(token, 'post', '/api/v1/requests', {
    folderId,
  })

export const updateRequest = (
  token: string,
  requestId: number,
  body: UpdateRequestPayload
) =>
  request<{ request: RequestResult }>(
    token,
    'patch',
    `/api/v1/requests/${requestId}`,
    body
  )

export const deleteRequest = (token: string, requestId: number) =>
  request<never>(token, 'delete', `/api/v1/requests/${requestId}`)
