import { Building2, UserPlus } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import {
  addOrganizationMember,
  createOrganization,
  listOrganizationMembers,
  listOrganizations,
  type Organization,
  type OrganizationMember,
} from '../api/organizations'
import { useAuth } from '../context/Auth'
import { Field, SubmitButton } from '../ui/Field'

const DEFAULT_PASSWORD = 'Password@123'

const CreateOrganization = () => {
  const { token } = useAuth()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [members, setMembers] = useState<OrganizationMember[]>([])
  const [memberEmail, setMemberEmail] = useState('')
  const [memberPassword, setMemberPassword] = useState(DEFAULT_PASSWORD)
  const [creating, setCreating] = useState(false)
  const [inviting, setInviting] = useState(false)
  const [loadingMembers, setLoadingMembers] = useState(false)

  const selectedOrg =
    organizations.find((organization) => organization.id === selectedId) ??
    null

  useEffect(() => {
    if (!token) return

    let active = true
    listOrganizations(token)
      .then((rows) => {
        if (!active) return
        setOrganizations(rows)
        setSelectedId((current) => current ?? rows[0]?.id ?? null)
      })
      .catch(() => undefined)

    return () => {
      active = false
    }
  }, [token])

  useEffect(() => {
    if (!token || !selectedId) {
      setMembers([])
      return
    }

    let active = true
    setLoadingMembers(true)
    listOrganizationMembers(token, selectedId)
      .then((rows) => {
        if (active) setMembers(rows)
      })
      .catch(() => {
        if (active) toast.error('Could not load members')
      })
      .finally(() => {
        if (active) setLoadingMembers(false)
      })

    return () => {
      active = false
    }
  }, [token, selectedId])

  const selectOrganization = (organizationId: string) => {
    setSelectedId(organizationId)
    setMemberEmail('')
    setMemberPassword(DEFAULT_PASSWORD)
  }

  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!token || creating) return
    if (!name.trim()) return toast.error('Organization name is required')

    setCreating(true)
    try {
      const created = await createOrganization(token, name.trim())
      setOrganizations((current) => [
        created,
        ...current.filter((item) => item.id !== created.id),
      ])
      setSelectedId(created.id)
      setName('')
      window.dispatchEvent(new Event('organizations:updated'))
      toast.success('Organization created')
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Could not create organization'
      )
    } finally {
      setCreating(false)
    }
  }

  const invite = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!token || !selectedId || inviting) return

    const email = memberEmail.trim().toLowerCase()
    if (!email) return toast.error('Member email is required')
    if (members.some((member) => member.user.email.toLowerCase() === email)) {
      return toast.error('This email is already a member')
    }

    setInviting(true)
    try {
      const member = await addOrganizationMember(
        token,
        selectedId,
        email,
        memberPassword.trim() || DEFAULT_PASSWORD
      )
      setMembers((current) => [...current, member])
      setMemberEmail('')
      setMemberPassword(DEFAULT_PASSWORD)
      toast.success(
        member.createdUser
          ? 'Account created and member added'
          : 'Member added'
      )
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Could not add member'
      )
    } finally {
      setInviting(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl p-4 md:p-6">
      <div className="mb-6 flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#3167F2] text-white">
          <Building2 className="h-4 w-4" />
        </span>
        <div>
          <h1 className="text-xl font-semibold text-slate-800">
            Create organization
          </h1>
          <p className="text-xs text-slate-500">
            Create a shared workspace and add teammates by email.
          </p>
        </div>
      </div>

      <form
        onSubmit={create}
        noValidate
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
      >
        <Field
          label="Organization name"
          placeholder="Acme Engineering"
          value={name}
          onChange={(event) => setName(event.target.value)}
          autoFocus
        />
        <SubmitButton loading={creating}>Create organization</SubmitButton>
      </form>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
        <p className="mb-2 text-sm font-medium text-slate-700">
          Your organizations
        </p>

        {organizations.length === 0 ? (
          <p className="text-xs text-slate-500">No organizations yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {organizations.map((organization) => (
              <li key={organization.id}>
                <button
                  type="button"
                  onClick={() => selectOrganization(organization.id)}
                  disabled={creating || inviting}
                  className={`flex w-full items-center justify-between gap-3 py-2 text-left text-sm transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    selectedId === organization.id
                      ? 'font-semibold text-[#3167F2]'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  <span className="truncate">{organization.name}</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    {organization.role}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {selectedOrg ? (
        <section className="mt-4 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <UserPlus className="h-4 w-4" />
              Members of {selectedOrg.name}
            </p>
            {loadingMembers ? (
              <span className="text-xs text-slate-400">Loading...</span>
            ) : null}
          </div>

          <ul className="mt-3 divide-y divide-slate-100">
            {members.map((member) => (
              <li
                key={member.id}
                className="flex items-center justify-between gap-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-700">
                    {member.user.name}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {member.user.email}
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  {member.role}
                </span>
              </li>
            ))}
          </ul>

          <form
            onSubmit={invite}
            noValidate
            className="mt-4 space-y-3 border-t border-slate-100 pt-4"
          >
            {selectedOrg.role === 'MEMBER' ? (
              <p className="text-xs text-slate-500">
                Only owners or admins can add members.
              </p>
            ) : (
              <>
                <Field
                  label="Member email"
                  type="email"
                  placeholder="teammate@company.com"
                  value={memberEmail}
                  onChange={(event) => setMemberEmail(event.target.value)}
                  disabled={inviting}
                />
                <Field
                  label="Password for new users"
                  type="text"
                  autoComplete="new-password"
                  value={memberPassword}
                  onChange={(event) => setMemberPassword(event.target.value)}
                  disabled={inviting}
                />
                <SubmitButton loading={inviting}>Add member</SubmitButton>
              </>
            )}
          </form>
        </section>
      ) : (
        <p className="mt-4 rounded-xl border border-dashed border-slate-200 bg-white p-5 text-sm text-slate-500">
          Create or select an organization to manage members.
        </p>
      )}

      <button
        onClick={() => navigate('/collection/1')}
        className="mt-4 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
      >
        Back to collections
      </button>
    </div>
  )
}

export default CreateOrganization
