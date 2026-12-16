import axios from 'axios'
import { apiBaseUrl } from '../environments/environments'
import type { CollectionRun, RunResultPayload } from '../types/runner'

interface RunPayload {
  total: number
  passed: number
  failed: number
  durationMs: number
  results: RunResultPayload[]
}

const request = async <T,>(
  token: string,
  method: 'get' | 'post',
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

export const createRun = (
  token: string,
  collectionId: number,
  payload: RunPayload
) =>
  request<{ run: CollectionRun }>(
    token,
    'post',
    `/api/v1/collections/${collectionId}/runs`,
    payload
  )

export const listRuns = async (token: string, collectionId: number) => {
  const data = await request<{ runs: CollectionRun[] }>(
    token,
    'get',
    `/api/v1/collections/${collectionId}/runs`
  )
  return data.runs
}
