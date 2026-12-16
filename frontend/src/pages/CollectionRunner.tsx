import axios from 'axios'
import { CheckCircle2, Clock, Play, RefreshCw, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import { listCollections } from '../api/collections'
import {
  getCollectionVariables,
  updateCollectionVariables,
} from '../api/collectionVariables'
import { createRun, listRuns } from '../api/runs'
import { useAuth } from '../context/Auth'
import type { KeyValueItem } from '../context/Collection'
import {
  methodColors1,
  type Collection,
  type RequestMethod,
} from '../layouts/Sidebar'
import type {
  AssertionResult,
  CollectionRun,
  RequestAssertion,
  RunResultPayload,
} from '../types/runner'

const getByPath = (data: unknown, path: string): unknown => {
  const normalized = path
    .trim()
    .replace(/^\$\.?/, '')
    .replace(/\[(\d+)\]/g, '.$1')

  if (!normalized) return data

  return normalized
    .split('.')
    .filter(Boolean)
    .reduce<unknown>((current, key) => {
      if (current === null || current === undefined) return undefined
      if (Array.isArray(current)) return current[Number(key)]
      if (typeof current === 'object') {
        return (current as Record<string, unknown>)[key]
      }
      return undefined
    }, data)
}

const displayValue = (value: unknown) =>
  typeof value === 'object' && value !== null ? JSON.stringify(value) : value

const compareValues = (
  actual: unknown,
  expected: unknown,
  operator: string
) => {
  if (operator === 'exists') return actual !== undefined && actual !== null

  const actualDisplay = displayValue(actual)

  if (operator === 'contains') {
    return String(actualDisplay ?? '').includes(String(expected ?? ''))
  }

  const actualHasValue =
    actualDisplay !== undefined &&
    actualDisplay !== null &&
    String(actualDisplay).trim() !== ''
  const expectedHasValue =
    expected !== undefined &&
    expected !== null &&
    String(expected).trim() !== ''
  const bothNumeric =
    actualHasValue &&
    expectedHasValue &&
    !Number.isNaN(Number(actualDisplay)) &&
    !Number.isNaN(Number(expected))

  if (bothNumeric) {
    const left = Number(actualDisplay)
    const right = Number(expected)
    if (operator === 'eq') return left === right
    if (operator === 'neq') return left !== right
    if (operator === 'lt') return left < right
    if (operator === 'gt') return left > right
    return false
  }

  const left = String(actualDisplay ?? '')
  const right = String(expected ?? '')
  if (operator === 'eq') return left === right
  if (operator === 'neq') return left !== right
  return false
}

const evaluateAssertion = (
  assertion: RequestAssertion,
  status: number,
  data: unknown,
  durationMs: number
): AssertionResult => {
  let actual: unknown

  if (assertion.type === 'status') {
    actual = status
  } else if (assertion.type === 'responseTime') {
    actual = durationMs
  } else {
    actual = getByPath(data, assertion.path ?? '')
  }

  const passed = compareValues(actual, assertion.expected, assertion.operator)
  const expectedText =
    assertion.operator === 'exists' ? 'exists' : String(assertion.expected ?? '')
  const actualText = String(displayValue(actual))

  return {
    type: assertion.type,
    path: assertion.path,
    operator: assertion.operator,
    expected: assertion.expected,
    actual,
    passed,
    message: `${assertion.type}${assertion.path ? ` ${assertion.path}` : ''} ${assertion.operator} ${expectedText} (actual: ${actualText})`,
  }
}

const Stat = ({
  label,
  value,
  tone,
}: {
  label: string
  value: string | number
  tone?: 'green' | 'red'
}) => (
  <div className="rounded-lg border border-gray-200 bg-white p-3">
    <p className="text-[11px] uppercase tracking-wide text-gray-400">
      {label}
    </p>
    <p
      className={`mt-1 text-lg font-semibold ${
        tone === 'green'
          ? 'text-green-600'
          : tone === 'red'
            ? 'text-red-600'
            : 'text-gray-800'
      }`}
    >
      {value}
    </p>
  </div>
)

const CollectionRunner = () => {
  const { collectionId } = useParams()
  const id = Number(collectionId)
  const { token } = useAuth()

  const [collection, setCollection] = useState<Collection | null>(null)
  const [globalHeaders, setGlobalHeaders] = useState<KeyValueItem[]>([])
  const [environments, setEnvironments] = useState<KeyValueItem[]>([])
  const [runs, setRuns] = useState<CollectionRun[]>([])
  const [currentRun, setCurrentRun] = useState<CollectionRun | null>(null)
  const [loading, setLoading] = useState(true)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!token || !Number.isInteger(id)) {
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)
    const organizationId =
      sessionStorage.getItem('organizationId') || undefined

    Promise.all([
      listCollections(token, organizationId),
      getCollectionVariables(token, id),
      listRuns(token, id),
    ])
      .then(([collections, variables, history]) => {
        if (!active) return
        setCollection(collections.find((item) => item.id === id) ?? null)
        setGlobalHeaders(variables.headers)
        setEnvironments(variables.environments)
        setRuns(history)
        setCurrentRun(history[0] ?? null)
      })
      .catch(() => {
        if (active) toast.error('Could not load collection runner data')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [token, id])

  const runCollection = async () => {
    if (!token || !collection || running) return

    const requests = collection.hasFolder.flatMap(
      (folder) => folder.hasRequests
    )

    if (!requests.length) {
      toast.error('This collection has no requests to run')
      return
    }

    setRunning(true)
    const startedAt = performance.now()
    const envValues: Record<string, string> = {}
    let updatedEnvs = [...environments]

    environments
      .filter((env) => env.enabled && env.key.trim())
      .forEach((env) => {
        envValues[env.key.trim()] = String(env.value)
      })

    const resolveVars = (input: string) =>
      input.replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (_, key: string) =>
        envValues[key] !== undefined ? envValues[key] : `{{${key}}}`
      )

    const results: RunResultPayload[] = []

    for (const request of requests) {
      const requestStarted = performance.now()

      try {
        const url = resolveVars(request.url ?? '')
        const requestHeaders: Record<string, string> = {}

        for (const header of [...globalHeaders, ...(request.headers ?? [])]) {
          if (header.enabled && header.key.trim()) {
            requestHeaders[header.key.trim()] = resolveVars(
              String(header.value)
            )
          }
        }

        const activeParams = (request.params ?? []).filter(
          (param) => param.enabled && param.key.trim()
        )
        let finalUrl = url

        if (activeParams.length) {
          const query = new URLSearchParams()
          activeParams.forEach((param) =>
            query.append(param.key.trim(), resolveVars(String(param.value)))
          )
          finalUrl += `${finalUrl.includes('?') ? '&' : '?'}${query.toString()}`
        }

        const bodyMode = request.bodyMode === 'formData' ? 'formData' : 'raw'
        let data: unknown

        if (bodyMode === 'formData') {
          delete requestHeaders['Content-Type']
          delete requestHeaders['content-type']
          const form = new FormData()
          ;(request.formData ?? [])
            .filter((item) => item.enabled && item.key.trim())
            .forEach((item) =>
              form.append(item.key.trim(), resolveVars(String(item.value)))
            )
          data = form
        } else if (request.body && request.body.trim()) {
          const resolvedBody = resolveVars(request.body)
          try {
            data = JSON.parse(resolvedBody)
          } catch {
            data = resolvedBody
          }
        }

        const response = await axios.request({
          url: finalUrl,
          method: request.method,
          headers: requestHeaders,
          data,
          timeout: 30000,
          validateStatus: () => true,
        })

        const durationMs = Math.round(performance.now() - requestStarted)
        const assertionResults = (request.assertions ?? []).map((assertion) =>
          evaluateAssertion(
            assertion,
            response.status,
            response.data,
            durationMs
          )
        )

        const extracted: Record<string, string> = {}

        for (const extractor of request.extractors ?? []) {
          const name = extractor.name?.trim()
          const path = extractor.path?.trim()
          if (!name || !path) continue

          const value = getByPath(response.data, path)
          if (value === undefined || value === null) continue

          const stringValue =
            typeof value === 'object' ? JSON.stringify(value) : String(value)
          extracted[name] = stringValue
          envValues[name] = stringValue

          const existingIndex = updatedEnvs.findIndex(
            (env) => env.key === name
          )
          if (existingIndex >= 0) {
            updatedEnvs = updatedEnvs.map((env, index) =>
              index === existingIndex
                ? { ...env, value: stringValue, enabled: true }
                : env
            )
          } else {
            updatedEnvs = [
              ...updatedEnvs,
              { key: name, value: stringValue, enabled: true },
            ]
          }
        }

        const passed = assertionResults.length
          ? assertionResults.every((item) => item.passed)
          : response.status >= 200 && response.status < 400

        results.push({
          requestId: request.reqId,
          requestName: request.reqName,
          method: request.method,
          url: finalUrl,
          statusCode: response.status,
          durationMs,
          passed,
          assertionResults,
          ...(Object.keys(extracted).length ? { extracted } : {}),
        })
      } catch (error) {
        results.push({
          requestId: request.reqId,
          requestName: request.reqName,
          method: request.method,
          url: resolveVars(request.url ?? ''),
          statusCode: null,
          durationMs: Math.round(performance.now() - requestStarted),
          passed: false,
          error: error instanceof Error ? error.message : 'Request failed',
        })
      }
    }

    if (JSON.stringify(updatedEnvs) !== JSON.stringify(environments)) {
      try {
        await updateCollectionVariables(token, id, {
          headers: globalHeaders,
          environments: updatedEnvs,
        })
        setEnvironments(updatedEnvs)
      } catch {
        toast.error('Could not save extracted variables')
      }
    }

    const passed = results.filter((result) => result.passed).length
    const payload = {
      total: results.length,
      passed,
      failed: results.length - passed,
      durationMs: Math.round(performance.now() - startedAt),
      results,
    }

    try {
      const { run } = await createRun(token, id, payload)
      setCurrentRun(run)
      setRuns((prev) => [run, ...prev].slice(0, 20))
      toast.success(`Run complete: ${passed}/${results.length} passed`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save run')
    } finally {
      setRunning(false)
    }
  }

  const requestCount =
    collection?.hasFolder.reduce(
      (sum, folder) => sum + folder.hasRequests.length,
      0
    ) ?? 0

  return (
    <div className="mx-auto max-w-5xl p-3 md:p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-800">
            {collection?.collectionName ?? 'Collection runner'}
          </h1>
          <p className="text-sm text-gray-500">
            Runs every request in order and saves the result history.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to={`/collection/${id}`}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
          >
            Back to collection
          </Link>
          <button
            onClick={() => void runCollection()}
            disabled={running || loading || !collection}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {running ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            {running ? 'Running...' : 'Run collection'}
          </button>
        </div>
      </div>

      {loading ? (
        <p className="rounded-lg border border-gray-200 bg-white p-6 text-sm text-gray-500">
          Loading collection...
        </p>
      ) : !collection ? (
        <p className="rounded-lg border border-gray-200 bg-white p-6 text-sm text-gray-500">
          Collection not found.
        </p>
      ) : (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="Requests" value={currentRun?.total ?? requestCount} />
            <Stat
              label="Passed"
              value={currentRun?.passed ?? 0}
              tone="green"
            />
            <Stat label="Failed" value={currentRun?.failed ?? 0} tone="red" />
            <Stat
              label="Duration"
              value={`${currentRun?.durationMs ?? 0} ms`}
            />
          </div>

          {currentRun ? (
            <div className="mb-4 rounded-lg border border-gray-200 bg-white">
              <div className="border-b border-gray-100 px-4 py-3 text-sm font-semibold text-gray-700">
                Latest run ({new Date(currentRun.createdAt).toLocaleString()})
              </div>
              <div className="divide-y divide-gray-100">
                {currentRun.results.map((result, index) => (
                  <div key={index} className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`${
                          methodColors1[result.method as RequestMethod] ??
                          'text-gray-600'
                        } rounded border border-current bg-white px-1.5 py-0.5 text-[10px] font-bold`}
                      >
                        {result.method}
                      </span>
                      <span className="text-sm text-gray-700">
                        {result.requestName}
                      </span>
                      {result.passed ? (
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-600" />
                      )}
                      <span className="ml-auto flex items-center gap-1 text-xs text-gray-500">
                        <Clock className="h-3.5 w-3.5" />
                        {result.durationMs} ms
                      </span>
                      {result.statusCode != null && (
                        <span className="text-xs font-medium text-gray-600">
                          {result.statusCode}
                        </span>
                      )}
                    </div>

                    <p className="mt-1 truncate text-xs text-gray-400">
                      {result.url}
                    </p>

                    {result.error && (
                      <p className="mt-1 text-xs text-red-600">
                        {result.error}
                      </p>
                    )}

                    {result.assertionResults?.map((assertion, assertionIndex) => (
                      <p
                        key={assertionIndex}
                        className={`mt-1 text-xs ${
                          assertion.passed ? 'text-green-600' : 'text-red-600'
                        }`}
                      >
                        {assertion.passed ? 'PASS' : 'FAIL'} ·{' '}
                        {assertion.message}
                      </p>
                    ))}

                    {result.extracted &&
                      Object.keys(result.extracted).length > 0 && (
                        <p className="mt-1 text-xs text-blue-600">
                          Extracted:{' '}
                          {Object.entries(result.extracted)
                            .map(([key, value]) => `${key}=${value}`)
                            .join(', ')}
                        </p>
                      )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="mb-4 rounded-lg border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-gray-500">
              No runs yet. Click "Run collection" to execute all requests.
            </div>
          )}

          {runs.length > 0 && (
            <div className="rounded-lg border border-gray-200 bg-white">
              <div className="border-b border-gray-100 px-4 py-3 text-sm font-semibold text-gray-700">
                Run history
              </div>
              <div className="divide-y divide-gray-100">
                {runs.map((run) => (
                  <button
                    key={run.id}
                    onClick={() => setCurrentRun(run)}
                    className={`flex w-full items-center justify-between gap-3 px-4 py-2 text-left text-sm hover:bg-gray-50 ${
                      currentRun?.id === run.id ? 'bg-blue-50' : ''
                    }`}
                  >
                    <span className="text-gray-600">
                      {new Date(run.createdAt).toLocaleString()}
                    </span>
                    <span className="text-xs text-gray-500">
                      {run.passed}/{run.total} passed · {run.durationMs} ms
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default CollectionRunner
