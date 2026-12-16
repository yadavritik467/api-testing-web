import Editor from '@monaco-editor/react'
import { Plus, Send, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Resizable } from 'react-resizable'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import { updateRequest as updateRequestApi } from '../api/collections'
import { useAuth } from '../context/Auth'
import { KeyValueItem, useCollection } from '../context/Collection'
import { useCollectionVariables } from '../hooks/useCollectionVariables'
import {
  Collection,
  Folder,
  methodColors1,
  RequestMethod,
} from '../layouts/Sidebar'
import type { RequestAssertion, RequestExtractor } from '../types/runner'

const Home = () => {
  useCollectionVariables()
  const {
    // states,
    method,
    envVal,
    baseUrl,
    finalUrl,
    activeTab,
    params,
    formData,
    headers,
    globalHeaders,
    body,
    showResponse,
    bodyMode,
    requestArr,
    collection,
    environments,

    // states update func
    setMethod,
    setEnvVal,
    setBaseUrl,
    setFinalUrl,
    setActiveTab,
    setParams,
    setFormData,
    setFormattedHeaders,
    setHeaders,
    setBody,
    setBodyMode,
    setRequestArr,
    setCollection,
    isGlobalHeaders,
    // apis handler

    GetMethod,
    PostMethod,
    PutMethod,
    PatchMethod,
    DeleteMethod,
  } = useCollection()
  const [editorHeight, setEditorHeight] = useState(220) // px

  const [reqId, setReqId] = useState<number>(-1)

  const enabledEnvs = environments.filter((e) => e.enabled)

  const [searchParams, setSearchParams] = useSearchParams()
  const CollectionId = Number(searchParams?.get('colId'))
  const FolderID = Number(searchParams?.get('folderId'))
  const RequestID = Number(searchParams?.get('reqId'))

  const methods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']

  const methodColors: Record<RequestMethod, string> = {
    GET: 'bg-green-500 hover:bg-green-600',
    POST: 'bg-yellow-500 hover:bg-yellow-600',
    PUT: 'bg-blue-500 hover:bg-blue-600',
    PATCH: 'bg-purple-500 hover:bg-purple-600',
    DELETE: 'bg-red-500 hover:bg-red-600',
  }

  const { token } = useAuth()
  const [assertions, setAssertions] = useState<RequestAssertion[]>([])
  const [extractors, setExtractors] = useState<RequestExtractor[]>([])
  const hydratedKeyRef = useRef('')
  const lastSavedRef = useRef('')
  const skipSaveRef = useRef(false)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingSaveRef = useRef<{
    requestId: number
    payload: Parameters<typeof updateRequestApi>[2]
    snapshot: string
  } | null>(null)
  const tokenRef = useRef<string | null>(null)
  tokenRef.current = token

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current)
        saveTimerRef.current = null
      }

      const pending = pendingSaveRef.current
      pendingSaveRef.current = null

      if (pending) {
        const currentToken = tokenRef.current
        if (currentToken) {
          void updateRequestApi(
            currentToken,
            pending.requestId,
            pending.payload
          ).catch(() => undefined)
        }
      }
    }
  }, [RequestID])

  const currentRequest = collection
    .find((item) => item.id === CollectionId)
    ?.hasFolder.find((folder) => folder.folderId === FolderID)
    ?.hasRequests.find((request) => request.reqId === RequestID)

  const serializeItems = (
    items: Array<{
      key: string
      value: string | File
      enabled: boolean
      type?: 'text' | 'file'
    }>
  ) =>
    items.map((item) => ({
      key: item.key,
      value: typeof item.value === 'string' ? item.value : item.value.name,
      enabled: item.enabled,
      ...('type' in item && item.type ? { type: item.type } : {}),
    }))

  useEffect(() => {
    if (!currentRequest) return

    const key = `${CollectionId}:${FolderID}:${RequestID}`
    if (hydratedKeyRef.current === key) return
    hydratedKeyRef.current = key

    const loadedHeaders = currentRequest.headers?.length
      ? currentRequest.headers
      : [{ key: '', value: '', enabled: false }]
    const loadedParams = currentRequest.params?.length
      ? currentRequest.params
      : [{ key: '', value: '', enabled: false }]
    const loadedFormData = currentRequest.formData?.length
      ? currentRequest.formData
      : [{ type: 'text' as const, key: '', value: '', enabled: false }]
    const loadedBody = currentRequest.body ?? ''
    const loadedBodyMode =
      currentRequest.bodyMode === 'formData' ? 'formData' : 'raw'
    const loadedAssertions = currentRequest.assertions ?? []
    const loadedExtractors = currentRequest.extractors ?? []

    setMethod(currentRequest.method)
    setBaseUrl(currentRequest.url ?? '')
    setHeaders(loadedHeaders)
    setParams(loadedParams)
    setFormData(loadedFormData)
    setBody(loadedBody)
    setBodyMode(loadedBodyMode)
    setAssertions(loadedAssertions)
    setExtractors(loadedExtractors)

    lastSavedRef.current = JSON.stringify({
      method: currentRequest.method,
      url: currentRequest.url ?? '',
      body: loadedBody,
      bodyMode: loadedBodyMode,
      headers: serializeItems(loadedHeaders),
      params: serializeItems(loadedParams),
      formData: serializeItems(loadedFormData),
      assertions: loadedAssertions,
      extractors: loadedExtractors,
    })
    skipSaveRef.current = true
  }, [currentRequest, CollectionId, FolderID, RequestID])

  useEffect(() => {
    if (!token || !Number.isInteger(RequestID) || RequestID < 0) return
    const key = `${CollectionId}:${FolderID}:${RequestID}`
    if (hydratedKeyRef.current !== key) return

    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }

    const payload = {
      method: method as RequestMethod,
      url: baseUrl,
      body,
      bodyMode,
      headers: serializeItems(headers),
      params: serializeItems(params),
      formData: serializeItems(formData),
      assertions,
      extractors,
    }
    const snapshot = JSON.stringify(payload)

    if (snapshot === lastSavedRef.current) {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current)
        saveTimerRef.current = null
      }
      pendingSaveRef.current = null
      return
    }

    setCollection((cols) =>
      cols.map((collectionItem) =>
        collectionItem.id === CollectionId
          ? {
              ...collectionItem,
              hasFolder: collectionItem.hasFolder.map((folder) =>
                folder.folderId === FolderID
                  ? {
                      ...folder,
                      hasRequests: folder.hasRequests.map((request) =>
                        request.reqId === RequestID
                          ? {
                              ...request,
                              method: method as RequestMethod,
                              url: baseUrl,
                              body,
                              bodyMode,
                              headers: payload.headers,
                              params: payload.params,
                              formData: payload.formData,
                              assertions,
                              extractors,
                            }
                          : request
                      ),
                    }
                  : folder
              ),
            }
          : collectionItem
      )
    )

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current)
    }

    pendingSaveRef.current = { requestId: RequestID, payload, snapshot }
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null
      const pending = pendingSaveRef.current
      pendingSaveRef.current = null

      if (!pending) return

      updateRequestApi(token, pending.requestId, pending.payload)
        .then(() => {
          lastSavedRef.current = pending.snapshot
        })
        .catch(() => toast.error('Could not save request changes'))
    }, 400)
  }, [
    method,
    baseUrl,
    body,
    bodyMode,
    headers,
    params,
    formData,
    assertions,
    extractors,
    CollectionId,
    FolderID,
    RequestID,
    token,
  ])

  const addAssertion = () => {
    setAssertions((prev) => [
      ...prev,
      { type: 'status', operator: 'eq', expected: '200' },
    ])
  }

  const updateAssertion = (
    index: number,
    patch: Partial<RequestAssertion>
  ) => {
    setAssertions((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
    )
  }

  const removeAssertion = (index: number) => {
    setAssertions((prev) => prev.filter((_, i) => i !== index))
  }

  const addExtractor = () => {
    setExtractors((prev) => [...prev, { name: '', path: '' }])
  }

  const updateExtractor = (
    index: number,
    patch: Partial<RequestExtractor>
  ) => {
    setExtractors((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
    )
  }

  const removeExtractor = (index: number) => {
    setExtractors((prev) => prev.filter((_, i) => i !== index))
  }

  // parmas logic
  const addParam = () => {
    setParams([...params, { key: '', value: '', enabled: false }])
  }

  const removeParam = (index: number) => {
    setParams(params.filter((_: unknown, i: number) => i !== index))
  }

  const updateParam = (
    index: number,
    field: string,
    value: string | boolean
  ) => {
    setParams((prev: typeof params) => {
      const updated = [...prev]
      updated[index] = { ...updated[index], [field]: value }
      return updated
    })
  }

  // header logic
  const addHeader = () => {
    setHeaders((p) => [...p, { key: '', value: '', enabled: false }])
  }

  const removeHeader = (index: number) => {
    setHeaders((p) => p.filter((_: unknown, i: number) => i !== index))
  }

  const updateHeader = (
    index: number,
    field: string,
    value: string | boolean
  ) => {
    setHeaders((prev: KeyValueItem[]) => {
      const updated = [...prev]
      updated[index] = { ...updated[index], [field]: value }
      return updated
    })
  }

  // form data logic
  const addFormData = () => {
    setFormData((p) => [
      ...p,
      { type: 'text', key: '', value: '', enabled: false },
    ])
  }

  const removeFormData = (index: number) => {
    setFormData((p) => p.filter((_: unknown, i: number) => i !== index))
  }

  const updateFormData = (
    index: number,
    field: string,
    value: string | number | boolean | File | undefined
  ) => {
    setFormData((prev) => {
      const updated = [...prev]
      updated[index] = { ...updated[index], [field]: value }
      return updated
    })
  }

  // generate and upate url in live thorough params

  const generateParamsUrl = () => {
    const activeParams = params
      .filter((p) => p?.enabled && p.key.trim() !== '')
      .map(
        (p) =>
          `${encodeURIComponent(p?.key)}=${encodeURIComponent(
            p?.value as string
          )}`
      )
      .join('&')

    return activeParams ? `${baseUrl}?${activeParams}` : baseUrl
  }

  const createFromateHeaders = (d: KeyValueItem[]) => {
    const formatHeaders = d.reduce(
      (acc, item) => {
        if (item?.enabled) acc[item.key] = String(item.value)
        return acc
      },
      {} as Record<string, string>
    )
    return formatHeaders
  }

  useEffect(() => {
    if (isGlobalHeaders()) {
      setFormattedHeaders(createFromateHeaders(globalHeaders))
    } else if (headers && !isGlobalHeaders()) {
      setFormattedHeaders(createFromateHeaders(headers))
    }
  }, [headers, globalHeaders])

  useEffect(() => {
    const updated = generateParamsUrl()
    setFinalUrl(updated)
  }, [params, baseUrl])

  const sendRequest = () => {
    if (method === 'GET') {
      GetMethod()
      return
    } else if (method === 'POST') {
      PostMethod()
      return
    } else if (method === 'PUT') {
      PutMethod()
      return
    } else if (method === 'PATCH') {
      PatchMethod()
      return
    } else if (method === 'DELETE') {
      DeleteMethod()
      return
    }
  }

  const formatTime = (ms: number) => {
    if (!ms) return ''

    if (ms < 1000) return `${Math.round(ms)} ms`
    return `${(ms / 1000).toFixed(2)} s`
  }

  const getStatusInfo = (status: number) => {
    switch (status) {
      case 200:
        return {
          label: 'Success',
          bg: 'bg-green-100',
          text: 'text-green-700',
        }

      case 201:
        return {
          label: 'Created',
          bg: 'bg-green-100',
          text: 'text-green-700',
        }

      case 301:
        return {
          label: 'Redirect',
          bg: 'bg-yellow-100',
          text: 'text-yellow-700',
        }

      case 400:
        return {
          label: 'Bad Request',
          bg: 'bg-orange-100',
          text: 'text-orange-700',
        }

      case 404:
        return {
          label: 'Not Found',
          bg: 'bg-orange-100',
          text: 'text-orange-700',
        }

      case 500:
        return {
          label: 'Server Error',
          bg: 'bg-red-100',
          text: 'text-red-700',
        }

      case 503:
        return {
          label: 'Service Unavailable',
          bg: 'bg-red-100',
          text: 'text-red-700',
        }

      default:
        return {
          label: 'Unknown Status',
          bg: 'bg-gray-200',
          text: 'text-gray-700',
        }
    }
  }

  const handleEditorChange = (value: string) => {
    setBody(value)
  }

  // collection logic
  const updateCollection = (
    colId: number,
    fn: (c: Collection) => Collection
  ) => {
    setCollection((cols) => cols?.map((c) => (c.id === colId ? fn(c) : c)))
  }

  // folders logic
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

  const updatingReqMethod = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e?.target?.value
    setMethod(value)
    setRequestArr((prev) =>
      prev.map((p) =>
        p.colId === CollectionId &&
        p.folderId === FolderID &&
        p.reqId === RequestID
          ? { ...p, method: value as RequestMethod }
          : p
      )
    )
    updateFolders(CollectionId, FolderID, (f) => ({
      ...f,
      hasRequests: f?.hasRequests.map((r) =>
        r.reqId === RequestID ? { ...r, method: value as RequestMethod } : r
      ),
    }))
  }

  const removeFromTab = (colId: number, folderId: number, rId: number) => {
    setRequestArr((prev) =>
      prev.filter(
        (f) =>
          !(f?.colId === colId && f?.folderId === folderId && f?.reqId === rId)
      )
    )
  }
  return (
    <div className="min-h-screen bg-gray-50 p-3 md:p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-4">
          <h1 className="text-xl md:text-2xl font-semibold text-gray-800">
            API Testing Frameworkd
          </h1>
          <p className="text-sm text-gray-500 mt-1">Test your API endpoints</p>
        </div>

        {requestArr?.length ? (
          <div className="w-[100%] overflow-x-scroll border h-[48px] flex ">
            {requestArr?.map((r, i) => (
              <div
                key={i}
                onMouseEnter={() => setReqId(r?.reqId)}
                onMouseLeave={() => setReqId(-1)}
                onClick={() =>
                  setSearchParams({
                    colId: String(r?.colId),
                    folderId: String(r?.folderId),
                    reqId: String(r.reqId),
                  })
                }
                className={`${
                  r?.colId === CollectionId &&
                  r?.folderId === FolderID &&
                  r?.reqId === RequestID
                    ? 'bg-slate-200'
                    : 'bg-white'
                } w-[260px] relative h-full border border-blue-200 cursor-pointer `}
              >
                <div className="flex justify-start items-center gap-2 py-1.5 px-2.5 border-b last:border-b-0 border-slate-200 transition-colors duration-150 cursor-pointer group">
                  <span
                    className={`${methodColors1['GET']} font-bold text-[10px] px-1.5 py-0.5 rounded bg-white border border-current min-w-[50px] text-center`}
                  >
                    {r?.method}
                  </span>

                  <p className="text-[13px] text-slate-700 flex-1 truncate group-hover:text-blue-600 transition-colors">
                    {r?.reqName}
                  </p>
                  {reqId === r?.reqId && (
                    <X
                      className={`text-red-400 w-4 h-4`}
                      onClick={(e) => {
                        e.stopPropagation()
                        removeFromTab(
                          r?.colId as number,
                          r?.folderId as number,
                          r?.reqId as number
                        )
                      }}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {/* Main Request Builder */}
        <div className="bg-white rounded-lg shadow-md p-3 md:p-4 mb-4">
          {/* Method and URL Row */}
          <div className="flex flex-col md:flex-row gap-2 mb-4">
            {/* Method Dropdown */}
            <div className="relative">
              <select
                value={method}
                onChange={(e) => updatingReqMethod(e)}
                className={`${methodColors[method as RequestMethod]} text-white font-semibold px-3 py-2 text-sm rounded-lg cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 appearance-none pr-10 w-full md:w-auto`}
              >
                {methods.map((m) => (
                  <option key={m} value={m} className="bg-white text-gray-800">
                    {m}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-white">
                <svg
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </div>
            </div>

            {/* Environments */}
            {enabledEnvs?.length ? (
              <div className="relative">
                <select
                  value={envVal ?? 'Select env'}
                  onChange={(e) => setEnvVal(e.target.value)}
                  className={` bg-transparent text-gray-600 font-semibold px-3 py-2 text-sm rounded-lg cursor-pointer focus:outline-none border-2 border-blue-500  focus:ring-blue-500 appearance-none pr-10 w-full md:w-auto`}
                >
                  <option value="" className="bg-white text-gray-800">
                    Select env
                  </option>
                  {enabledEnvs.map((e, i) => (
                    <option
                      key={i}
                      value={e?.value as string}
                      className="bg-white text-gray-800"
                    >
                      {e?.key}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-black">
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </div>
              </div>
            ) : null}

            {/* URL Input */}
            <input
              type="text"
              value={finalUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="Enter request URL"
              className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />

            {/* Send Button */}
            <button
              onClick={() => sendRequest()}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 text-sm rounded-lg flex items-center justify-center gap-2 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Send</span>
            </button>
          </div>

          {/* Tabs */}
          <div className="border-b border-gray-200 mb-3">
            <div className="flex flex-wrap gap-2 md:gap-0">
              {['params', 'headers', 'body', 'assertions'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-3 py-1.5 text-sm font-medium capitalize transition-colors ${
                    activeTab === tab
                      ? 'text-blue-600 border-b-2 border-blue-600'
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {/* Tab Content */}
          <div className="min-h-[160px]">
            {/* Params Tab */}
            {activeTab === 'params' && (
              <div className="space-y-3">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="text-left text-xs text-gray-600">
                        <th className="pb-2 w-8"></th>
                        <th className="pb-2 px-2">Key</th>
                        <th className="pb-2 px-2">Value</th>
                        <th className="pb-2 w-8"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {params.map((param, index) => (
                        <tr key={index} className="group">
                          <td className="py-1">
                            <input
                              type="checkbox"
                              checked={param.enabled}
                              onChange={(e) =>
                                updateParam(index, 'enabled', e.target.checked)
                              }
                              className="w-3.5 h-3.5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                            />
                          </td>
                          <td className="py-1 px-2">
                            <input
                              type="text"
                              value={param.key}
                              onChange={(e) =>
                                updateParam(index, 'key', e.target.value)
                              }
                              placeholder="Key"
                              className="w-full px-2.5 py-1.5 text-[13px] border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </td>
                          <td className="py-1 px-2">
                            <input
                              type="text"
                              value={String(param.value)}
                              onChange={(e) =>
                                updateParam(index, 'value', e.target.value)
                              }
                              placeholder="Value"
                              className="w-full px-2.5 py-1.5 text-[13px] border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </td>
                          <td className="py-1">
                            <button
                              onClick={() => removeParam(index)}
                              className="text-gray-400 hover:text-red-600 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button
                  onClick={addParam}
                  className="text-blue-600 hover:text-blue-700 font-medium text-xs flex items-center gap-1"
                >
                  <Plus className="h-4 w-4" />
                  Add Parameter
                </button>
              </div>
            )}

            {/* Headers Tab */}
            {activeTab === 'headers' && (
              <div className="space-y-3">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="text-left text-xs text-gray-600">
                        <th className="pb-2 w-8"></th>
                        <th className="pb-2 px-2">Key</th>
                        <th className="pb-2 px-2">Value</th>
                        <th className="pb-2 w-8"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {headers.map((header, index) => (
                        <tr key={index} className="group">
                          <td className="py-1">
                            <input
                              type="checkbox"
                              disabled={isGlobalHeaders()}
                              checked={header.enabled}
                              onChange={(e) =>
                                updateHeader(index, 'enabled', e.target.checked)
                              }
                              style={{ opacity: isGlobalHeaders() ? 0.5 : 1 }}
                              className="w-3.5 h-3.5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                            />
                          </td>
                          <td className="py-1 px-2">
                            <input
                              type="text"
                              disabled={isGlobalHeaders()}
                              value={header.key}
                              onChange={(e) =>
                                updateHeader(index, 'key', e.target.value)
                              }
                              placeholder="Key"
                              style={{ opacity: isGlobalHeaders() ? 0.5 : 1 }}
                              className="w-full px-2.5 py-1.5 text-[13px] border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </td>
                          <td className="py-1 px-2">
                            <input
                              type="text"
                              value={String(header.value)}
                              onChange={(e) =>
                                updateHeader(index, 'value', e.target.value)
                              }
                              placeholder="Value"
                              disabled={isGlobalHeaders()}
                              style={{ opacity: isGlobalHeaders() ? 0.5 : 1 }}
                              className="w-full px-2.5 py-1.5 text-[13px] border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </td>
                          <td className="py-1">
                            <button
                              onClick={() => removeHeader(index)}
                              disabled={isGlobalHeaders()}
                              style={{ opacity: isGlobalHeaders() ? 0.5 : 1 }}
                              className="text-gray-400 hover:text-red-600 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button
                  onClick={addHeader}
                  disabled={isGlobalHeaders()}
                  style={{ opacity: isGlobalHeaders() ? 0.5 : 1 }}
                  className="text-blue-600 hover:text-blue-700 font-medium text-xs flex items-center gap-1"
                >
                  <Plus className="h-4 w-4" />
                  Add Header
                </button>
              </div>
            )}

            {/* Body Tab */}
            {activeTab === 'body' && (
              <div className="flex flex-col w-full">
                <div className="flex w-full">
                  <button
                    onClick={() => setBodyMode('raw')}
                    className={`w-[50%] mb-3 text-sm ${
                      bodyMode === 'raw'
                        ? 'text-blue-600 border-r-2 border-b-2 border-blue-600'
                        : 'text-gray-600 hover:text-gray-800'
                    }  `}
                  >
                    Raw
                  </button>
                  <button
                    onClick={() => setBodyMode('formData')}
                    className={`w-[50%] mb-3 text-sm ${
                      bodyMode === 'formData'
                        ? 'text-blue-600 border-l-2 border-b-2 border-blue-600'
                        : 'text-gray-600 hover:text-gray-800'
                    }  `}
                  >
                    Form Data
                  </button>
                </div>
                {bodyMode === 'raw' ? (
                  <Resizable
                    height={editorHeight}
                    width={600}
                    onResize={(_: unknown, data) =>
                      setEditorHeight(data.size.height)
                    }
                    resizeHandles={['s']}
                  >
                    <div style={{ height: editorHeight }}>
                      <Editor
                        height="100%"
                        defaultLanguage="json"
                        defaultValue={body}
                        onChange={(val: string | undefined) =>
                          handleEditorChange(val ?? '')
                        }
                      />
                    </div>
                  </Resizable>
                ) : (
                  <div className="space-y-3">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="text-left text-xs text-gray-600">
                            <th className="pb-2 w-8"></th>
                            <th className="pb-2 px-2">type</th>
                            <th className="pb-2 px-2">Key</th>
                            <th className="pb-2 px-2">Value</th>
                            <th className="pb-2 w-8"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {formData.map((fd, index) => (
                            <tr key={index} className="group">
                              <td className="py-1">
                                <input
                                  type="checkbox"
                                  checked={fd.enabled}
                                  onChange={(e) =>
                                    updateFormData(
                                      index,
                                      'enabled',
                                      e.target.checked
                                    )
                                  }
                                  className="w-3.5 h-3.5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                                />
                              </td>
                              <td className="py-1">
                                <select
                                  onChange={(e) =>
                                    setFormData((prev) =>
                                      prev.map((p, i: number) =>
                                        i === index
                                          ? {
                                              ...p,
                                              type: e.target.value as
                                                | 'text'
                                                | 'file',
                                            }
                                          : p
                                      )
                                    )
                                  }
                                  className="w-full px-2.5 py-1.5 text-[13px] bg-white cursor-pointer border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                  <option value="text">Text</option>
                                  <option value="file">File</option>
                                </select>
                              </td>
                              <td className="py-1 px-2">
                                <input
                                  type="text"
                                  value={fd.key}
                                  onChange={(e) =>
                                    updateFormData(index, 'key', e.target.value)
                                  }
                                  placeholder="Key"
                                  className="w-full px-2.5 py-1.5 text-[13px] border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                              </td>
                              <td className="py-1 px-2">
                                <input
                                  type={fd?.type}
                                  value={
                                    fd?.type !== 'file' ? String(fd?.value) : ''
                                  }
                                  onChange={(e) =>
                                    updateFormData(
                                      index,
                                      'value',
                                      fd?.type === 'text'
                                        ? String(e.target.value)
                                        : e?.target?.files?.[0]
                                    )
                                  }
                                  placeholder="Value"
                                  className="w-full px-2.5 py-1.5 text-[13px] border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                              </td>
                              <td className="py-1">
                                <button
                                  onClick={() => removeFormData(index)}
                                  className="text-gray-400 hover:text-red-600 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <button
                      onClick={addFormData}
                      className="text-blue-600 hover:text-blue-700 font-medium text-xs flex items-center gap-1"
                    >
                      <Plus className="h-4 w-4" />
                      Add Form Data
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'assertions' && (
              <div className="space-y-4">
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-xs font-semibold text-gray-600">
                      Assertions
                    </p>
                    <button
                      onClick={addAssertion}
                      className="text-blue-600 hover:text-blue-700 font-medium text-xs flex items-center gap-1"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add assertion
                    </button>
                  </div>
                  {assertions.length === 0 ? (
                    <p className="text-xs text-gray-400">
                      No assertions. Requests pass when the response has a
                      2xx/3xx status.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {assertions.map((assertion, index) => (
                        <div
                          key={index}
                          className="flex flex-wrap items-center gap-2"
                        >
                          <select
                            value={assertion.type}
                            onChange={(event) =>
                              updateAssertion(index, {
                                type: event.target
                                  .value as RequestAssertion['type'],
                              })
                            }
                            className="rounded border border-gray-300 px-2 py-1.5 text-[13px]"
                          >
                            <option value="status">Status</option>
                            <option value="jsonPath">JSON path</option>
                            <option value="responseTime">Response time</option>
                          </select>
                          <select
                            value={assertion.operator}
                            onChange={(event) =>
                              updateAssertion(index, {
                                operator: event.target
                                  .value as RequestAssertion['operator'],
                              })
                            }
                            className="rounded border border-gray-300 px-2 py-1.5 text-[13px]"
                          >
                            <option value="eq">equals</option>
                            <option value="neq">not equals</option>
                            <option value="lt">less than</option>
                            <option value="gt">greater than</option>
                            <option value="contains">contains</option>
                            <option value="exists">exists</option>
                          </select>
                          {assertion.type === 'jsonPath' && (
                            <input
                              value={assertion.path ?? ''}
                              onChange={(event) =>
                                updateAssertion(index, {
                                  path: event.target.value,
                                })
                              }
                              placeholder="data.user.id"
                              className="min-w-[140px] flex-1 rounded border border-gray-300 px-2 py-1.5 text-[13px]"
                            />
                          )}
                          {assertion.operator !== 'exists' && (
                            <input
                              value={String(assertion.expected ?? '')}
                              onChange={(event) =>
                                updateAssertion(index, {
                                  expected: event.target.value,
                                })
                              }
                              placeholder={
                                assertion.type === 'status'
                                  ? '200'
                                  : assertion.type === 'responseTime'
                                    ? '500'
                                    : 'value'
                              }
                              className="w-28 rounded border border-gray-300 px-2 py-1.5 text-[13px]"
                            />
                          )}
                          <button
                            onClick={() => removeAssertion(index)}
                            className="p-1 text-gray-400 hover:text-red-600"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-xs font-semibold text-gray-600">
                      Extract variables from response
                    </p>
                    <button
                      onClick={addExtractor}
                      className="text-blue-600 hover:text-blue-700 font-medium text-xs flex items-center gap-1"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add extractor
                    </button>
                  </div>
                  <p className="mb-2 text-[11px] text-gray-400">
                    Extracted values are saved to collection environments and
                    can be used in later requests as {'{{variable}}'}.
                  </p>
                  {extractors.length === 0 ? (
                    <p className="text-xs text-gray-400">No extractors.</p>
                  ) : (
                    <div className="space-y-2">
                      {extractors.map((extractor, index) => (
                        <div
                          key={index}
                          className="flex flex-wrap items-center gap-2"
                        >
                          <input
                            value={extractor.name}
                            onChange={(event) =>
                              updateExtractor(index, {
                                name: event.target.value,
                              })
                            }
                            placeholder="variable name"
                            className="w-36 rounded border border-gray-300 px-2 py-1.5 text-[13px]"
                          />
                          <input
                            value={extractor.path}
                            onChange={(event) =>
                              updateExtractor(index, {
                                path: event.target.value,
                              })
                            }
                            placeholder="data.token"
                            className="min-w-[140px] flex-1 rounded border border-gray-300 px-2 py-1.5 text-[13px]"
                          />
                          <button
                            onClick={() => removeExtractor(index)}
                            className="p-1 text-gray-400 hover:text-red-600"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Response Section */}
        {showResponse !== null ? (
          <div className="w-full">
            <div className="flex justify-end items-center gap-3">
              <div
                className={`px-2.5 my-2 w-fit py-0.5 gap-3 text-xs flex rounded-md border ${
                  getStatusInfo(showResponse?.status ?? -1)?.bg
                } ${getStatusInfo(showResponse?.status ?? -1).text}`}
              >
                {showResponse?.status}{' '}
                {getStatusInfo(showResponse?.status ?? -1).label}
              </div>
              <div
                className={`px-2.5 my-2 w-fit py-0.5 gap-3 text-xs rounded-md border ${
                  getStatusInfo(showResponse?.status ?? -1).bg
                } ${getStatusInfo(showResponse?.status ?? -1).text}`}
              >
                {formatTime(showResponse?.time ?? -1)}
              </div>
            </div>
            <pre
              style={{
                height: '340px',
                overflow: 'scroll',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-all',
                background: '#1e1e1e',
                color: 'white',
                padding: '10px',
                borderRadius: '8px',
              }}
            >
              {JSON.stringify(showResponse?.data, null, 2)}
            </pre>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-md p-3 md:p-4">
            <h2 className="text-base font-semibold text-gray-800 mb-3">
              Response
            </h2>
            <div className="bg-gray-100 rounded-lg p-3 min-h-[140px] text-gray-500 flex items-center justify-center">
              Click {'"Send"'} to see the response
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Home
