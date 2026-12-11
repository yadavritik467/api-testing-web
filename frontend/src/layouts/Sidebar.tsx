import {
  Building2,
  ChevronDown,
  ChevronRight,
  Folder,
  LogOut,
  Plus,
  Trash,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listOrganizations, type Organization } from '../api/organizations'
import { useAuth } from '../context/Auth'
import { useCollection } from '../context/Collection'

export type RequestMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
export interface Request {
  colId?: number
  folderId?: number
  reqId: number
  reqName: string
  isEditing: boolean
  method: RequestMethod
  url: string
}
export interface Folder {
  folderId: number
  folderName: string
  isFolderOpen: boolean
  isEditing: boolean
  hasRequests: Request[]
}
export interface Collection {
  id: number
  isCollectionOpen: boolean
  isEditing: boolean
  collectionName: string
  organizationId?: string | null
  hasFolder: Folder[]
}

export const methodColors1: Record<RequestMethod, string> = {
  GET: 'text-green-500',
  POST: 'text-yellow-500',
  PUT: 'text-blue-500',
  PATCH: 'text-purple-500',
  DELETE: 'text-red-500',
}

const Sidebar = () => {
  const { collection, setCollection, setRequestArr } = useCollection()
  const { user, token, logout } = useAuth()
  const navigate = useNavigate()
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [selectedOrg, setSelectedOrg] = useState<string | null>(() =>
    sessionStorage.getItem('organizationId')
  )

  useEffect(() => {
    const stored: Collection[] = JSON.parse(
      localStorage.getItem('collection') as string
    )
    if (stored?.length) {
      const parsed = stored
      setCollection(parsed)
      return
    } else {
      const collecArr = [
        {
          id: 0,
          isCollectionOpen: true,
          isEditing: false,
          collectionName: 'New Collection',
          hasFolder: [
            {
              folderId: 0,
              folderName: 'New Folder',
              isFolderOpen: true,
              isEditing: false,
              hasRequests: [
                {
                  reqId: 0,
                  isEditing: false,
                  reqName: 'New Request',
                  method: 'GET',
                  url: '',
                },
              ],
            },
          ],
        },
      ]
      setCollection(collecArr as Collection[])
      return
    }
  }, [])

  useEffect(() => {
    if (!token) return

    const load = () => {
      listOrganizations(token)
        .then((rows) => {
          setOrganizations(rows)
          setSelectedId((current) => {
            if (!current) return null
            if (rows.some((organization) => organization.id === current)) {
              return current
            }
            sessionStorage.removeItem('organizationId')
            return null
          })
        })
        .catch(() => undefined)
    }

    load()
    window.addEventListener('organizations:updated', load)
    return () => window.removeEventListener('organizations:updated', load)
  }, [token])

  useEffect(() => {
    if (collection?.length) {
      localStorage.setItem('collection', JSON.stringify(collection))
    }
  }, [collection])

  const createCollection = () => {
    setCollection((p) => [
      ...p,
      {
        id: p?.length + 1,
        isCollectionOpen: true,
        isEditing: false,
        collectionName: 'New Collection',
        organizationId: selectedOrg,
        hasFolder: [
          {
            folderId: 0,
            folderName: 'New Folder',
            isEditing: false,
            isFolderOpen: true,
            hasRequests: [
              {
                reqId: 0,
                isEditing: false,
                reqName: 'New Request',
                method: 'GET',
                url: '',
              },
            ],
          },
        ],
      },
    ])
  }

  // collection logic
  const updateCollection = (
    colId: number,
    fn: (c: Collection) => Collection
  ) => {
    setCollection((cols) => cols?.map((c) => (c.id === colId ? fn(c) : c)))
  }

  const deleteCollecion = (colId: number) => {
    setCollection((cols) => cols?.filter((c) => c.id !== colId))
  }

  const changeCollectionName = (colId: number) => {
    updateCollection(colId, (c) => ({
      ...c,
      isEditing: c?.isEditing === true ? false : true,
    }))
  }

  const saveCollectionName = (colId: number, val: string) => {
    updateCollection(colId, (c) => ({
      ...c,
      collectionName: val,
      isEditing: false,
    }))
  }

  const toggleCollection = (colId: number) => {
    updateCollection(colId, (c) => ({
      ...c,
      isCollectionOpen: !c?.isCollectionOpen,
    }))
  }

  // folder logic
  const updateFolders = (
    colId: number,
    folderId: number,
    fn: (f: Folder) => Folder
  ) => {
    updateCollection(colId, (c) => ({
      ...c,
      hasFolder: c?.hasFolder.map((f) =>
        f?.folderId === folderId ? fn(f) : f
      ),
    }))
  }

  const deleteFolder = (colId: number, folderId: number) => {
    updateCollection(colId, (c) => ({
      ...c,
      hasFolder: c?.hasFolder.filter((f) => f?.folderId !== folderId),
    }))
  }

  const addFolder = (colId: number) => {
    updateCollection(colId, (c) => ({
      ...c,
      hasFolder: [
        ...(c?.hasFolder || []),
        {
          isEditing: false,
          folderId: c?.hasFolder?.length + 1,
          folderName: 'New Folder',
          isFolderOpen: false,
          hasRequests: [
            {
              reqId: 0,
              isEditing: false,
              reqName: 'New Request',
              method: 'GET',
              url: '',
            },
          ],
        },
      ],
    }))
  }
  const changeFolderName = (colId: number, folderId: number) => {
    updateFolders(colId, folderId, (f) => ({
      ...f,
      isEditing: f?.isEditing === true ? false : true,
    }))
  }

  const saveFolderName = (colId: number, folderId: number, val: string) => {
    updateFolders(colId, folderId, (f) => ({
      ...f,
      folderName: val,
      isEditing: false,
    }))
  }

  const toggleFolder = (colId: number, folderId: number) => {
    updateFolders(colId, folderId, (f) => ({
      ...f,
      isFolderOpen: !f?.isFolderOpen,
    }))
  }

  // request logic
  const updateRequest = (
    colId: number,
    folderId: number,
    requestId: number,
    fn: (r: Request) => Request
  ) => {
    updateFolders(colId, folderId, (f) => ({
      ...f,
      hasRequests: f.hasRequests?.map((r) =>
        r?.reqId === requestId ? fn(r) : r
      ),
    }))
  }

  const addRequest = (colId: number, folderId: number) => {
    updateFolders(colId, folderId, (f) => ({
      ...f,
      hasRequests: [
        ...(f?.hasRequests || []),
        {
          isEditing: false,
          method: 'GET',
          reqId: f?.hasRequests?.length + 1,
          reqName: 'New Request',
          url: '',
        },
      ],
    }))
  }

  const deleteRequest = (
    colId: number,
    folderId: number,
    requestId: number
  ) => {
    updateFolders(colId, folderId, (f) => ({
      ...f,
      hasRequests: f?.hasRequests?.filter((r) => r?.reqId !== requestId),
    }))
  }

  const changeRequestName = (
    colId: number,
    folderId: number,
    requestId: number
  ) => {
    updateRequest(colId, folderId, requestId, (r) => ({
      ...r,
      isEditing: r?.isEditing === true ? false : true,
    }))
  }

  const saveRequestName = (
    colId: number,
    folderId: number,
    requestId: number,
    val: string
  ) => {
    updateRequest(colId, folderId, requestId, (r) => ({
      ...r,
      reqName: val,
      isEditing: false,
    }))
    setRequestArr((prev) =>
      prev.map((p) =>
        p?.colId === colId && p?.folderId === folderId && p?.reqId === requestId
          ? { ...p, reqName: val }
          : p
      )
    )
  }

  const createReqTabArr = (
    colId: number,
    folderId: number,
    request: Request
  ) => {
    navigate({
      pathname: `/collection/${colId}/request`,
      search: `?colId=${colId}&folderId=${folderId}&reqId=${request.reqId}`,
    })
    setRequestArr((prev) => {
      const isExist = prev?.some(
        (f) =>
          f?.colId === colId &&
          f?.folderId === folderId &&
          f?.reqId === request?.reqId
      )

      return isExist ? prev : [...prev, { colId, folderId, ...request }]
    })
  }
  const visibleCollections = collection.filter(
    (item) => (item.organizationId ?? null) === selectedOrg
  )

  return (
    <div className="w-full bg-gradient-to-br from-slate-50 to-blue-50 flex flex-col lg:h-[100vh] lg:overflow-hidden">
      {/* Header Section */}
      <div className="border-b border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-base font-semibold text-slate-800">
          Collections
        </h2>
        <button
          onClick={createCollection}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 p-2 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          New collection
        </button>
        <button
          onClick={() => navigate('/organizations/new')}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white p-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
        >
          <Building2 className="h-4 w-4" />
          Create organization
        </button>

        {organizations.length > 0 ? (
          <div className="mt-3">
            <label className="block text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Workspace
            </label>
            <select
              value={selectedOrg ?? ''}
              onChange={(event) => {
                const value = event.target.value
                setSelectedOrg(value || null)
                if (value) sessionStorage.setItem('organizationId', value)
                else sessionStorage.removeItem('organizationId')
              }}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              <option value="">My Workspace</option>
              {organizations.map((organization) => (
                <option key={organization.id} value={organization.id}>
                  {organization.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      {/* Collections List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {visibleCollections.map((c, colId) => (
          <div
            key={colId}
            className="bg-white rounded-lg border border-slate-200 overflow-hidden transition-shadow duration-200"
          >
            {/* Collection Header */}
            <div className="cursor-pointer select-none flex items-center p-2.5 hover:bg-slate-50 transition-colors duration-150">
              <button
                onClick={() => toggleCollection(c?.id)}
                className="mr-2 p-1 hover:bg-slate-200 rounded transition-colors"
              >
                {c?.isCollectionOpen ? (
                  <ChevronDown className="text-slate-600 w-5 h-5" />
                ) : (
                  <ChevronRight className="text-slate-600 w-5 h-5" />
                )}
              </button>

              {c?.isEditing ? (
                <input
                  autoFocus
                  className="border border-blue-300 rounded-lg px-2.5 py-1 text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  defaultValue={c.collectionName}
                  onBlur={(e) => saveCollectionName(c?.id, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      saveCollectionName(c?.id, e.currentTarget.value)
                    }
                  }}
                />
              ) : (
                <div
                  onDoubleClick={() => changeCollectionName(c?.id)}
                  onClick={() => navigate(`/collection/${c?.id}`)}
                  className="w-full flex justify-between items-center group"
                >
                  <p className="flex-1 truncate text-sm font-medium text-slate-700">
                    {c?.collectionName}
                  </p>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      deleteCollecion(c?.id)
                    }}
                    title="Delete Colection"
                    className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-blue-100 rounded-lg transition-all duration-150"
                  >
                    <Trash className="text-red-800 w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      addFolder(c?.id)
                    }}
                    title="Add folder"
                    className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-blue-100 rounded-lg transition-all duration-150"
                  >
                    <Plus className="text-blue-600 w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Folders */}
            {c?.isCollectionOpen && c?.hasFolder?.length ? (
              <div className="border-t border-slate-100">
                {c?.hasFolder?.map((fol, folIndex) => (
                  <div
                    key={folIndex}
                    className="border-b last:border-b-0 border-slate-100"
                  >
                    {/* Folder Header */}
                    <div className="cursor-pointer flex items-center py-2 px-2.5 pl-7 hover:bg-slate-50 transition-colors duration-150 group">
                      <button
                        onClick={() => toggleFolder(c?.id, fol?.folderId)}
                        className="mr-2 p-1 hover:bg-slate-200 rounded transition-colors"
                      >
                        {fol?.isFolderOpen ? (
                          <ChevronDown className="text-slate-500 w-4 h-4" />
                        ) : (
                          <ChevronRight className="text-slate-500 w-4 h-4" />
                        )}
                      </button>

                      <Folder className="text-blue-500 w-4 h-4 mr-2" />

                      {fol?.isEditing ? (
                        <input
                          autoFocus
                          className="border border-blue-300 rounded-lg px-2.5 py-1 w-full text-[13px] focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          defaultValue={fol.folderName}
                          onBlur={(e) =>
                            saveFolderName(c?.id, fol?.folderId, e.target.value)
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              saveFolderName(
                                c?.id,
                                fol?.folderId,
                                e.currentTarget.value
                              )
                            }
                          }}
                        />
                      ) : (
                        <div
                          onDoubleClick={() =>
                            changeFolderName(c?.id, fol?.folderId)
                          }
                          className="w-full flex justify-between items-center"
                        >
                          <p className="flex-1 truncate text-[13px] font-medium text-slate-600">
                            {fol?.folderName}
                          </p>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              deleteFolder(c?.id, fol?.folderId)
                            }}
                            title="Delete folder"
                            className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-blue-100 rounded-lg transition-all duration-150"
                          >
                            <Trash className="text-red-800 w-4 h-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              addRequest(c?.id, fol?.folderId)
                            }}
                            title="Add Request"
                            className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-blue-100 rounded-lg transition-all duration-150"
                          >
                            <Plus className="text-blue-600 w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Requests */}
                    {fol?.isFolderOpen && fol?.hasRequests?.length ? (
                      <div className="bg-slate-50">
                        {fol?.hasRequests?.map((req, reqId) => (
                          <div
                            key={reqId}
                            className="flex items-center gap-2 py-1.5 px-2.5 pl-12 hover:bg-white border-b last:border-b-0 border-slate-200 transition-colors duration-150 cursor-pointer group"
                          >
                            <span
                              className={`${
                                methodColors1[req?.method as RequestMethod]
                              } font-bold text-[10px] px-1.5 py-0.5 rounded bg-white border border-current min-w-[50px] text-center`}
                            >
                              {req?.method}
                            </span>

                            {req?.isEditing ? (
                              <input
                                autoFocus
                                className="border border-blue-300 rounded-lg px-2.5 py-1 w-full text-[13px] focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                                defaultValue={req?.reqName}
                                onBlur={(e) =>
                                  saveRequestName(
                                    c?.id,
                                    fol?.folderId,
                                    req?.reqId,
                                    e.target.value
                                  )
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    saveRequestName(
                                      c?.id,
                                      fol?.folderId,
                                      req?.reqId,
                                      e.currentTarget.value
                                    )
                                  }
                                }}
                              />
                            ) : (
                              <p
                                onDoubleClick={() =>
                                  changeRequestName(
                                    c?.id,
                                    fol?.folderId,
                                    req?.reqId
                                  )
                                }
                                onClick={() =>
                                  createReqTabArr(c?.id, fol?.folderId, req)
                                }
                                className="flex-1 truncate text-[13px] text-slate-700 transition-colors group-hover:text-blue-600"
                              >
                                {req?.reqName}
                              </p>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                deleteRequest(c?.id, fol?.folderId, req?.reqId)
                              }}
                              title="Delete folder"
                              className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-blue-100 rounded-lg transition-all duration-150"
                            >
                              <Trash className="text-red-800 w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ))}
      </div>

      <div className="border-t border-slate-200 bg-white p-3">
        <p className="truncate text-sm font-semibold text-slate-700">
          {user?.name}
        </p>
        <p className="truncate text-xs text-slate-500">{user?.email}</p>
        <button
          onClick={logout}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
        >
          <LogOut className="h-4 w-4" />
          Log out
        </button>
      </div>
    </div>
  )
}

export default Sidebar
