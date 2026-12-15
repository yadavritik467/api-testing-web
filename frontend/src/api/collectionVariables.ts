import axios from 'axios'
import type { KeyValueItem } from '../context/Collection'
import { apiBaseUrl } from '../environments/environments'

export interface CollectionVariables {
  headers: KeyValueItem[]
  environments: KeyValueItem[]
}

const request = async <T,>(
  token: string,
  method: 'get' | 'put',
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

export const getCollectionVariables = (
  token: string,
  collectionId: number
) =>
  request<CollectionVariables>(
    token,
    'get',
    `/api/v1/collections/${collectionId}/variables`
  )

export const updateCollectionVariables = (
  token: string,
  collectionId: number,
  variables: CollectionVariables
) =>
  request<CollectionVariables>(
    token,
    'put',
    `/api/v1/collections/${collectionId}/variables`,
    variables
  )
