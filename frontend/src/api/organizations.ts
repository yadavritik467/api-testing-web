import axios from 'axios'
import { apiBaseUrl } from '../environments/environments'

export type OrganizationRole = 'OWNER' | 'ADMIN' | 'MEMBER'

export interface Organization {
  id: string
  name: string
  ownerId: string
  role: OrganizationRole
}

export interface OrganizationMember {
  id: string
  role: OrganizationRole
  createdUser?: boolean
  user: { id: string; name: string; email: string }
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

export const createOrganization = (token: string, name: string) =>
  request<Organization>(token, 'post', '/api/v1/organizations', { name })

export const listOrganizations = (token: string) =>
  request<Organization[]>(token, 'get', '/api/v1/organizations')

export const listOrganizationMembers = (
  token: string,
  organizationId: string
) =>
  request<OrganizationMember[]>(
    token,
    'get',
    `/api/v1/organizations/${organizationId}/members`
  )

export const addOrganizationMember = (
  token: string,
  organizationId: string,
  email: string,
  password: string
) =>
  request<OrganizationMember>(
    token,
    'post',
    `/api/v1/organizations/${organizationId}/members`,
    { email, password }
  )
